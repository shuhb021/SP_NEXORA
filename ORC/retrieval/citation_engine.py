from typing import List, Dict, Any, Tuple
import re
from ..models.schemas import ClauseModel, CitationModel
from ..parsers.cleaner import TextCleaner

class CitationEngine:
    """
    Evidence citation engine: maps answers and retrieved context
    back to standard numbers, clause numbers, pages, and complete clause bodies
    without lossy arbitrary truncation.
    """

    def __init__(self):
        self.cleaner = TextCleaner()

    def generate_citations(
        self,
        retrieved_clauses: List[Tuple[ClauseModel, float]],
        document_title: str = "Document",
        standard_number: str | None = None,
        max_clause_length: int = 1400
    ) -> List[CitationModel]:
        citations = []
        seen = set()

        for item in retrieved_clauses:
            if isinstance(item, tuple):
                clause, score = item
            elif isinstance(item, dict):
                clause = ClauseModel(
                    id=item.get("id", "c1"),
                    document_id=item.get("document_id", "doc1"),
                    clause_number=item.get("clause_number", "1.0"),
                    text=item.get("text", ""),
                    page_number=item.get("page_number", 1)
                )
                score = item.get("score", 1.0)
            else:
                clause = item
                score = 1.0

            cid = f"{clause.document_id}_{clause.clause_number}_{clause.page_number}"
            if cid in seen:
                continue
            seen.add(cid)

            # Strip any residual running headers or footers from the clause body
            clean_body = self.cleaner.strip_running_headers_footers(
                clause.text,
                clause.page_number,
                document_title
            )

            # Preserve the complete clause body. If exceptionally long, truncate cleanly at sentence boundary.
            if len(clean_body) > max_clause_length:
                sentences = re.split(r"(?<=[.!?])\s+", clean_body)
                truncated_parts = []
                cur_len = 0
                for s in sentences:
                    if cur_len + len(s) > max_clause_length:
                        break
                    truncated_parts.append(s)
                    cur_len += len(s)
                snippet = " ".join(truncated_parts).strip()
                if not snippet:
                    snippet = clean_body[:max_clause_length] + "..."
                else:
                    snippet += " [Clause text continues...]"
            else:
                snippet = clean_body

            citations.append(CitationModel(
                document_id=clause.document_id,
                document_title=document_title,
                standard_or_doc_num=standard_number,
                clause_number=clause.clause_number,
                page_number=clause.page_number,
                source_text=snippet,
                confidence=score
            ))

        return citations

    def format_evidence_prompt(self, citations: List[CitationModel]) -> str:
        """
        Formats retrieved citations into a grounded context prompt for LLM.
        """
        if not citations:
            return "No specific evidence clauses retrieved."

        lines = ["=== RETRIEVED SOURCE EVIDENCE ==="]
        for idx, cit in enumerate(citations, 1):
            clause_str = f"Clause {cit.clause_number}" if cit.clause_number else "Section"
            std_str = f" [{cit.standard_or_doc_num}]" if cit.standard_or_doc_num else ""
            lines.append(f"[{idx}] {cit.document_title}{std_str} | {clause_str} | Page {cit.page_number}:")
            lines.append(f'"{cit.source_text}"')
            lines.append("")

        return "\n".join(lines)
