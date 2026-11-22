import io
import os
from pathlib import Path
from typing import Dict, Any, Optional
from ..config import settings

class STTEngine:
    """
    Speech-To-Text (STT) Engine using faster-whisper or whisper.
    Transcribes spoken questions from audio files or browser audio payloads.
    """

    def __init__(self):
        self._model = None
        self._engine_type = None
        self._init_engine()

    def _init_engine(self):
        # 1. Try faster-whisper
        try:
            from faster_whisper import WhisperModel
            self._model = WhisperModel(settings.WHISPER_MODEL, device="auto", compute_type="default")
            self._engine_type = "faster-whisper"
            return
        except Exception:
            pass

        # 2. Try standard whisper
        try:
            import whisper
            self._model = whisper.load_model(settings.WHISPER_MODEL)
            self._engine_type = "whisper"
            return
        except Exception:
            pass

        self._engine_type = "uninitialized"

    def is_available(self) -> bool:
        return self._model is not None

    def transcribe_audio_file(self, audio_path: str | Path) -> Dict[str, Any]:
        """
        Transcribes audio from a file path.
        """
        path = str(audio_path)
        if not os.path.exists(path):
            return {"success": False, "text": "", "error": "Audio file not found"}

        if self._engine_type == "faster-whisper":
            try:
                segments, info = self._model.transcribe(path, beam_size=5)
                full_text = " ".join(seg.text.strip() for seg in segments)
                return {
                    "success": True,
                    "text": full_text,
                    "language": info.language,
                    "engine": "faster-whisper"
                }
            except Exception as e:
                return {"success": False, "text": "", "error": str(e)}

        elif self._engine_type == "whisper":
            try:
                result = self._model.transcribe(path)
                return {
                    "success": True,
                    "text": result.get("text", "").strip(),
                    "language": result.get("language", "en"),
                    "engine": "whisper"
                }
            except Exception as e:
                return {"success": False, "text": "", "error": str(e)}

        return {
            "success": False,
            "text": "",
            "error": "Local Whisper model not initialized. Ensure faster-whisper is installed."
        }
