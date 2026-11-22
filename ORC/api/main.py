from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from ..config import settings
from .routes_documents import router as documents_router, storage, vector_store
from .routes_chat import router as chat_router, orchestrator
from .routes_voice import router as voice_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: ensure directories and inspect dependencies
    settings.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    settings.PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    yield
    # Shutdown logic if needed

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Local Document Intelligence + Voice Agent System for technical standards, administrative documents, and clauses.",
    lifespan=lifespan
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API Routers
app.include_router(documents_router, prefix="/api")
app.include_router(chat_router, prefix="/api")
app.include_router(voice_router, prefix="/api")

@app.get("/")
def root():
    return {
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs_url": "/docs",
        "health_url": "/api/health"
    }

@app.get("/api/health")
def health_check():
    """
    System diagnostic endpoint:
    Checks status of Ollama (Drive E), MongoDB, Vector Store, and Gemini fallback.
    """
    ollama_ok = orchestrator.ollama.is_available()
    installed_models = orchestrator.ollama.get_installed_models()
    mongo_ok = storage.is_connected()
    gemini_ok = orchestrator.gemini.is_configured()

    return {
        "status": "healthy" if (ollama_ok or gemini_ok) else "degraded",
        "ollama": {
            "connected": ollama_ok,
            "base_url": settings.OLLAMA_BASE_URL,
            "active_model": orchestrator.ollama.get_active_model(),
            "installed_models_count": len(installed_models),
            "installed_models": installed_models
        },
        "mongodb": {
            "connected": mongo_ok,
            "database": settings.MONGODB_DB_NAME
        },
        "vector_store": {
            "qdrant_connected": vector_store._qdrant_available,
            "dense_index_ready": True
        },
        "gemini_fallback": {
            "configured": gemini_ok,
            "model": settings.GEMINI_MODEL
        }
    }
