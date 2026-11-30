import fitz  # PyMuPDF
from typing import List, Dict, Any, Optional
from pathlib import Path

class PDFExtractor:
    """
    Extracts native text, blocks, font sizes, tables, and metadata
    from PDF files using PyMuPDF (fitz).
    """

    def extract_document(self, pdf_path: str | Path) -> Dict[str, Any]:
        path = Path(pdf_path)
        doc = fitz.open(str(path))
        try:
            metadata = doc.metadata or {}
            pages_data = []
            full_text_parts = []

            for page_idx, page in enumerate(doc):
                page_num = page_idx + 1
                page_text = page.get_text("text")
                full_text_parts.append(page_text)

                # Extract detailed text blocks with coordinates and line structure
                blocks = page.get_text("blocks")  # (x0, y0, x1, y1, text, block_no, block_type)
                structured_blocks = []

                for b in blocks:
                    if len(b) >= 5 and b[4].strip():
                        structured_blocks.append({
                            "bbox": [round(coord, 2) for coord in b[:4]],
                            "text": b[4].strip(),
                            "block_id": b[5] if len(b) > 5 else 0,
                            "type": "text" if (len(b) <= 6 or b[6] == 0) else "image"
                        })

                # Check for tables using PyMuPDF table finder if available
                tables_data = []
                try:
                    tabs = page.find_tables()
                    for tab in tabs:
                        tables_data.append(tab.extract())
                except Exception:
                    pass

                pages_data.append({
                    "page_number": page_num,
                    "width": round(page.rect.width, 2),
                    "height": round(page.rect.height, 2),
                    "raw_text": page_text,
                    "blocks": structured_blocks,
                    "tables": tables_data
                })
        finally:
            doc.close()

        # Try to infer document title or standard number from metadata or first page
        title = metadata.get("title") or ""
        if not title and pages_data:
            first_lines = pages_data[0]["raw_text"].strip().split("\n")
            title = first_lines[0][:120] if first_lines else path.stem

        return {
            "filename": path.name,
            "title": title or path.stem,
            "total_pages": len(pages_data),
            "metadata": metadata,
            "full_text": "\n\n".join(full_text_parts),
            "pages": pages_data
        }
