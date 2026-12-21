from pathlib import Path

import pytest

from services.ai.indic_translation import translate_onnx
from services.ai.translator import _preserve_campus_terms


MODEL = Path(__file__).resolve().parents[1] / "models" / "indictrans2-onnx-int8"


@pytest.mark.skipif(not (MODEL / "encoder_model.onnx").is_file(), reason="Local model not installed")
@pytest.mark.parametrize("language,source,keywords", [
    ("kn", "ಎಲ್ಲಾ ಪ್ರಕ್ರಿಯೆಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿದ್ದರೂ ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಇನ್ನೂ ಜನರೇಟ್ ಆಗಿಲ್ಲ.", ("hall ticket",)),
    ("kn", "ನಮ್ಮ ಹಾಸ್ಟೆಲ್‌ನಲ್ಲಿ ಮೂರು ದಿನಗಳಿಂದ ಕುಡಿಯುವ ನೀರು ಬರುತ್ತಿಲ್ಲ.", ("water", "hostel")),
    ("kn", "ಗ್ರಂಥಾಲಯದ ವೈಫೈ ಕಳೆದ ಎರಡು ದಿನಗಳಿಂದ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ.", ("wifi", "library")),
    ("hi", "हमारे हॉस्टल में तीन दिनों से पीने का पानी नहीं आ रहा है।", ("water", "hostel")),
    ("ta", "எங்கள் விடுதியில் மூன்று நாட்களாக குடிநீர் வரவில்லை.", ("drinking water", "hostel")),
    ("te", "మా హాస్టల్‌లో మూడు రోజులుగా తాగునీరు రావడం లేదు.", ("water", "hostel")),
    ("kn", "ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಇನ್ನೂ ಬಂದಿಲ್ಲ. ಪರೀಕ್ಷೆ ಸೋಮವಾರ ಇದೆ. ದಯವಿಟ್ಟು ಸಹಾಯ ಮಾಡಿ.", ("hall ticket", "monday", "help")),
    ("hi", "मेरा हॉल टिकट नहीं आया है। परीक्षा सोमवार को है। कृपया मदद करें।", ("hall ticket", "monday", "help")),
    ("ta", "எனது ஹால் டிக்கெட் இன்னும் வரவில்லை. தேர்வு திங்கட்கிழமை உள்ளது. தயவுசெய்து உதவுங்கள்.", ("hall ticket", "monday", "help")),
    ("te", "నా హాల్ టికెట్ ఇంకా రాలేదు. పరీక్ష సోమవారం ఉంది. దయచేసి సహాయం చేయండి.", ("hall ticket", "monday", "help")),
])
def test_local_translation_preserves_key_details(language, source, keywords):
    result = translate_onnx(source, language)
    assert result
    english = _preserve_campus_terms(source, result, language).lower().replace("wi-fi", "wifi")
    for keyword in keywords:
        assert keyword in english, result
    assert not any("\u0900" <= char <= "\u0dff" for char in english)
