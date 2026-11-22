import time
from typing import Dict, Any, Optional
from pathlib import Path
from .stt_engine import STTEngine
from .tts_engine import TTSEngine
from ..retrieval.hybrid_retriever import HybridRetriever
from ..retrieval.citation_engine import CitationEngine
from ..llm.orchestrator import LLMOrchestrator
from ..models.schemas import VoiceQueryResponse, GroundedAnswer

class VoiceAgent:
    """
    Voice Agent Orchestrator:
    Coordinates speech-to-text, hybrid document retrieval,
    LLM grounded reasoning, citations, and text-to-speech generation.
    """

    def __init__(
        self,
        hybrid_retriever: HybridRetriever,
        llm_orchestrator: LLMOrchestrator,
        citation_engine: CitationEngine
    ):
        self.stt = STTEngine()
        self.tts = TTSEngine()
        self.retriever = hybrid_retriever
        self.orchestrator = llm_orchestrator
        self.citation_engine = citation_engine

    def handle_voice_query(
        self,
        audio_file_path: Optional[str | Path] = None,
        transcribed_text: Optional[str] = None,
        document_title: str = "Document",
        standard_number: Optional[str] = None,
        agent_mode: str = "auto"
    ) -> VoiceQueryResponse:
        start_time = time.time()

        # 1. Transcribe audio if text was not directly provided
        query_text = transcribed_text or ""
        if not query_text and audio_file_path:
            stt_res = self.stt.transcribe_audio_file(audio_file_path)
            if stt_res.get("success"):
                query_text = stt_res["text"]
            else:
                return VoiceQueryResponse(
                    transcription="",
                    answer=GroundedAnswer(
                        answer=f"Could not transcribe speech: {stt_res.get('error')}",
                        citations=[],
                        agent_used="general",
                        model_name="none",
                        fallback_used=True,
                        confidence=0.0
                    ),
                    audio_base64=None,
                    latency_ms=round((time.time() - start_time) * 1000, 2)
                )

        if not query_text.strip():
            return VoiceQueryResponse(
                transcription="",
                answer=GroundedAnswer(
                    answer="No speech detected. Please speak into the microphone again.",
                    citations=[],
                    agent_used="general",
                    model_name="none",
                    fallback_used=True,
                    confidence=0.0
                ),
                audio_base64=None,
                latency_ms=round((time.time() - start_time) * 1000, 2)
            )

        # 2. Hybrid Retrieval (Dense + BM25)
        retrieved_clauses = self.retriever.retrieve(query_text, top_k=5)

        # 3. Citation generation
        citations = self.citation_engine.generate_citations(
            retrieved_clauses=retrieved_clauses,
            document_title=document_title,
            standard_number=standard_number
        )

        # 4. LLM response generation (grounded in retrieved evidence)
        grounded_answer = self.orchestrator.answer_query(
            question=query_text,
            citations=citations,
            forced_mode=agent_mode
        )

        # 5. Text-To-Speech synthesis
        audio_base64 = self.tts.synthesize_to_base64(grounded_answer.answer)

        latency_ms = round((time.time() - start_time) * 1000, 2)

        return VoiceQueryResponse(
            transcription=query_text,
            answer=grounded_answer,
            audio_base64=audio_base64,
            latency_ms=latency_ms
        )
