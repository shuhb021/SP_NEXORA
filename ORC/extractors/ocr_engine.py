import fitz
import io
import os
import sys
import base64
import platform
import tempfile
import subprocess
from typing import List, Dict, Any, Optional
from pathlib import Path

class OCREngine:
    """
    OCR Engine for scanned pages and images.
    Supports Windows Native Media OCR, PaddleOCR, Tesseract, or vision-model fallback.
    """

    def __init__(self):
        self._paddle = None
        self._tesseract_available = False
        self._windows_ocr_script = Path(__file__).resolve().parent / "windows_ocr.ps1"
        self._init_engines()

    def _init_engines(self):
        # Try importing PaddleOCR if installed
        try:
            from paddleocr import PaddleOCR
            self._paddle = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)
        except Exception:
            self._paddle = None

        # Try importing pytesseract
        try:
            import pytesseract
            self._tesseract_available = True
        except Exception:
            self._tesseract_available = False

    def _run_windows_ocr(self, img_bytes: bytes) -> Optional[str]:
        if platform.system() != "Windows" or not self._windows_ocr_script.exists():
            return None

        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as f:
                f.write(img_bytes)
                tmp_path = f.name

            res = subprocess.run(
                [
                    "powershell",
                    "-NoProfile",
                    "-ExecutionPolicy",
                    "Bypass",
                    "-File",
                    str(self._windows_ocr_script),
                    "-ImagePath",
                    tmp_path,
                ],
                capture_output=True,
                text=True,
                timeout=30,
            )
            if res.returncode == 0 and res.stdout.strip():
                return res.stdout.strip()
        except Exception as e:
            print(f"[OCREngine] Windows OCR error: {e}")
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except Exception:
                    pass
        return None

    def ocr_page_pixmap(self, page: fitz.Page, dpi: int = 200) -> str:
        """
        Renders a PDF page to image and runs OCR on it.
        """
        pix = page.get_pixmap(dpi=dpi)
        img_bytes = pix.tobytes("png")

        # 1. Try Windows Native Media OCR (fast, 100% local, built-in)
        win_text = self._run_windows_ocr(img_bytes)
        if win_text:
            return win_text

        # 2. Try PaddleOCR
        if self._paddle:
            try:
                import numpy as np
                from PIL import Image
                img = Image.open(io.BytesIO(img_bytes))
                img_np = np.array(img)
                results = self._paddle.ocr(img_np, cls=True)
                lines = []
                if results and results[0]:
                    for line in results[0]:
                        lines.append(line[1][0])
                return "\n".join(lines)
            except Exception:
                pass

        # 3. Try Tesseract
        if self._tesseract_available:
            try:
                import pytesseract
                from PIL import Image
                img = Image.open(io.BytesIO(img_bytes))
                return pytesseract.image_to_string(img)
            except Exception:
                pass

        # 4. Fallback: return any native text fitz could see, or placeholder for vision LLM
        raw_text = page.get_text("text").strip()
        if raw_text:
            return raw_text
        return "[Scanned page: OCR engine not configured locally. Vision LLM fallback recommended.]"

    def render_page_base64(self, page: fitz.Page, dpi: int = 150) -> str:
        """
        Renders page to JPEG and returns base64 string for vision models.
        """
        pix = page.get_pixmap(dpi=dpi)
        img_bytes = pix.tobytes("jpeg")
        return base64.b64encode(img_bytes).decode("utf-8")
