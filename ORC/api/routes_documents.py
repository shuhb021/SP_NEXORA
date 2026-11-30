import shutil
import uuid
from pathlib import Path
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, BackgroundTasks

from ..config import settings
from ..models.schemas import DocumentMetadata, ClauseModel, FeatureModel
from ..extractors.pdf_detector import PDFDetector
from ..extractors.pdf_extractor import PDFExtractor
from ..extractors.ocr_engine import OCREngine
from ..parsers.clause_parser import ClauseParser
from ..parsers.feature_extractor import FeatureExtractor
from ..parsers.validator import ExtractionValidator
from ..storage.mongo_db import MongoDBStorage
from ..storage.vector_store import VectorStore
from ..storage.bm25_index import BM25Index

router = APIRouter(prefix="/documents", tags=["documents"])

# Shared singletons across the app
pdf_detector = PDFDetector()
pdf_extractor = PDFExtractor()
ocr_engine = OCREngine()
clause_parser = ClauseParser()
feature_extractor = FeatureExtractor()
validator = ExtractionValidator()
storage = MongoDBStorage()
vector_store = VectorStore()
bm25_index = BM25Index()

# In-memory clause cache for fast multi-document retrieval
all_indexed_clauses: List[ClauseModel] = []

def reindex_all_clauses():
    global all_indexed_clauses
    vector_store.index_clauses(all_indexed_clauses)
    bm25_index.build_index(all_indexed_clauses)

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    standard_number: Optional[str] = Form(None)
):
    """
    Upload and process a PDF/document through the full intelligence pipeline:
    1. Save raw file to uploads directory
    2. Classify (text, scanned, mixed, invalid)
    3. Extract text / layout / blocks with PyMuPDF
    4. Parse clauses and subclauses
    5. Extract technical parameters, limits, dates
    6. Validate quality gate
    7. Save to MongoDB & Index in VectorStore + BM25
    """
    doc_id = f"doc_{uuid.uuid4().hex[:12]}"
    filename = file.filename or "document.pdf"
    file_path = settings.UPLOAD_DIR / f"{doc_id}_{filename}"

    # 1. Save file to disk
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")

    # 2. Classify document
    classification = pdf_detector.classify_pdf(file_path)
    if classification.doc_type == "invalid":
        raise HTTPException(status_code=400, detail=f"Invalid document: {classification.notes}")

    # 3. Extract text and blocks
    doc_data = pdf_extractor.extract_document(file_path)

    # 4. If scanned or mixed pages with zero text, run OCR fallback
    if classification.doc_type in ["scanned", "mixed"]:
        import fitz
        pdf_doc = fitz.open(str(file_path))
        try:
            for page_data in doc_data["pages"]:
                if len(page_data["raw_text"].strip()) < 30:
                    p_idx = page_data["page_number"] - 1
                    ocr_text = ocr_engine.ocr_page_pixmap(pdf_doc[p_idx])
                    if ocr_text:
                        page_data["raw_text"] = ocr_text
        finally:
            pdf_doc.close()

    # 5. Parse clauses and subclauses
    title = doc_data.get("title") or filename
    clauses = clause_parser.parse_clauses(doc_id, doc_data["pages"], document_title=title)

    # 6. Extract technical features & tolerances
    features = feature_extractor.extract_features_from_clauses(doc_id, clauses)

    # 7. Quality control validation gate
    quality_report = validator.validate(clauses, features, classification.total_pages)

    # 8. Create metadata record
    metadata = DocumentMetadata(
        id=doc_id,
        filename=filename,
        title=title,
        standard_number=standard_number,
        total_pages=classification.total_pages,
        classification=classification,
        processing_status="completed" if quality_report.passed else "failed",
        quality_report=quality_report,
        model_used=settings.OLLAMA_MODEL
    )

    # 9. Persist to MongoDB
    storage.save_document(metadata)
    storage.save_clauses(doc_id, clauses)
    storage.save_features(doc_id, features)

    # 10. Index into Hybrid Retrieval stores
    global all_indexed_clauses
    # Filter out existing clauses of this doc if replacing, then append
    all_indexed_clauses = [c for c in all_indexed_clauses if c.document_id != doc_id] + clauses
    reindex_all_clauses()

    return {
        "document_id": doc_id,
        "title": title,
        "standard_number": standard_number,
        "total_pages": classification.total_pages,
        "classification": classification.model_dump(),
        "total_clauses": len(clauses),
        "total_features": len(features),
        "quality_report": quality_report.model_dump(),
        "status": "ready"
    }

@router.get("")
async def list_documents():
    """List all indexed documents and their processing status."""
    return storage.list_documents()

@router.get("/{document_id}")
async def get_document_details(document_id: str):
    """Retrieve document metadata and quality reports."""
    doc = storage.get_document(document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc

@router.get("/{document_id}/clauses")
async def get_document_clauses(document_id: str):
    """Get all extracted clauses and subclauses for a document."""
    clauses = storage.get_clauses(document_id)
    return {"document_id": document_id, "clauses": clauses}

@router.get("/{document_id}/features")
async def get_document_features(document_id: str):
    """Get all technical parameters, limits, and dates for a document."""
    features = storage.get_features(document_id)
    return {"document_id": document_id, "features": features}
