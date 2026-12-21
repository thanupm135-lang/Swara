from unittest.mock import patch

import pytest

from services.ai.translator import translate_to_english


@pytest.mark.parametrize("language,text", [
    ("kn", "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ"),
    ("hi", "मेरा हॉल टिकट नहीं आया"),
    ("ta", "எனது ஹால் டிக்கெட் வரவில்லை"),
    ("te", "నా హాల్ టికెట్ రాలేదు"),
])
def test_google_adapter_uses_selected_language(language, text):
    with patch("deep_translator.GoogleTranslator") as google:
        google.return_value.translate.return_value = "My hall ticket has not arrived."
        result = translate_to_english(text, language)
    google.assert_called_once_with(source=language, target="en")
    google.return_value.translate.assert_called_once_with(text)
    assert result["method"] == "google_deep_translator"
    assert result["translated_text"] == "My hall ticket has not arrived."
    assert result["original_text"] == text


def test_google_error_does_not_copy_source():
    with patch("deep_translator.GoogleTranslator", side_effect=ConnectionError), \
         patch("services.ai.translator.translate_onnx", return_value=None), \
         patch("services.ai.translator.translate_locally", return_value=None):
        result = translate_to_english("ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ", "kn")
    assert not result["translation_applied"]
    assert result["translated_text"] == ""


def test_google_rate_limit_is_reported():
    from deep_translator.exceptions import TooManyRequests
    with patch("deep_translator.GoogleTranslator", side_effect=TooManyRequests), \
         patch("services.ai.translator.translate_onnx", return_value=None), \
         patch("services.ai.translator.translate_locally", return_value=None):
        result = translate_to_english("ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ", "kn")
    assert result["method"] == "google_rate_limited"
    assert not result["translated_text"]


def test_rate_limit_uses_local_translation():
    from deep_translator.exceptions import TooManyRequests
    with patch("deep_translator.GoogleTranslator", side_effect=TooManyRequests), \
         patch("services.ai.translator.translate_onnx", return_value="My hall ticket has not arrived."):
        result = translate_to_english("ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಬಂದಿಲ್ಲ", "kn")
    assert result["method"] == "indictrans2_local_fallback"
    assert result["translation_applied"]
    assert result["translated_text"] == "My hall ticket has not arrived."
