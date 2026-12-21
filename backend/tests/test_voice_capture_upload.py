from fastapi import FastAPI
from fastapi.testclient import TestClient

from authentication import get_current_user
from config import settings
from routers import ai


def test_voice_upload_without_transcription(tmp_path, monkeypatch):
    """Exercise the existing upload endpoint without accounts or a speech model."""
    monkeypatch.setattr(settings, "AUDIO_UPLOAD_DIR", tmp_path)
    calls = []

    def stub_transcription(path, language, include_audio_translation=False):
        calls.append((path, language))
        return {"success": False, "transcript": "", "provider": "test-stub"}

    monkeypatch.setattr(ai, "transcribe_audio_file", stub_transcription)
    app = FastAPI()
    app.include_router(ai.router)
    app.dependency_overrides[get_current_user] = lambda: object()
    with TestClient(app) as client:
        response = client.post(
            "/api/ai/speech-to-text",
            files={"audio": ("voice.webm", b"synthetic audio bytes", "audio/webm;codecs=opus")},
            data={"language": "kn"},
        )
        assert response.status_code == 200
        filename = response.json()["audio_filename"]
        assert filename.endswith(".webm")
        assert (tmp_path / filename).read_bytes() == b"synthetic audio bytes"
        assert calls == [(tmp_path / filename, "kn")]

        for filename, content, mime in [
            ("voice.webm", b"", "audio/webm"),
            ("voice.txt", b"data", "text/plain"),
            ("voice.webm", b"data", "text/plain"),
        ]:
            response = client.post(
                "/api/ai/speech-to-text",
                files={"audio": (filename, content, mime)},
                data={"language": "kn"},
            )
            assert response.status_code == 400
        assert len(calls) == 1
