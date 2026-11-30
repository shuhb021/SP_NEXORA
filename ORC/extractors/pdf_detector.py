import fitz  # PyMuPDF
from typing import Dict, Any
from pathlib import Path
from ..models.schemas import PDFClassificationResult

class PDFDetector:
    """
    Classifies PDF documents as 'text', 'scanned', 'mixed', or 'invalid'
    by examining page text density, character counts, and image presence.
    """

    def __init__(self, min_char_threshold: int = 60):
        self.min_char_threshold = min_char_threshold

    def classify_pdf(self, pdf_path: str | Path) -> PDFClassificationResult:
        path = Path(pdf_path)
        if not path.exists():
            return PDFClassificationResult(
                doc_type="invalid",
                total_pages=0,
                text_pages=0,
                scanned_pages=0,
                avg_char_density=0.0,
                confidence=0.0,
                notes="File not found"
            )

        try:
            doc = fitz.open(str(path))
        except Exception as e:
            return PDFClassificationResult(
                doc_type="invalid",
                total_pages=0,
                text_pages=0,
                scanned_pages=0,
                avg_char_density=0.0,
                confidence=0.0,
                notes=f"Failed to open PDF: {str(e)}"
            )

        try:
            total_pages = len(doc)
            if total_pages == 0:
                return PDFClassificationResult(
                    doc_type="invalid",
                    total_pages=0,
                    text_pages=0,
                    scanned_pages=0,
                    avg_char_density=0.0,
                    confidence=0.0,
                    notes="Document has 0 pages"
                )

            text_pages = 0
            scanned_pages = 0
            total_chars = 0

            for page in doc:
                text = page.get_text("text").strip()
                char_count = len(text)
                total_chars += char_count

                # Also check if page has images
                image_list = page.get_images(full=True)

                if char_count >= self.min_char_threshold:
                    text_pages += 1
                else:
                    # Page has very little text. If images present or char count low, marked scanned.
                    scanned_pages += 1
        finally:
            doc.close()

        avg_char_density = total_chars / total_pages if total_pages > 0 else 0.0

        if text_pages == total_pages:
            doc_type = "text"
            confidence = 0.98
            notes = "Clean digital PDF with native text layer"
        elif scanned_pages == total_pages:
            doc_type = "scanned"
            confidence = 0.95
            notes = "Scanned PDF requiring OCR"
        elif text_pages > 0 and scanned_pages > 0:
            doc_type = "mixed"
            confidence = 0.90
            notes = f"Mixed document: {text_pages} text pages, {scanned_pages} scanned pages"
        else:
            doc_type = "invalid"
            confidence = 0.50
            notes = "Could not reliably classify document"

        return PDFClassificationResult(
            doc_type=doc_type,
            total_pages=total_pages,
            text_pages=text_pages,
            scanned_pages=scanned_pages,
            avg_char_density=round(avg_char_density, 2),
            confidence=confidence,
            notes=notes
        )
