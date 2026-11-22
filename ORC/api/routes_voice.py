import time
import shutil
import uuid
from typing import Optional
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Form, HTTPException

from ..config import settings
from ..voice.voice_agent import VoiceAgent
from ..voice.stt_engine import STTEngine
from ..models.schemas import VoiceQueryResponse
from .routes_chat import hybrid_retriever, orchestrator, citation_engine
from .routes_documents import storage

router = APIRouter(prefix="/voice", tags=["voice"])

voice_agent = VoiceAgent(
    hybrid_retriever=hybrid_retriever,
    llm_orchestrator=orchestrator,
    citation_engine=citation_engine
)
stt_engine = STTEngine()

@router.post("/ask", response_model=VoiceQueryResponse)
async def voice_ask(
    file: Optional[UploadFile] = File(None),
    question: Optional[str] = Form(None),
    document_id: Optional[str] = Form(None),
    agent_mode: str = Form("auto")
):
    """
    Voice Agent query endpoint:
    1. Receives audio recording (WAV, MP3, WebM) or text question
    2. Transcribes speech using faster-whisper / Whisper
    3. Runs hybrid retrieval (Dense + BM25) across indexed clauses
    4. Generates grounded answer using pre-installed Ollama model
    5. Synthesizes spoken response audio (TTS) and returns citations
    """
    audio_path = None
    if file:
        temp_name = f"voice_{uuid.uuid4().hex[:8]}_{file.filename or 'audio.wav'}"
        temp_path = settings.UPLOAD_DIR / temp_name
        try:
            with open(temp_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
            audio_path = temp_path
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to read audio file: {str(e)}")

    if not audio_path and not question:
        raise HTTPException(status_code=400, detail="Either audio file or question text must be provided")

    doc_title = "Document"
    std_num = None
    if document_id:
        doc = storage.get_document(document_id)
        if doc:
            doc_title = doc.get("title", doc_title)
            std_num = doc.get("standard_number")

    response = voice_agent.handle_voice_query(
        audio_file_path=audio_path,
        transcribed_text=question,
        document_title=doc_title,
        standard_number=std_num,
        agent_mode=agent_mode
    )

    # Clean up temporary audio file
    if audio_path and audio_path.exists():
        try:
            audio_path.unlink()
        except Exception:
            pass

    return response

@router.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """Quick speech-to-text transcription endpoint."""
    temp_path = settings.UPLOAD_DIR / f"temp_stt_{uuid.uuid4().hex[:8]}.wav"
    try:
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        res = stt_engine.transcribe_audio_file(temp_path)
    finally:
        if temp_path.exists():
            temp_path.unlink()

    return res
