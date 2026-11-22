import re
import os
import base64
import tempfile
from typing import Dict, Any, Optional

class TTSEngine:
    """
    Text-to-Speech (TTS) Engine.
    Converts grounded LLM responses into spoken audio using pyttsx3, Piper,
    or formats for browser Web Speech synthesis.
    """

    def __init__(self):
        self._engine = None
        self._init_engine()

    def _init_engine(self):
        try:
            import pyttsx3
            self._engine = pyttsx3.init()
            self._engine.setProperty("rate", 165)
        except Exception:
            self._engine = None

    def clean_text_for_speech(self, text: str) -> str:
        """
        Removes markdown formatting, asterisks, brackets, and code blocks
        so the spoken voice sounds natural.
        """
        # Remove markdown links [text](url) -> text
        text = re.sub(r"\[([^\]]+)\]\([^\)]+\)", r"\1", text)
        # Remove bold/italic asterisks
        text = text.replace("**", "").replace("*", "")
        # Remove hashtags and backticks
        text = re.sub(r"#+\s*", "", text)
        text = text.replace("`", "")
        # Remove bullet symbols
        text = re.sub(r"^\s*[-•]\s*", "", text, flags=re.MULTILINE)
        return text.strip()

    def synthesize_to_base64(self, text: str) -> Optional[str]:
        cleaned = self.clean_text_for_speech(text)
        if not cleaned:
            return None

        if self._engine:
            try:
                with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                    tmp_path = tmp.name
                
                self._engine.save_to_file(cleaned, tmp_path)
                self._engine.runAndWait()

                if os.path.exists(tmp_path) and os.path.getsize(tmp_path) > 0:
                    with open(tmp_path, "rb") as f:
                        b64_audio = base64.b64encode(f.read()).decode("utf-8")
                    os.unlink(tmp_path)
                    return b64_audio
            except Exception:
                pass
        return None
