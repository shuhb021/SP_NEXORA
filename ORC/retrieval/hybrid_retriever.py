from typing import List, Dict, Any, Tuple
from ..storage.vector_store import VectorStore
from ..storage.bm25_index import BM25Index
from ..models.schemas import ClauseModel

class HybridRetriever:
    """
    Hybrid retrieval combining Dense Semantic Vector Search + BM25 Keyword Search
    using Reciprocal Rank Fusion (RRF).
    """

    def __init__(self, vector_store: VectorStore, bm25_index: BM25Index, rrf_k: int = 60):
        self.vector_store = vector_store
        self.bm25_index = bm25_index
        self.rrf_k = rrf_k

    def retrieve(self, query: str, top_k: int = 5, document_id: str | None = None) -> List[Tuple[ClauseModel, float]]:
        # 1. Dense semantic search
        dense_results = self.vector_store.search(query, top_k=max(20, top_k * 4))

        # 2. Sparse lexical BM25 search
        bm25_results = self.bm25_index.search(query, top_k=max(20, top_k * 4))

        # 3. Reciprocal Rank Fusion (RRF)
        clause_map: Dict[str, ClauseModel] = {}
        rrf_scores: Dict[str, float] = {}

        for rank, (clause, _) in enumerate(dense_results):
            if document_id and clause.document_id != document_id:
                continue
            cid = clause.id
            clause_map[cid] = clause
            rrf_scores[cid] = rrf_scores.get(cid, 0.0) + (1.0 / (self.rrf_k + rank + 1))

        for rank, (clause, _) in enumerate(bm25_results):
            if document_id and clause.document_id != document_id:
                continue
            cid = clause.id
            clause_map[cid] = clause
            rrf_scores[cid] = rrf_scores.get(cid, 0.0) + (1.0 / (self.rrf_k + rank + 1))

        # Sort clauses by final RRF score descending
        sorted_cids = sorted(rrf_scores.keys(), key=lambda cid: rrf_scores[cid], reverse=True)

        merged_results: List[Tuple[ClauseModel, float]] = []
        max_rrf = rrf_scores[sorted_cids[0]] if sorted_cids else 1.0

        for cid in sorted_cids[:top_k]:
            normalized_score = round(rrf_scores[cid] / max_rrf, 4) if max_rrf > 0 else 1.0
            merged_results.append((clause_map[cid], normalized_score))

        # Fallback if specific document_id filter yielded no matches, grab available clauses of this document
        if not merged_results and document_id:
            for clause in self.vector_store.clauses:
                if clause.document_id == document_id:
                    merged_results.append((clause, 0.5))
                    if len(merged_results) >= top_k:
                        break

        return merged_results
