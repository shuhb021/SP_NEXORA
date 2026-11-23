import httpx
import json
import time
from typing import Dict, Any, List, Optional
from ..config import settings

class OllamaClient:
    """
    Client for local Ollama running from Drive E (127.0.0.1:11434).
    Uses already-installed models without downloading or pulling any new model.
    """

    def __init__(self):
        self.base_url = settings.OLLAMA_BASE_URL.rstrip("/")
        self.preferred_model = settings.OLLAMA_MODEL
        self._active_model: Optional[str] = None
        self._available_models: List[str] = []
        self._last_refresh_time: float = 0.0
        self._refresh_ttl: float = 15.0
        self._refresh_models()

    def _refresh_models(self, force: bool = False) -> List[str]:
        now = time.time()
        if not force and (now - self._last_refresh_time) < self._refresh_ttl:
            return self._available_models

        self._last_refresh_time = now
        try:
            with httpx.Client(timeout=httpx.Timeout(connect=0.5, read=1.0, write=1.0, pool=0.5)) as client:
                res = client.get(f"{self.base_url}/api/tags")
                if res.status_code == 200:
                    data = res.json()
                    self._available_models = [m["name"] for m in data.get("models", [])]
                    
                    # Choose model from already-installed list
                    if self.preferred_model in self._available_models:
                        self._active_model = self.preferred_model
                    elif settings.OLLAMA_FALLBACK_MODEL in self._available_models:
                        self._active_model = settings.OLLAMA_FALLBACK_MODEL
                    elif self._available_models:
                        self._active_model = self._available_models[0]
                    return self._available_models
        except Exception:
            self._available_models = []
        return self._available_models

    def is_available(self) -> bool:
        if not self._available_models:
            self._refresh_models()
        return bool(self._available_models)

    def get_active_model(self) -> str:
        if not self._active_model:
            self._refresh_models()
        return self._active_model or self.preferred_model

    def get_installed_models(self) -> List[str]:
        return self._refresh_models()

    def generate(
        self,
        prompt: str,
        system_prompt: Optional[str] = None,
        json_mode: bool = False,
        temperature: float = 0.2,
        model: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Sends generation request to local Ollama.
        Guaranteed NEVER to pull/install models.
        """
        target_model = model or self.get_active_model()
        payload: Dict[str, Any] = {
            "model": target_model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": temperature,
                "num_ctx": settings.CONTEXT_WINDOW_TOKEN_LIMIT
            }
        }

        if system_prompt:
            payload["system"] = system_prompt

        if json_mode:
            payload["format"] = "json"

        try:
            with httpx.Client(timeout=60.0) as client:
                response = client.post(
                    f"{self.base_url}/api/generate",
                    json=payload
                )
                if response.status_code == 200:
                    data = response.json()
                    prompt_tokens = data.get("prompt_eval_count") or max(1, len(prompt) // 4)
                    completion_tokens = data.get("eval_count") or max(1, len(data.get("response", "")) // 4)
                    return {
                        "success": True,
                        "response": data.get("response", ""),
                        "model": target_model,
                        "token_usage": {
                            "prompt_tokens": prompt_tokens,
                            "completion_tokens": completion_tokens,
                            "total_tokens": prompt_tokens + completion_tokens
                        },
                        "error": None
                    }
                else:
                    return {
                        "success": False,
                        "response": "",
                        "model": target_model,
                        "error": f"Ollama HTTP {response.status_code}: {response.text}"
                    }
        except Exception as e:
            return {
                "success": False,
                "response": "",
                "model": target_model,
                "error": f"Failed to contact local Ollama: {str(e)}"
            }
