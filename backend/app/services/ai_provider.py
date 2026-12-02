import logging
from abc import ABC, abstractmethod
from typing import Any, AsyncIterator, List, Optional, Sequence
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import BaseMessage

from app.core.config import settings

logger = logging.getLogger(__name__)


class AIProviderError(Exception):
    """Base error for LLM provider operations."""


class AIConfigError(AIProviderError):
    """Raised when the configured AI provider key or credentials are missing."""


class AIRateLimitError(AIProviderError):
    """Raised when the upstream AI provider returns a 429 / quota limit."""


class AIUpstreamError(AIProviderError):
    """Raised on upstream LLM API transport or model errors."""


class BaseLLMProvider(ABC):
    """Configurable LLM provider interface allowing clean provider swapping."""

    @property
    @abstractmethod
    def provider_name(self) -> str:
        ...

    @property
    @abstractmethod
    def model_name(self) -> str:
        ...

    @abstractmethod
    def is_configured(self) -> bool:
        ...

    @abstractmethod
    def get_chat_model(
        self,
        tools: Optional[Sequence[Any]] = None,
        temperature: float = 0.3,
    ) -> BaseChatModel:
        ...

    async def generate_reply(
        self,
        messages: List[BaseMessage],
        temperature: float = 0.3,
    ) -> str:
        model = self.get_chat_model(temperature=temperature)
        try:
            response = await model.ainvoke(messages)
            return self._extract_text(response.content)
        except AIProviderError:
            raise
        except Exception as exc:
            raise self._classify_error(exc) from exc

    async def stream_reply(
        self,
        messages: List[BaseMessage],
        temperature: float = 0.3,
    ) -> AsyncIterator[str]:
        model = self.get_chat_model(temperature=temperature)
        try:
            async for chunk in model.astream(messages):
                text = self._extract_text(getattr(chunk, "content", ""))
                if text:
                    yield text
        except AIProviderError:
            raise
        except Exception as exc:
            raise self._classify_error(exc) from exc

    @staticmethod
    def _extract_text(content: Any) -> str:
        if isinstance(content, str):
            return content
        if isinstance(content, list):
            parts: List[str] = []
            for item in content:
                if isinstance(item, str):
                    parts.append(item)
                elif isinstance(item, dict) and item.get("text"):
                    parts.append(str(item["text"]))
            return "".join(parts)
        return str(content or "")

    @staticmethod
    def _classify_error(exc: Exception) -> AIProviderError:
        msg = str(exc)
        low = msg.lower()
        if "429" in low or "resource_exhausted" in low or "quota" in low or "rate limit" in low:
            return AIRateLimitError("AI service rate limit reached. Please try again in a few moments.")
        if "401" in low or "403" in low or "api_key" in low or "permission" in low:
            return AIConfigError("AI provider authentication failed. Check server API key configuration.")
        logger.warning("Upstream LLM error (%s): %s", type(exc).__name__, msg[:200])
        return AIUpstreamError("AI service encountered a temporary upstream error. Please try again.")


class GeminiLLMProvider(BaseLLMProvider):
    """Google Gemini provider via langchain-google-genai."""

    @property
    def provider_name(self) -> str:
        return "gemini"

    @property
    def model_name(self) -> str:
        return settings.GEMINI_MODEL

    def is_configured(self) -> bool:
        key = (settings.GEMINI_API_KEY or "").strip()
        if not key:
            return False
        low = key.lower()
        return not any(tok in low for tok in ("mock", "your_gemini", "placeholder"))

    def get_chat_model(
        self,
        tools: Optional[Sequence[Any]] = None,
        temperature: float = 0.3,
    ) -> BaseChatModel:
        if not self.is_configured():
            raise AIConfigError("GEMINI_API_KEY is not configured on the backend server.")
        from langchain_google_genai import ChatGoogleGenerativeAI

        llm = ChatGoogleGenerativeAI(
            model=self.model_name,
            google_api_key=settings.GEMINI_API_KEY,
            temperature=temperature,
            timeout=30,
            max_retries=1,
        )
        if tools:
            return llm.bind_tools(list(tools))
        return llm


def get_llm_provider(provider_override: Optional[str] = None) -> BaseLLMProvider:
    """Factory returning the configured LLM provider instance."""
    name = (provider_override or settings.AI_PROVIDER or "gemini").strip().lower()
    if name == "gemini":
        return GeminiLLMProvider()
    raise AIConfigError(f"Unsupported AI_PROVIDER '{name}'. Configured provider: gemini.")
