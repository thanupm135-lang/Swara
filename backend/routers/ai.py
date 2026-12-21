from fastapi import APIRouter, Depends, File, Form, UploadFile
from sqlalchemy.orm import Session

from authentication import get_current_user
from database import get_db
from models import User
from schemas.ai import AIAnalyzeRequest, LanguageDetectRequest, TranslateRequest
from services.ai import (
    analyze_and_route_complaint,
    detect_language,
    get_stt_capabilities,
    transcribe_audio_file,
    translate_to_english,
)
from utils import get_audio_file_path, save_audio_file

router = APIRouter(prefix="/api", tags=["AI & Languages"])

SUPPORTED_LANGUAGES = [
    {"code": "kn", "label": "ಕನ್ನಡ", "name": "Kannada", "speech_locale": "kn-IN"},
    {"code": "hi", "label": "हिंदी", "name": "Hindi", "speech_locale": "hi-IN"},
    {"code": "en", "label": "English", "name": "English", "speech_locale": "en-IN"},
    {"code": "te", "label": "తెలుగు", "name": "Telugu", "speech_locale": "te-IN"},
    {"code": "ta", "label": "தமிழ்", "name": "Tamil", "speech_locale": "ta-IN"},
]


@router.get("/languages")
def get_languages():
    return {"languages": SUPPORTED_LANGUAGES}


@router.get("/ai/capabilities")
def get_ai_capabilities():
    return {
        "policy": "100% Free Open-Source & Local Models Only (Zero Paid APIs)",
        "stt": get_stt_capabilities(),
        "language_detection": {
            "engine": "Indic Unicode Script + Transliteration Markers + langdetect",
            "cost": "FREE_LOCAL",
        },
        "translation": {
            "engines": ["argos_translate_local (if installed)", "libretranslate_selfhosted (if configured)", "local_multilingual_lexicon (built-in)"],
            "cost": "FREE_LOCAL",
        },
        "classification_routing": {
            "engine": "Contextual SVCE Rules + Local scikit-learn TF-IDF + LogisticRegression",
            "cost": "FREE_LOCAL",
        },
        "sentiment_urgency": {
            "engine": "Local Weighted Lexicon & Criticality Scorer",
            "cost": "FREE_LOCAL",
        },
    }


@router.post("/ai/detect-language")
def detect_language_endpoint(data: LanguageDetectRequest):
    return detect_language(data.text)


@router.post("/ai/translate")
def translate_endpoint(data: TranslateRequest):
    return translate_to_english(data.text, data.source_language)


@router.post("/ai/analyze")
def analyze_complaint_endpoint(
    data: AIAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Preview AI language detection, translation, category, urgency, sentiment & suggested department."""
    return analyze_and_route_complaint(
        text=data.text,
        db=db,
        student_department_id=current_user.department_id,
        preferred_language=data.preferred_language,
        title=data.title,
    )


@router.post("/ai/speech-to-text")
async def speech_to_text_endpoint(
    audio: UploadFile = File(...),
    language: str = Form(default="en"),
    current_user: User = Depends(get_current_user),
):
    """Validate and save uploaded voice recording; transcribe via local open-source STT if available."""
    filename = await save_audio_file(audio)
    path = get_audio_file_path(filename)
    stt_result = transcribe_audio_file(path, language)
    return {
        "audio_filename": filename,
        "audio_url": f"/api/uploads/audio/{filename}",
        **stt_result,
    }
