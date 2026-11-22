import re

class TextCleaner:
    """
    Normalizes text, corrects common OCR artifacts, fixes hyphenation,
    and strips noise from extracted pages.
    """

    def clean_text(self, text: str) -> str:
        if not text:
            return ""

        # 1. Normalize line endings
        text = text.replace("\r\n", "\n").replace("\r", "\n")

        # 2. Fix hyphenated line breaks (e.g., "require-\nment" -> "requirement")
        text = re.sub(r"(\b[a-zA-Z]{2,})-\n([a-zA-Z]{2,}\b)", r"\1\2", text)

        # 3. Normalize unicode spaces and unusual quotes
        text = text.replace("\u00a0", " ").replace("\u2019", "'").replace("\u2018", "'")
        text = text.replace("\u201c", '"').replace("\u201d", '"')
        text = text.replace("\u2013", "-").replace("\u2014", "-")

        # 4. Remove excessive consecutive blank lines (limit to max 2)
        text = re.sub(r"\n{3,}", "\n\n", text)

        # 5. Clean common OCR misreads in numeric/clause contexts
        # e.g., "IS : 456" -> "IS 456", "C1ause" -> "Clause"
        text = re.sub(r"\bIS\s*:\s*([0-9]+)\b", r"IS \1", text, flags=re.IGNORECASE)
        text = re.sub(r"\bC1ause\b", "Clause", text)

        return text.strip()

    def strip_running_headers_footers(self, text: str, page_number: int) -> str:
        """
        Removes common 'Page X of Y' or solitary page numbers at boundaries.
        """
        lines = text.split("\n")
        cleaned_lines = []

        for line in lines:
            stripped = line.strip()
            # If line is solely page number e.g. "Page 12" or "12"
            if re.match(r"^(?:page\s+)?([0-9]+)(?:\s+of\s+[0-9]+)?$", stripped, re.IGNORECASE):
                continue
            cleaned_lines.append(line)

        return "\n".join(cleaned_lines)
