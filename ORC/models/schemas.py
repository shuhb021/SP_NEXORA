from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field
from datetime import datetime

class PDFClassificationResult(BaseModel):
    doc_type: Literal["text", "scanned", "mixed", "invalid"]
    total_pages: int
    text_pages: int
    scanned_pages: int
    avg_char_density: float
    confidence: float
    notes: Optional[str] = None

class ClauseModel(BaseModel):
    id: str = Field(description="Unique clause identifier e.g. doc-c1")
    document_id: str
    clause_number: str = Field(description="e.g. 5.1.2, Clause 4, Annex A")
    title: Optional[str] = None
    text: str = Field(description="Full text content of the clause")
    page_number: int
    parent_clause: Optional[str] = None
    confidence: float = 1.0

class FeatureModel(BaseModel):
    id: str
    document_id: str
    category: Literal["technical_value", "material", "product", "process", "deadline", "consequence", "tolerance"]
    name: str
    value: str
    unit: Optional[str] = None
    source_clause: Optional[str] = None
    page_number: Optional[int] = None
    confidence: float = 1.0

class CitationModel(BaseModel):
    document_id: str
    document_title: str
    standard_or_doc_num: Optional[str] = None
    clause_number: Optional[str] = None
    page_number: int
    source_text: str
    confidence: float = 1.0

class QualityReport(BaseModel):
    passed: bool
    total_clauses: int
    total_features: int
    confidence_score: float
    missing_fields: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    fallback_recommended: bool = False

class DocumentMetadata(BaseModel):
    id: str
    filename: str
    title: str
    standard_number: Optional[str] = None
    total_pages: int
    classification: PDFClassificationResult
    processing_status: Literal["pending", "processing", "completed", "failed"]
    created_at: datetime = Field(default_factory=datetime.utcnow)
    quality_report: Optional[QualityReport] = None
    model_used: Optional[str] = None

class TokenUsage(BaseModel):
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0

class GroundedAnswer(BaseModel):
    answer: str
    citations: List[CitationModel] = Field(default_factory=list)
    agent_used: Literal["explainer", "requirements_deadline", "action_planner", "general"] = "general"
    model_name: str
    fallback_used: bool = False
    confidence: float = 1.0
    token_usage: Optional[TokenUsage] = None

class ChatQueryRequest(BaseModel):
    question: str
    document_id: Optional[str] = None  # None searches all active documents
    allowed_document_ids: Optional[List[str]] = None  # Strict tenant isolation
    agent_mode: Optional[Literal["auto", "explainer", "requirements", "action_plan"]] = "auto"
    window_id: Optional[str] = None

class ChatQueryResponse(BaseModel):
    query: str
    answer: GroundedAnswer
    latency_ms: float
    token_usage: Optional[TokenUsage] = None

class VoiceQueryRequest(BaseModel):
    document_id: Optional[str] = None
    agent_mode: Optional[str] = "auto"

class VoiceQueryResponse(BaseModel):
    transcription: str
    answer: GroundedAnswer
    audio_base64: Optional[str] = None
    latency_ms: float
