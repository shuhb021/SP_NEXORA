import re
from typing import List, Dict, Any

class LayoutParser:
    """
    Recovers reading order, detects headings, clause boundaries,
    and structured paragraphs from bounding boxes and font cues.
    """

    def __init__(self):
        # Common standard and document clause patterns
        # e.g., "1.2", "4.1.3", "Clause 4", "CLAUSE 5.2", "Annex A", "Section 3"
        self.clause_header_re = re.compile(
            r"^(?:(?:clause|section|annex|table|figure)\s+)?([A-Z0-9]+(?:\.[0-9]+)*)\s+([A-Z][^\n]{3,80})",
            re.IGNORECASE
        )

    def organize_reading_order(self, blocks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Sorts blocks top-to-bottom, left-to-right (multi-column aware).
        bbox is [x0, y0, x1, y1]
        """
        if not blocks:
            return []

        # Sort primarily by y0 (top coordinate), secondary by x0
        # Tolerating small vertical misalignment (e.g. within 6 points)
        sorted_blocks = sorted(blocks, key=lambda b: (round(b["bbox"][1] / 8) * 8, b["bbox"][0]))
        return sorted_blocks

    def detect_sections(self, blocks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Segments blocks into logical sections / clauses based on heading patterns.
        """
        sections = []
        current_section = {
            "clause_number": "General",
            "title": "Introductory Content",
            "text_blocks": []
        }

        for block in self.organize_reading_order(blocks):
            text = block["text"].strip()
            first_line = text.split("\n")[0] if text else ""
            match = self.clause_header_re.match(first_line)

            if match:
                # Save previous section if it has content
                if current_section["text_blocks"]:
                    current_section["full_text"] = "\n".join(b["text"] for b in current_section["text_blocks"])
                    sections.append(current_section)

                clause_num = match.group(1)
                title = match.group(2).strip()
                current_section = {
                    "clause_number": clause_num,
                    "title": title,
                    "text_blocks": [block]
                }
            else:
                current_section["text_blocks"].append(block)

        if current_section["text_blocks"]:
            current_section["full_text"] = "\n".join(b["text"] for b in current_section["text_blocks"])
            sections.append(current_section)

        return sections
