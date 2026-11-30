import numpy as np
import httpx
from typing import List, Dict, Any, Tuple, Optional
from fastembed import TextEmbedding
from ..config import settings
from ..models.schemas import ClauseModel

class VectorStore:
    """
    Semantic vector database supporting Qdrant when running,
    with an embedded local FastEmbed all-MiniLM-L6-v2 ONNX dense semantic similarity index (384-dim).
    """

    MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
    DIM = 384
    INDEX_VERSION = "2.0-all-MiniLM-L6-v2"

    def __init__(self, model_name: str = MODEL_NAME):
        self.clauses: List[ClauseModel] = []
        self.embeddings: np.ndarray | None = None
        self._cache: Dict[str, np.ndarray] = {}
        self.model_name = model_name
        self.index_version = self.INDEX_VERSION
        self._embedder: TextEmbedding | None = None
        self._init_embedder()
        self._qdrant_available = False
        self._check_qdrant()

    def _init_embedder(self):
        try:
            self._embedder = TextEmbedding(model_name=self.model_name)
        except Exception as e:
            print(f"[VectorStore] Failed to initialize FastEmbed ({self.model_name}): {e}")
            self._embedder = None

    def _check_qdrant(self):
        try:
            with httpx.Client(timeout=1.0) as client:
                res = client.get(f"{settings.QDRANT_URL}/collections")
                if res.status_code == 200:
                    self._qdrant_available = True
        except Exception:
            self._qdrant_available = False

    def _embed_text(self, text: str) -> np.ndarray:
        """
        Generates true all-MiniLM-L6-v2 384-dimensional normalized dense vector.
        """
        if self._embedder is None:
            self._init_embedder()
        if self._embedder is None:
            raise RuntimeError(f"FastEmbed {self.model_name} is unavailable. Fake embeddings are forbidden.")

        clean_text = text.strip()
        if not clean_text:
            clean_text = "empty"

        vecs = list(self._embedder.embed([clean_text]))
        vec = np.asarray(vecs[0], dtype=np.float32)
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec /= norm
        return vec

    def _generate_embedding(self, text: str) -> np.ndarray:
        return self._embed_text(text)

    def _embed_batch(self, texts: List[str], batch_size: int = 32) -> np.ndarray:
        """
        Batch-embeds texts using all-MiniLM-L6-v2 with L2 normalization.
        """
        if self._embedder is None:
            self._init_embedder()
        if self._embedder is None:
            raise RuntimeError(f"FastEmbed {self.model_name} is unavailable. Fake embeddings are forbidden.")

        sanitized = [t.strip() if t.strip() else "empty" for t in texts]
        vecs = list(self._embedder.embed(sanitized, batch_size=batch_size))
        mat = np.asarray(vecs, dtype=np.float32)
        norms = np.linalg.norm(mat, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        mat /= norms
        return mat

    def index_clauses(self, clauses: List[ClauseModel]):
        self.clauses = clauses
        if not clauses:
            self.embeddings = None
            return

        # Cache-accelerated embedding: only embed clauses that aren't already cached
        missing_clauses = [c for c in clauses if c.id not in self._cache]
        if missing_clauses:
            missing_texts = [f"Clause {c.clause_number}: {c.title or ''} - {c.text}" for c in missing_clauses]
            new_embeddings = self._embed_batch(missing_texts)
            for c, emb in zip(missing_clauses, new_embeddings):
                self._cache[c.id] = emb

        # Assemble final matrix from memory cache (O(1) assembly, zero duplicate inference)
        self.embeddings = np.array([self._cache[c.id] for c in clauses], dtype=np.float32)

    def search(self, query: str, top_k: int = 10) -> List[Tuple[ClauseModel, float]]:
        if self.embeddings is None or not self.clauses:
            return []

        q_vec = self._embed_text(query)
        # Cosine similarity: dot product of L2-normalized vectors
        scores = np.dot(self.embeddings, q_vec)

        ranked_indices = np.argsort(scores)[::-1][:top_k]
        results = []
        for idx in ranked_indices:
            score = float(scores[idx])
            results.append((self.clauses[idx], round(score, 4)))

        return results
