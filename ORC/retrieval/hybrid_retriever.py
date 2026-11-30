from typing import List, Dict, Any, Tuple, Optional
from ..storage.vector_store import VectorStore
from ..storage.bm25_index import BM25Index
from ..models.schemas import ClauseModel

class HybridRetriever:
    """
    Hybrid retrieval combining Dense Semantic Vector Search (FastEmbed all-MiniLM-L6-v2)
    + Sparse Lexical Keyword Search (BM25Okapi) using Reciprocal Rank Fusion (RRF).
    """

    def __init__(self, vector_store: VectorStore, bm25_index: BM25Index, rrf_k: int = 60):
        self.vector_store = vector_store
        self.bm25_index = bm25_index
        self.rrf_k = rrf_k
        self.last_diagnostics: List[Dict[str, Any]] = []

    def retrieve_hybrid(
        self,
        query: str,
        top_k: int = 8,
        document_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        results = self.retrieve(query, top_k=top_k, document_id=document_id)
        return [{"clause_number": c.clause_number, "text": c.text, "score": s, "page_number": c.page_number} for c, s in results]

    def retrieve(
        self,
        query: str,
        top_k: int = 8,
        document_id: Optional[str] = None,
        allowed_document_ids: Optional[List[str]] = None
    ) -> List[Tuple[ClauseModel, float]]:
        results, _ = self.retrieve_with_diagnostics(
            query, top_k=top_k, document_id=document_id, allowed_document_ids=allowed_document_ids
        )
        return results

    def retrieve_with_diagnostics(
        self,
        query: str,
        top_k: int = 8,
        document_id: Optional[str] = None,
        allowed_document_ids: Optional[List[str]] = None
    ) -> Tuple[List[Tuple[ClauseModel, float]], List[Dict[str, Any]]]:
        # 1. Expand candidate pool to prevent early truncation
        pool_size = max(50, top_k * 6)
        dense_results = self.vector_store.search(query, top_k=pool_size)
        bm25_results = self.bm25_index.search(query, top_k=pool_size)

        clause_map: Dict[str, ClauseModel] = {}
        rrf_scores: Dict[str, float] = {}
        dense_ranks: Dict[str, int] = {}
        bm25_ranks: Dict[str, int] = {}
        dense_scores_map: Dict[str, float] = {}
        bm25_scores_map: Dict[str, float] = {}

        def is_doc_allowed(cid_doc: str) -> bool:
            if document_id and cid_doc != document_id:
                return False
            if allowed_document_ids is not None and cid_doc not in allowed_document_ids:
                return False
            return True

        # 2. Accumulate dense rankings
        for rank, (clause, score) in enumerate(dense_results):
            if not is_doc_allowed(clause.document_id):
                continue
            cid = clause.id
            clause_map[cid] = clause
            dense_ranks[cid] = rank + 1
            dense_scores_map[cid] = score
            rrf_scores[cid] = rrf_scores.get(cid, 0.0) + (1.0 / (self.rrf_k + rank + 1))

        # 3. Accumulate BM25 rankings
        for rank, (clause, score) in enumerate(bm25_results):
            if not is_doc_allowed(clause.document_id):
                continue
            cid = clause.id
            clause_map[cid] = clause
            bm25_ranks[cid] = rank + 1
            bm25_scores_map[cid] = score
            rrf_scores[cid] = rrf_scores.get(cid, 0.0) + (1.0 / (self.rrf_k + rank + 1))

        # 4. Sort clauses by combined RRF score
        sorted_cids = sorted(rrf_scores.keys(), key=lambda cid: rrf_scores[cid], reverse=True)
        max_rrf = rrf_scores[sorted_cids[0]] if sorted_cids else 1.0

        merged_results: List[Tuple[ClauseModel, float]] = []
        diagnostics: List[Dict[str, Any]] = []

        for final_rank, cid in enumerate(sorted_cids[:top_k], 1):
            clause = clause_map[cid]
            norm_score = round(rrf_scores[cid] / max_rrf, 4) if max_rrf > 0 else 1.0
            merged_results.append((clause, norm_score))

            diagnostics.append({
                "final_rank": final_rank,
                "clause_id": cid,
                "clause_number": clause.clause_number,
                "page_number": clause.page_number,
                "title": clause.title or "",
                "normalized_rrf_score": norm_score,
                "dense_rank": dense_ranks.get(cid, None),
                "dense_score": dense_scores_map.get(cid, 0.0),
                "bm25_rank": bm25_ranks.get(cid, None),
                "bm25_score": bm25_scores_map.get(cid, 0.0)
            })

        self.last_diagnostics = diagnostics
        return merged_results, diagnostics
