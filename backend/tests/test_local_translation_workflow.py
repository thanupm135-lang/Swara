from pathlib import Path
from unittest.mock import MagicMock

import pytest

from services.ai.routing_engine import analyze_and_route_complaint


MODEL = Path(__file__).resolve().parents[1] / "models" / "indictrans2-onnx-int8"


@pytest.mark.skipif(not (MODEL / "encoder_model.onnx").is_file(), reason="Local model not installed")
@pytest.mark.parametrize("language,transcript", [
    ("kn", "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಇನ್ನೂ ಬಂದಿಲ್ಲ."),
    ("hi", "मेरा हॉल टिकट अभी तक नहीं बना है।"),
    ("ta", "எனது ஹால் டிக்கெட் இன்னும் உருவாகவில்லை."),
    ("te", "నా హాల్ టికెట్ ఇంకా జనరేట్ కాలేదు."),
])
def test_recognized_transcript_translates_and_reaches_routing(language, transcript):
    db = MagicMock()
    db.query.return_value.all.return_value = []
    result = analyze_and_route_complaint(transcript, db, preferred_language=language)
    assert result["original_text"] == transcript
    assert result["translation_method"] == "indictrans2_local"
    assert result["translation_applied"] is True
    assert "hall ticket" in result["english_translation"].lower()
    assert not any("\u0900" <= ch <= "\u0dff" for ch in result["english_translation"])
    assert result["category"] and result["urgency"]
