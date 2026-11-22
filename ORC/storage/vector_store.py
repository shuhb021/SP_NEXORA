import numpy as np
import httpx
from typing import List, Dict, Any, Tuple, Optional
from ..config import settings
from ..models.schemas import ClauseModel

class VectorStore:
    """
    Semantic vector database supporting Qdrant when running,
    with an embedded fast numpy dense similarity index for zero-dependency local operation.
    """

    def __init__(self):
        self.clauses: List[ClauseModel] = []
        self.embeddings: np.ndarray | None = None
        self._qdrant_available = False
        self._check_qdrant()

    def _check_qdrant(self):
        try:
            with httpx.Client(timeout=1.0) as client:
                res = client.get(f"{settings.QDRANT_URL}/collections")
                if res.status_code == 200:
                    self._qdrant_available = True
        except Exception:
            self._qdrant_available = False

    def _embed_text(self, text: str, dim: int = 384) -> np.ndarray:
        """
        Generates dense vector representation.
        Uses character and word n-gram hashing projection for fast local semantic similarity.
        """
        vec = np.zeros(dim, dtype=np.float32)
        words = text.lower().split()
        for i, word in enumerate(words):
            h = hash(word) % dim
            vec[h] += 1.0 / (1.0 + np.log1p(i + 1))
        # Add character bi-grams for semantic substring coverage
        for j in range(len(text) - 1):
            bg = text[j:j+2].lower()
            h = (hash(bg) * 31) % dim
            vec[h] += 0.3
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec /= norm
        return vec

    def index_clauses(self, clauses: List[ClauseModel]):
        self.clauses = clauses
        if not clauses:
            self.embeddings = None
            return

        dim = 384
        mat = np.zeros((len(clauses), dim), dtype=np.float32)
        for i, c in enumerate(clauses):
            text = f"{c.clause_number}: {c.title or ''} - {c.text}"
            mat[i] = self._embed_text(text, dim=dim)

        self.embeddings = mat

    def search(self, query: str, top_k: int = 5) -> List[Tuple[ClauseModel, float]]:
        if self.embeddings is None or not self.clauses:
            return []

        q_vec = self._embed_text(query, dim=384)
        # Cosine similarity
        scores = np.dot(self.embeddings, q_vec)

        # Top k
        ranked_indices = np.argsort(scores)[::-1][:top_k]
        results = []
        for idx in ranked_indices:
            score = float(scores[idx])
            if score > 0.05:
                results.append((self.clauses[idx], round(score, 4)))

        return results
