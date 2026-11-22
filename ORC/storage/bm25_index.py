import re
from typing import List, Dict, Any, Tuple
from rank_bm25 import BM25Okapi
from ..models.schemas import ClauseModel

class BM25Index:
    """
    Lexical keyword index using BM25Okapi for exact clause identifiers,
    standard numbers (e.g. 'IS 456'), dates, and domain terminology.
    """

    def __init__(self):
        self.clauses: List[ClauseModel] = []
        self.tokenized_corpus: List[List[str]] = []
        self.bm25: BM25Okapi | None = None

    def _tokenize(self, text: str) -> List[str]:
        # Split into alphanumeric tokens, lowercase, preserving hyphenated terms
        return [t.lower() for t in re.findall(r"\b[A-Za-z0-9\.-]+\b", text) if len(t) > 1]

    def build_index(self, clauses: List[ClauseModel]):
        self.clauses = clauses
        self.tokenized_corpus = []

        for c in clauses:
            # Combine clause number, title, and text for rich keyword retrieval
            content = f"{c.clause_number} {c.title or ''} {c.text}"
            tokens = self._tokenize(content)
            self.tokenized_corpus.append(tokens)

        if self.tokenized_corpus:
            self.bm25 = BM25Okapi(self.tokenized_corpus)
        else:
            self.bm25 = None

    def search(self, query: str, top_k: int = 5) -> List[Tuple[ClauseModel, float]]:
        if not self.bm25 or not self.clauses:
            return []

        query_tokens = self._tokenize(query)
        if not query_tokens:
            return []

        doc_scores = self.bm25.get_scores(query_tokens)
        max_score = max(doc_scores) if len(doc_scores) > 0 and max(doc_scores) > 0 else 1.0

        # Sort indices by score descending
        scored_indices = sorted(range(len(doc_scores)), key=lambda i: doc_scores[i], reverse=True)

        results = []
        for idx in scored_indices[:top_k]:
            raw_score = doc_scores[idx]
            if raw_score <= 0.0:
                continue
            normalized_score = raw_score / max_score
            results.append((self.clauses[idx], round(float(normalized_score), 4)))

        return results
