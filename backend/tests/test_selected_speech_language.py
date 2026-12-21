from pathlib import Path
from types import SimpleNamespace

import pytest
from services.ai import stt_service as stt


@pytest.mark.parametrize("language,transcript", [
    ("kn", "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ"), ("hi", "मेरा हॉल टिकट नहीं आया"),
    ("ta", "எனது ஹால் டிக்கெட் வரவில்லை"), ("te", "నా హాల్ టికెట్ రాలేదు"),
    ("en", "My hall ticket has not arrived."),
])
def test_selected_language_is_passed_to_model(monkeypatch, language, transcript):
    calls = []

    class Model:
        def transcribe(self, path, **options):
            calls.append(options)
            return iter([SimpleNamespace(text=transcript)]), SimpleNamespace(language=language)

    monkeypatch.setattr(stt.settings, "STT_PROVIDER", "faster_whisper")
    monkeypatch.setattr(stt, "_HAS_FASTER_WHISPER", True)
    monkeypatch.setattr(stt, "_faster_whisper_model", lambda _: Model())
    result = stt.transcribe_audio_file(Path("test.webm"), language)
    assert calls[0]["language"] == language
    assert calls[0]["task"] == "transcribe"
    assert result["success"] and result["transcript"] == transcript


def test_wrong_script_is_not_accepted():
    assert not stt.has_selected_script("मेरा हॉल टिकट", "kn")
    assert not stt.has_selected_script("nanna hall ticket", "kn")
    assert not stt.has_selected_script("ನನ್ನ टिकट", "kn")
    assert not stt.has_selected_script("ನನ್ನ ಹಾಲ್", "en")


def test_low_confidence_native_script_is_not_accepted():
    assert not stt._reliable_segments([SimpleNamespace(text="ನನ್ನ ಹಾಲ್", avg_logprob=-1.8,
                                                       no_speech_prob=0.8, compression_ratio=1.2)])
