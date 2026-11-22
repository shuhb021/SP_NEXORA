from typing import List, Dict, Any, Tuple
from ..models.schemas import ClauseModel, CitationModel

class CitationEngine:
    """
    Evidence citation engine: maps answers and retrieved context
    back to standard numbers, clause numbers, pages, and exact quotes.
    """

    def generate_citations(
        self,
        retrieved_clauses: List[Tuple[ClauseModel, float]],
        document_title: str = "Document",
        standard_number: str | None = None
    ) -> List[CitationModel]:
        citations = []
        seen = set()

        for clause, score in retrieved_clauses:
            cid = f"{clause.document_id}_{clause.clause_number}_{clause.page_number}"
            if cid in seen:
                continue
            seen.add(cid)

            # Extract first 2-3 sentences as representative source text snippet
            sentences = clause.text.split(".")
            snippet = ". ".join(s.strip() for s in sentences[:2] if s.strip()) + "."
            if len(snippet) > 280:
                snippet = snippet[:277] + "..."

            citations.append(CitationModel(
                document_id=clause.document_id,
                document_title=document_title,
                standard_or_doc_num=standard_number,
                clause_number=clause.clause_number,
                page_number=clause.page_number,
                source_text=snippet or clause.text[:200],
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
