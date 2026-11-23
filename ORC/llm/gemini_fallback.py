import httpx
from typing import Dict, Any, Optional
from ..config import settings

class GeminiFallbackClient:
    """
    Cloud fallback using Google Gemini Flash when local Ollama is unavailable
    or when extraction/reasoning fails deterministic validation gates.
    """

    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.model = settings.GEMINI_MODEL

    def is_configured(self) -> bool:
        return bool(self.api_key and len(self.api_key) > 10)

    def generate(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.2
    ) -> Dict[str, Any]:
        if not self.is_configured():
            return {
                "success": False,
                "response": "",
                "model": self.model,
                "error": "GEMINI_API_KEY is not configured in environment"
            }

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"

        contents = [{"parts": [{"text": prompt}]}]
        payload: Dict[str, Any] = {
            "contents": contents,
            "generationConfig": {
                "temperature": temperature
            }
        }

        if system_instruction:
            payload["systemInstruction"] = {
                "parts": [{"text": system_instruction}]
            }

        try:
            with httpx.Client(timeout=40.0) as client:
                res = client.post(url, json=payload)
                if res.status_code == 200:
                    data = res.json()
                    candidates = data.get("candidates", [])
                    if candidates:
                        text = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                        usage_meta = data.get("usageMetadata", {})
                        prompt_tokens = usage_meta.get("promptTokenCount") or max(1, len(prompt) // 4)
                        completion_tokens = usage_meta.get("candidatesTokenCount") or max(1, len(text) // 4)
                        return {
                            "success": True,
                            "response": text,
                            "model": self.model,
                            "token_usage": {
                                "prompt_tokens": prompt_tokens,
                                "completion_tokens": completion_tokens,
                                "total_tokens": prompt_tokens + completion_tokens
                            },
                            "error": None
                        }
                return {
                    "success": False,
                    "response": "",
                    "model": self.model,
                    "error": f"Gemini API returned HTTP {res.status_code}: {res.text}"
                }
        except Exception as e:
            return {
                "success": False,
                "response": "",
                "model": self.model,
                "error": f"Gemini request failed: {str(e)}"
            }
