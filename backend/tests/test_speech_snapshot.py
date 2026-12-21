import pytest

from routers import ai
from services.ai.stt_service import has_selected_script


@pytest.mark.parametrize("language,text", [
    ("kn", "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಆಗಿಲ್ಲ"), ("hi", "मेरा हॉल टिकट नहीं बना"),
    ("ta", "எனது ஹால் டிக்கெட் உருவாகவில்லை"), ("te", "నా హాల్ టికెట్ రాలేదు"),
])
def test_snapshot_uses_selected_language_and_translates(monkeypatch, language, text):
    monkeypatch.setattr(ai, "transcribe_audio_file", lambda path, lang: {"success": True, "transcript": text})
    monkeypatch.setattr(ai, "translate_to_english", lambda value, lang: {
        "translation_applied": value == text and lang == language,
        "translated_text": "My hall ticket is missing.",
    })
    result = ai._process_snapshot(b"test audio", ".webm", language)
    assert result["transcript"] == text
    assert result["english"] == "My hall ticket is missing."
    assert has_selected_script(text, language)
    assert not has_selected_script("nanna hall ticket", language)


def test_wrong_script_is_rejected():
    assert not has_selected_script("मेरा हॉल टिकट", "kn")
