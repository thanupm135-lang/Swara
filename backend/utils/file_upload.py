from pathlib import Path
import uuid
from fastapi import HTTPException, UploadFile

from config import settings

ALLOWED_AUDIO_MIME_PREFIXES = (
    "audio/",
    "video/webm",
    "video/mp4",
    "application/octet-stream",
)


async def save_audio_file(upload: UploadFile) -> str:
    """Validate and securely save uploaded audio file. Returns relative filename."""
    original_name = Path(upload.filename or "recording.webm").name
    ext = Path(original_name).suffix.lower() or ".webm"

    if ext not in settings.ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported audio file type '{ext}'. Allowed: {', '.join(sorted(settings.ALLOWED_AUDIO_EXTENSIONS))}",
        )

    content_type = (upload.content_type or "").lower()
    if content_type and not any(content_type.startswith(p) for p in ALLOWED_AUDIO_MIME_PREFIXES):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid audio content type '{content_type}'.",
        )

    data = await upload.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    if len(data) > settings.MAX_AUDIO_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Audio file exceeds maximum allowed size of {settings.MAX_AUDIO_SIZE_MB} MB.",
        )

    settings.AUDIO_UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    target_path = (settings.AUDIO_UPLOAD_DIR / safe_filename).resolve()

    # Prevent path traversal
    if settings.AUDIO_UPLOAD_DIR.resolve() not in target_path.parents:
        raise HTTPException(status_code=400, detail="Invalid file path.")

    target_path.write_bytes(data)
    return safe_filename


def get_audio_file_path(filename: str) -> Path:
    """Safely resolve a stored audio filename to disk path."""
    clean_name = Path(filename).name
    if clean_name != filename or ".." in filename or "/" in filename or "\\" in filename:
        raise HTTPException(status_code=400, detail="Invalid audio filename.")

    target = (settings.AUDIO_UPLOAD_DIR / clean_name).resolve()
    if settings.AUDIO_UPLOAD_DIR.resolve() not in target.parents or not target.exists():
        raise HTTPException(status_code=404, detail="Audio file not found.")
    return target
