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
from threading import Lock
import logging
import re
from config import settings

_speech_lock = Lock()
logger = logging.getLogger(__name__)


def _english_audio_translation(model, audio_path, language):
    """Translate the recording locally when text translation cannot be verified."""
    try:
        segments, _ = model.transcribe(
            str(audio_path), language=language, task="translate", beam_size=5,
            temperature=0.0, vad_filter=True, no_repeat_ngram_size=3,
            repetition_penalty=1.1,
        )
        text = " ".join(segment.text.strip() for segment in segments).strip()
        return text if re.search(r"[A-Za-z]", text) and not re.search(r"[\u0900-\u0dff]", text) else ""
    except Exception:
        logger.exception("Local audio translation failed")
        return ""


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

SCRIPT_RANGES = {"kn": (0x0C80, 0x0CFF), "hi": (0x0900, 0x097F),
                 "ta": (0x0B80, 0x0BFF), "te": (0x0C00, 0x0C7F)}


def has_selected_script(text, language):
    if language == "en":
        return bool(text.strip()) and not any(0x0900 <= ord(char) <= 0x0DFF for char in text)
    bounds = SCRIPT_RANGES.get(language)
    if not bounds:
        return bool(text.strip())
    points = [ord(char) for char in text]
    return (any(bounds[0] <= point <= bounds[1] for point in points)
            and not any(0x0900 <= point <= 0x0DFF and not bounds[0] <= point <= bounds[1] for point in points))


def _reliable_segments(segments):
    # Whisper's confidence signals are heuristics. Reject suspect output instead
    # of substituting a different language or manufacturing a transcript.
    return bool(segments) and all(
        getattr(segment, "avg_logprob", 0) >= -1.0
        and getattr(segment, "no_speech_prob", 0) < 0.6
        and getattr(segment, "compression_ratio", 0) <= 2.4
        for segment in segments if segment.text.strip()
    )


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


@lru_cache(maxsize=2)
def _faster_whisper_model(model_size: str):
    return faster_whisper.WhisperModel(
        model_size, device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True
    )


@lru_cache(maxsize=1)
def _whisper_model(model_size: str):
    return whisper.load_model(model_size)


def transcribe_audio_file(audio_path: Path, language: str | None = None, include_audio_translation: bool = False) -> dict:
    """Attempt local open-source server-side transcription if a local model is installed."""
    lang_code = LANG_CODE_MAP.get((language or "").strip().lower())
    if language and not lang_code:
        return {"transcript": "", "success": False, "message": "Unsupported selected language."}
    provider = settings.STT_PROVIDER

    if provider in ("auto", "faster_whisper") and _HAS_FASTER_WHISPER:
        try:
            # Loading and consuming the lazy segments both use the shared CPU model.
            with _speech_lock:
                model = _faster_whisper_model(settings.WHISPER_MODEL_SIZE)
                options = dict(
                    task="transcribe",
                    beam_size=5,
                    temperature=0.0,
                    condition_on_previous_text=True,
                    vad_filter=True,
                    no_repeat_ngram_size=3,
                    repetition_penalty=1.1,
                )
                segments, info = model.transcribe(str(audio_path), language=lang_code, **options)
                segments = list(segments)
                # Keep the selected language rather than silently replacing it
                # with a different-language interpretation of the recording.
                transcript = " ".join(seg.text.strip() for seg in segments).strip()
                if transcript and ((lang_code and info.language != lang_code) or not has_selected_script(transcript, lang_code) or not _reliable_segments(segments)):
                    larger = Path(__file__).resolve().parents[2] / "models" / "faster-whisper-medium"
                    if (larger / "model.bin").is_file() and str(larger) != settings.WHISPER_MODEL_SIZE:
                        fallback = _faster_whisper_model(str(larger))
                        retry, retry_info = fallback.transcribe(str(audio_path), language=lang_code, **options)
                        retry_segments = list(retry)
                        retry_text = " ".join(seg.text.strip() for seg in retry_segments).strip()
                        if has_selected_script(retry_text, lang_code) and _reliable_segments(retry_segments):
                            transcript, info = retry_text, retry_info
                            segments = retry_segments
                if transcript and (not has_selected_script(transcript, lang_code) or not _reliable_segments(segments)):
                    return {"transcript": "", "language": lang_code, "success": False,
                            "provider": "faster_whisper_local",
                            "message": "Speech was unclear in the selected language. Please review the recording or try again."}
                audio_english = (
                    (transcript if info.language == "en" else _english_audio_translation(model, audio_path, info.language))
                    if include_audio_translation and transcript and lang_code in ("kn", "hi", "ta", "te")
                    else ""
                )
            return {
                "transcript": transcript,
                "audio_english_translation": audio_english,
                "language": info.language,
                "provider": "faster_whisper_local",
                "success": bool(transcript),
                "message": "Transcribed locally with faster-whisper." if transcript else "No speech was recognized in the recording.",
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
            with _speech_lock:
                model = _whisper_model(settings.WHISPER_MODEL_SIZE)
                result = model.transcribe(str(audio_path), language=lang_code, task="transcribe", temperature=0.0)
                audio_english = ""
                if include_audio_translation and result.get("text") and lang_code in ("kn", "hi", "ta", "te"):
                    try:
                        audio_english = (model.transcribe(
                            str(audio_path), language=lang_code, task="translate", temperature=0.0
                        ).get("text") or "").strip()
                    except Exception:
                        logger.exception("Local audio translation failed")
            transcript = (result.get("text") or "").strip()
            if transcript and (not has_selected_script(transcript, lang_code) or any(
                seg.get("avg_logprob", 0) < -1.0 or seg.get("no_speech_prob", 0) >= 0.6
                or seg.get("compression_ratio", 0) > 2.4 for seg in result.get("segments", [])
            )):
                return {"transcript": "", "language": lang_code, "success": False,
                        "provider": "whisper_local", "message": "Speech was not recognized in the selected script."}
            return {
                "transcript": transcript,
                "audio_english_translation": audio_english,
                "language": result.get("language") or lang_code or "en",
                "provider": "whisper_local",
                "success": bool(transcript),
                "message": "Transcribed locally with open-source Whisper." if transcript else "No speech was recognized in the recording.",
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
