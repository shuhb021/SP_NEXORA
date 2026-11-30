import time
from fastapi import APIRouter, HTTPException
from ..models.schemas import ChatQueryRequest, ChatQueryResponse, GroundedAnswer
from ..retrieval.hybrid_retriever import HybridRetriever
from ..retrieval.citation_engine import CitationEngine
from ..llm.orchestrator import LLMOrchestrator
from .routes_documents import vector_store, bm25_index, storage, all_indexed_clauses

router = APIRouter(prefix="/chat", tags=["chat"])

hybrid_retriever = HybridRetriever(vector_store, bm25_index)
citation_engine = CitationEngine()
orchestrator = LLMOrchestrator()

@router.post("/ask", response_model=ChatQueryResponse)
async def ask_question(request: ChatQueryRequest):
    """
    Query the document intelligence engine:
    1. Hybrid retrieval (Vector + BM25 keyword matching)
    2. Exact evidence citation mapping (Standard, Clause, Page, Quote)
    3. Multi-agent routing (Explainer, Requirements/Deadline, Action Planner)
    4. Ollama reasoning (pre-installed model on Drive E) with Gemini fallback
    """
    start_time = time.time()
    query = request.question.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Question cannot be empty")

    # Document context title
    doc_title = "Indexed Standards & Documents"
    std_num = None
    if request.document_id:
        doc = storage.get_document(request.document_id)
        if doc:
            doc_title = doc.get("title", doc_title)
            std_num = doc.get("standard_number")

    # 1. Retrieve relevant clauses with strict tenant isolation
    retrieved_clauses = hybrid_retriever.retrieve(
        query,
        top_k=5,
        document_id=request.document_id,
        allowed_document_ids=request.allowed_document_ids
    )

    # 2. Generate Evidence Citations
    citations = citation_engine.generate_citations(
        retrieved_clauses=retrieved_clauses,
        document_title=doc_title,
        standard_number=std_num
    )

    # 3. Multi-Agent Reasoning
    answer: GroundedAnswer = orchestrator.answer_query(
        question=query,
        citations=citations,
        forced_mode=request.agent_mode
    )

    latency_ms = round((time.time() - start_time) * 1000, 2)

    return ChatQueryResponse(
        query=query,
        answer=answer,
        latency_ms=latency_ms,
        token_usage=answer.token_usage
    )
