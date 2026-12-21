from pydantic import BaseModel, Field


class LanguageDetectRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)


class TranslateRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    source_language: str | None = None
    target_language: str = "en"


class AIAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=5000)
    title: str | None = None
    preferred_language: str | None = None
