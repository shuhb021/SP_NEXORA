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

    def strip_running_headers_footers(self, text: str, page_number: int, document_title: str | None = None) -> str:
        """
        Removes running headers, footers, UIN lines, and repetitive document
        descriptors while preserving all substantive clause and policy text.
        """
        lines = text.split("\n")
        cleaned_lines = []

        for i, line in enumerate(lines):
            stripped = line.strip()
            if not stripped:
                cleaned_lines.append("")
                continue

            # Page numbers: "Page 10 of 37", "Page 10", "10 of 37", "10"
            if re.match(r"^(?:page\s+)?([0-9]+)(?:\s+of\s+[0-9]+)?$", stripped, re.IGNORECASE):
                continue

            # Policy header/footer metadata: e.g. "FnU dated: ... UIN: ... Page 10 of 37"
            if re.search(r"UIN:\s*[A-Z0-9]+", stripped, re.IGNORECASE) and ("page" in stripped.lower() or "dated" in stripped.lower()):
                continue

            # Top-of-page running title repeats (first 4 lines of page only)
            if i < 4:
                if re.search(r"Terms and Conditions\s*$", stripped, re.IGNORECASE) or re.search(r"non-participating.*life insurance plan", stripped, re.IGNORECASE):
                    continue
                if document_title and (document_title.lower() in stripped.lower() or stripped.lower() in document_title.lower()):
                    if len(stripped) < 120 and not re.search(r"\b(?:Clause|Section|Part|[A-Z]\.[0-9]+)\b", stripped):
                        continue

            cleaned_lines.append(line)

        return "\n".join(cleaned_lines).strip()

def clean_extracted_text(text: str) -> str:
    """Convenience function for cleaning raw extracted document text."""
    cleaner = TextCleaner()
    return cleaner.clean_text(text)
