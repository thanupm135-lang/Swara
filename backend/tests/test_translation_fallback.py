from unittest.mock import patch

from services.ai.translator import _is_english_output, translate_to_english


def test_unavailable_translation_does_not_copy_original():
    with patch("services.ai.translator._try_google_translate", return_value=None), \
         patch("services.ai.translator.translate_onnx", return_value=None), \
         patch("services.ai.translator.translate_locally", return_value=None):
        result = translate_to_english("ನನ್ನ ಅರ್ಥವಾಗದ ವಾಕ್ಯ", "kn")
    assert result["translated_text"] == ""
    assert result["translation_applied"] is False


def test_model_result_is_separate_from_original():
    original = "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಆಗಿಲ್ಲ"
    with patch("services.ai.translator._try_google_translate", return_value="My hall ticket is not ready."):
        result = translate_to_english(original, "kn")
    assert result["original_text"] == original
    assert result["translated_text"] == "My hall ticket is not ready."
    assert result["translation_applied"] is True


def test_selected_language_never_copies_unverified_latin_text():
    with patch("services.ai.translator._try_google_translate", return_value=None):
        result = translate_to_english("Nanna hall ticket", "kn")
    assert result["translated_text"] == ""
    assert result["translation_applied"] is False
    assert result["original_text"] == "Nanna hall ticket"


def test_transliterated_output_is_rejected():
    assert not _is_english_output("Atanta Ruvi Eliga Ninadrayoti Kaalidridravadi")
    assert _is_english_output("My hall ticket has not been generated.")
