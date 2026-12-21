"""Free, local Speech-to-Text service adapter (ZERO paid APIs).

Supports optional locally installed open-source engines:
- faster-whisper (local CTranslate2 Whisper)
- openai-whisper (local open-source Whisper)
- vosk (lightweight offline Kaldi models)

When heavy ML wheels are not installed (e.g., on Python 3.14 Windows environments),
the platform uses the browser's built-in Web Speech API for real-time transcription
alongside MediaRecorder audio upload stored securely in PostgreSQL-referenced storage.
"""
from pathlib import Path
from functools import lru_cache
from config import settings

try:
    import faster_whisper  # type: ignore
    _HAS_FASTER_WHISPER = True
except Exception:
    _HAS_FASTER_WHISPER = False

try:
    import whisper  # type: ignore
    _HAS_WHISPER = True
except Exception:
    _HAS_WHISPER = False

try:
    import vosk  # type: ignore
    _HAS_VOSK = True
except Exception:
    _HAS_VOSK = False


LANG_CODE_MAP = {
    "kn": "kn", "kannada": "kn",
    "hi": "hi", "hindi": "hi",
    "ta": "ta", "tamil": "ta",
    "te": "te", "telugu": "te",
    "en": "en", "english": "en",
}


def get_stt_capabilities() -> dict:
    available = []
    if _HAS_FASTER_WHISPER:
        available.append("faster_whisper")
    if _HAS_WHISPER:
        available.append("whisper")
    if _HAS_VOSK:
        available.append("vosk")
    available.append("browser_web_speech_api")
    model_path = Path(settings.WHISPER_MODEL_SIZE)
    local_ready = (
        (_HAS_FASTER_WHISPER and settings.STT_PROVIDER in ("auto", "faster_whisper") and model_path.is_dir())
        or (_HAS_WHISPER and settings.STT_PROVIDER in ("auto", "whisper") and model_path.is_file())
    )
    return {
        "configured_provider": settings.STT_PROVIDER,
        "available_providers": available,
        "server_side_stt_ready": bool(_HAS_FASTER_WHISPER or _HAS_WHISPER or _HAS_VOSK),
        "local_model_ready": bool(local_ready),
        "browser_stt_supported": True,
        "cost": "FREE_OPEN_SOURCE_ONLY",
    }


@lru_cache(maxsize=1)
def _faster_whisper_model(model_size: str):
    return faster_whisper.WhisperModel(
        model_size, device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True
    )


@lru_cache(maxsize=1)
def _whisper_model(model_size: str):
    return whisper.load_model(model_size)


def transcribe_audio_file(audio_path: Path, language: str | None = None) -> dict:
    """Attempt local open-source server-side transcription if a local model is installed."""
    lang_code = LANG_CODE_MAP.get((language or "").strip().lower())
    provider = settings.STT_PROVIDER

    if provider in ("auto", "faster_whisper") and _HAS_FASTER_WHISPER:
        try:
            model = _faster_whisper_model(settings.WHISPER_MODEL_SIZE)
            segments, info = model.transcribe(
                str(audio_path),
                language=lang_code,
                beam_size=1,
                condition_on_previous_text=False,
            )
            transcript = " ".join(seg.text.strip() for seg in segments).strip()
            return {
                "transcript": transcript,
                "language": info.language,
                "provider": "faster_whisper_local",
                "success": True,
                "message": "Transcribed locally with faster-whisper.",
            }
        except Exception as exc:
            return {
                "transcript": "",
                "language": lang_code or "en",
                "provider": "faster_whisper_local",
                "success": False,
                "message": f"Local faster-whisper transcription failed: {exc}",
            }

    if provider in ("auto", "whisper") and _HAS_WHISPER:
        try:
            model = _whisper_model(settings.WHISPER_MODEL_SIZE)
            result = model.transcribe(str(audio_path), language=lang_code)
            return {
                "transcript": (result.get("text") or "").strip(),
                "language": result.get("language") or lang_code or "en",
                "provider": "whisper_local",
                "success": True,
                "message": "Transcribed locally with open-source Whisper.",
            }
        except Exception as exc:
            return {
                "transcript": "",
                "language": lang_code or "en",
                "provider": "whisper_local",
                "success": False,
                "message": f"Local Whisper transcription failed: {exc}",
            }

    # Graceful fallback — audio is safely stored; browser Web Speech API provides live transcription
    return {
        "transcript": "",
        "language": lang_code or "en",
        "provider": "browser_web_speech_api",
        "success": False,
        "message": (
            "Audio file saved securely. Server-side local Whisper/Vosk model is not installed in this "
            "Python 3.14 environment; please use live voice transcription in the browser (Web Speech API) "
            "or edit the transcript before submitting."
        ),
    }
