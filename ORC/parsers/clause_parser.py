import re
import uuid
from typing import List, Dict, Any, Optional
from ..models.schemas import ClauseModel
from .cleaner import TextCleaner

class ClauseParser:
    """
    Identifies clauses, subclauses, annexures, and structural hierarchies
    from technical standards and document text.
    """

    def __init__(self):
        self.cleaner = TextCleaner()
        # Matches numbers like: "4.1", "5.2.1", "12.0", "Clause 6.3", "Annex A.1"
        self.clause_pattern = re.compile(
            r"(?:^|\n)(?:(?:Clause|CLAUSE|Section|SECTION|Annex|ANNEX|Appendix|APPENDIX)\s+)?([A-Z0-9]+(?:\.[0-9]+)+|\b[0-9]{1,3}\b)\s*([^\n]{3,80})?",
            re.MULTILINE
        )

    def parse_clauses(self, document_id: str, pages_data: List[Dict[str, Any]]) -> List[ClauseModel]:
        clauses: List[ClauseModel] = []
        clause_counter = 1

        for page in pages_data:
            page_num = page.get("page_number", 1)
            raw_text = self.cleaner.clean_text(page.get("raw_text", ""))
            if not raw_text:
                continue

            # Split into paragraphs / lines
            paragraphs = raw_text.split("\n\n")
            for para in paragraphs:
                para_clean = para.strip()
                if not para_clean:
                    continue

                lines = para_clean.split("\n")
                first_line = lines[0].strip()

                # Check if first line starts with a clause identifier
                match = re.match(
                    r"^(?:(?:Clause|CLAUSE|Section|SECTION|Annex|ANNEX)\s+)?([A-Z0-9]+(?:\.[0-9]+)+|\b[0-9]{1,3}\b)\s*(.*)",
                    first_line
                )

                if match:
                    clause_num = match.group(1)
                    title = match.group(2).strip() or None
                    body = "\n".join(lines[1:]).strip() if len(lines) > 1 else first_line

                    # Determine parent clause (e.g. parent of 5.1.2 is 5.1)
                    parent = None
                    if "." in clause_num:
                        parts = clause_num.split(".")
                        parent = ".".join(parts[:-1])

                    clauses.append(ClauseModel(
                        id=f"{document_id}_c{clause_counter}",
                        document_id=document_id,
                        clause_number=clause_num,
                        title=title,
                        text=para_clean,
                        page_number=page_num,
                        parent_clause=parent,
                        confidence=0.95
                    ))
                    clause_counter += 1
                else:
                    # If this is a substantial paragraph and we have previous clause, can attach or create general block
                    if len(para_clean) > 80:
                        clause_num = f"P{page_num}-{clause_counter}"
                        clauses.append(ClauseModel(
                            id=f"{document_id}_c{clause_counter}",
                            document_id=document_id,
                            clause_number=clause_num,
                            title="Paragraph / Requirement",
                            text=para_clean,
                            page_number=page_num,
                            parent_clause=None,
                            confidence=0.85
                        ))
                        clause_counter += 1

        # Fallback if no structured clauses were identified: chunk by pages/paragraphs
        if not clauses:
            for page in pages_data:
                page_num = page.get("page_number", 1)
                text = self.cleaner.clean_text(page.get("raw_text", ""))
                if text:
                    clauses.append(ClauseModel(
                        id=f"{document_id}_c{clause_counter}",
                        document_id=document_id,
                        clause_number=f"Page {page_num}",
                        title=f"Page {page_num} Content",
                        text=text,
                        page_number=page_num,
                        parent_clause=None,
                        confidence=0.80
                    ))
                    clause_counter += 1

        return clauses
