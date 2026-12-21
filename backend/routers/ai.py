from fastapi import APIRouter, Depends, File, Form, UploadFile, HTTPException
from pathlib import Path
from tempfile import TemporaryDirectory
from config import settings
from starlette.concurrency import run_in_threadpool
from sqlalchemy.orm import Session

from authentication import get_current_user
from database import get_db
from models import User
from schemas.ai import AIAnalyzeRequest, LanguageDetectRequest, TranslateRequest
from services.ai import (
    analyze_and_route_complaint,
    detect_language,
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
        "policy": "Web Speech and Google Translate for the student complaint form",
        "stt": {"engine": "browser_web_speech", "requires_browser_support": True},
        "language_detection": {
            "engine": "Indic Unicode Script + Transliteration Markers + langdetect",
            "cost": "FREE_LOCAL",
        },
        "translation": {
            "engines": ["google_deep_translator"],
            "cost": "ONLINE_UNOFFICIAL",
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
    include_audio_translation: bool = Form(default=False),
    transcribe: bool = Form(default=True),
    current_user: User = Depends(get_current_user),
):
    """Validate and save uploaded voice recording; transcribe via local open-source STT if available."""
    filename = await save_audio_file(audio)
    path = get_audio_file_path(filename)
    # Keep the event loop responsive while the local speech model runs.
    stt_result = await run_in_threadpool(
        transcribe_audio_file, path, language, include_audio_translation
    ) if transcribe else {"success": True, "transcript": "", "provider": "audio_storage"}
    return {
        "audio_filename": filename,
        "audio_url": f"/api/uploads/audio/{filename}",
        **stt_result,
    }


def _process_snapshot(data: bytes, extension: str, language: str, transcript_only: bool = False) -> dict:
    # Each snapshot contains the recording from its first chunk, including the container header.
    with TemporaryDirectory(prefix="swara-speech-") as directory:
        path = Path(directory) / ("snapshot" + extension)
        path.write_bytes(data)
        result = transcribe_audio_file(path, language)
        if not result.get("success") or not result.get("transcript"):
            return {"success": False, "transcript": "", "english": "", "message": result.get("message", "No speech recognized yet.")}
        transcript = result["transcript"].strip()
        if transcript_only:
            return {"success": True, "transcript": transcript}
        if language == "en":
            return {"success": True, "transcript": transcript, "english": transcript}
        translation = translate_to_english(transcript, language)
        return {"success": True, "transcript": transcript,
                "english": translation.get("translated_text", "") if translation.get("translation_applied") else ""}


@router.post("/ai/speech-snapshot")
async def speech_snapshot_endpoint(audio: UploadFile = File(...), language: str = Form(...),
                                   transcript_only: bool = Form(default=False),
                                   current_user: User = Depends(get_current_user)):
    if language not in {"kn", "hi", "ta", "te", "en"}:
        raise HTTPException(status_code=400, detail="Unsupported speech language.")
    extension = Path(audio.filename or "").suffix.lower()
    if extension not in settings.ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Unsupported audio format.")
    data = await audio.read(settings.MAX_AUDIO_SIZE_BYTES + 1)
    if not data or len(data) > settings.MAX_AUDIO_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="Audio snapshot is empty or too large.")
    return await run_in_threadpool(_process_snapshot, data, extension, language, transcript_only)
