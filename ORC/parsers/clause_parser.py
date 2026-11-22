import re
import uuid
from typing import List, Dict, Any, Optional
from ..models.schemas import ClauseModel
from .cleaner import TextCleaner

import re
import uuid
from typing import List, Dict, Any, Optional
from ..models.schemas import ClauseModel
from .cleaner import TextCleaner

class ClauseParser:
    """
    Robust, clause-aware parser identifying policy clauses, subclauses,
    technical standards, and structural hierarchies across document pages.
    """

    def __init__(self):
        self.cleaner = TextCleaner()
        # Matches clause boundaries within text:
        # 1. Hierarchical policy identifiers: C.1, C.3.1, C.3.2.1, C.3.2.2, D.3.1.1
        # 2. Technical standards clauses: 5.1, 5.1.2, 12.0
        # 3. Prefixed clauses: Clause 5.1, Section 4.2, Part C, Option A:, Option B:
        # 4. Numbered sections: 1. Definitions, 2. Scope
        self.clause_header_pattern = re.compile(
            r"(?:^|\n)"
            r"(?:[\s\t]*)"
            r"(?:(?:Clause|CLAUSE|Section|SECTION|Annexure|ANNEXURE|Appendix|APPENDIX)\s+)?"
            r"("
            r"[A-Z](?:\.[0-9]+)+|"          # C.1, C.3.1, C.3.2.1, D.3.1.1
            r"[A-Z]\.[0-9]+\b|"            # A.1, B.2, D.1
            r"[0-9]+(?:\.[0-9]+)+|"        # 5.1, 5.1.2
            r"\bPart\s+[A-Z]\b|"           # Part A, Part B, Part C
            r"\bOption\s+[A-Z]:|"          # Option A:, Option B:
            r"\b[0-9]{1,2}\.(?=\s+[A-Z])"  # 1. Definitions, 2. Scope
            r")"
            r"(?:\s*[:\.\-]?\s*([^\n]*))?",
            re.MULTILINE | re.IGNORECASE
        )

    def parse_clauses(
        self,
        document_id: str,
        pages_data: List[Dict[str, Any]],
        document_title: Optional[str] = None
    ) -> List[ClauseModel]:
        clauses: List[ClauseModel] = []
        clause_counter = 1
        last_clause_ctx: Optional[str] = None

        for page in pages_data:
            page_num = page.get("page_number", 1)
            raw_text = self.cleaner.clean_text(page.get("raw_text", ""))
            if not raw_text:
                continue

            # Phase 2: Strip repetitive running headers, footers and UIN metadata
            page_text = self.cleaner.strip_running_headers_footers(raw_text, page_num, document_title)
            if not page_text:
                continue

            # Find all clause boundary matches on this page
            matches = list(self.clause_header_pattern.finditer(page_text))

            if matches:
                # If there is substantive text before the first clause match on this page
                preamble = page_text[:matches[0].start()].strip()
                if len(preamble) > 100:
                    clauses.append(ClauseModel(
                        id=f"{document_id}_c{clause_counter}",
                        document_id=document_id,
                        clause_number=f"{last_clause_ctx} (Cont.)" if last_clause_ctx else f"P{page_num}-Intro",
                        title=f"Continuation of {last_clause_ctx}" if last_clause_ctx else "Section Overview",
                        text=preamble,
                        page_number=page_num,
                        parent_clause=last_clause_ctx,
                        confidence=0.88
                    ))
                    clause_counter += 1

                for i, match in enumerate(matches):
                    start = match.start()
                    end = matches[i+1].start() if i + 1 < len(matches) else len(page_text)
                    clause_body = page_text[start:end].strip()
                    if not clause_body:
                        continue

                    clause_num = match.group(1).strip().rstrip(":.-")
                    raw_title = match.group(2).strip() if match.group(2) else ""

                    # Extract clean title if raw_title is empty or very short
                    title = raw_title.rstrip(":.-").strip() or None
                    if not title and len(clause_body.split("\n")) > 1:
                        first_content_line = clause_body.split("\n")[0].strip()
                        title = first_content_line[:60]

                    # Derive hierarchical parent (e.g. parent of C.3.2.1 is C.3.2)
                    parent = None
                    if "." in clause_num:
                        parts = clause_num.split(".")
                        if len(parts) > 1:
                            parent = ".".join(parts[:-1])

                    clauses.append(ClauseModel(
                        id=f"{document_id}_c{clause_counter}",
                        document_id=document_id,
                        clause_number=clause_num,
                        title=title,
                        text=clause_body,
                        page_number=page_num,
                        parent_clause=parent,
                        confidence=0.96
                    ))
                    clause_counter += 1
                    last_clause_ctx = clause_num

            else:
                # Page has no detected clause header - handle continuation or semantic paragraph split
                paras = [p.strip() for p in page_text.split("\n\n") if len(p.strip()) > 30]
                if not paras:
                    paras = [page_text.strip()]

                for p_idx, para in enumerate(paras):
                    if len(para) < 40 and len(paras) > 1:
                        continue
                    c_id_num = f"{last_clause_ctx} (Cont.)" if last_clause_ctx else f"Page {page_num}.{p_idx + 1}"
                    c_title = f"Continuation of {last_clause_ctx}" if last_clause_ctx else f"Page {page_num} Section {p_idx + 1}"
                    clauses.append(ClauseModel(
                        id=f"{document_id}_c{clause_counter}",
                        document_id=document_id,
                        clause_number=c_id_num,
                        title=c_title,
                        text=para,
                        page_number=page_num,
                        parent_clause=last_clause_ctx,
                        confidence=0.85
                    ))
                    clause_counter += 1

        # Absolute fallback if document had zero extractable clauses
        if not clauses:
            for page in pages_data:
                p_num = page.get("page_number", 1)
                txt = self.cleaner.clean_text(page.get("raw_text", ""))
                if txt:
                    clauses.append(ClauseModel(
                        id=f"{document_id}_c{clause_counter}",
                        document_id=document_id,
                        clause_number=f"Page {p_num}",
                        title=f"Page {p_num} Content",
                        text=txt,
                        page_number=p_num,
                        parent_clause=None,
                        confidence=0.80
                    ))
                    clause_counter += 1

        return clauses
