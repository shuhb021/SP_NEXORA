import os
from pathlib import Path
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent

class Settings(BaseModel):
    # App
    APP_NAME: str = "NEXAURA ORC - Document Intelligence & Voice Agent"
    APP_VERSION: str = "1.0.0"
    HOST: str = os.getenv("ORC_HOST", "127.0.0.1")
    PORT: int = int(os.getenv("ORC_PORT", "8001"))
    DEBUG: bool = os.getenv("ORC_DEBUG", "True").lower() == "true"

    # Storage paths
    UPLOAD_DIR: Path = BASE_DIR / "data" / "uploads"
    PROCESSED_DIR: Path = BASE_DIR / "data" / "processed"

    # MongoDB
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "nexaura_knowledge")

    # Qdrant Vector Store
    QDRANT_URL: str = os.getenv("QDRANT_URL", "http://localhost:6333")
    QDRANT_COLLECTION: str = os.getenv("QDRANT_COLLECTION", "document_clauses")

    # Ollama Local LLM (installed on Drive E, running on 127.0.0.1:11434)
    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434")
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "qwen2.5-coder:7b")
    OLLAMA_FALLBACK_MODEL: str = os.getenv("OLLAMA_FALLBACK_MODEL", "qwen2.5-coder:3b")
    AUTO_PULL_MODELS: bool = False  # NEVER download or pull models automatically

    # Google Gemini Fallback
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")

    # Voice / STT / TTS
    WHISPER_MODEL: str = os.getenv("WHISPER_MODEL", "base")
    TTS_ENGINE: str = os.getenv("TTS_ENGINE", "browser")  # browser / pyttsx3 / piper

    # Retrieval Weights
    HYBRID_DENSE_WEIGHT: float = float(os.getenv("HYBRID_DENSE_WEIGHT", "0.6"))
    HYBRID_SPARSE_WEIGHT: float = float(os.getenv("HYBRID_SPARSE_WEIGHT", "0.4"))

    # Token Limits
    CONTEXT_WINDOW_TOKEN_LIMIT: int = int(os.getenv("CONTEXT_WINDOW_TOKEN_LIMIT", "100000"))  # 100K token limit for 1 window
    USER_TOTAL_TOKEN_LIMIT: int = int(os.getenv("USER_TOTAL_TOKEN_LIMIT", "550000"))          # 550K token limit per user ID across all windows

settings = Settings()

# Ensure directories exist
settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
settings.PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
