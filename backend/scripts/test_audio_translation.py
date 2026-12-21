"""Exercise local speech, translation and routing with an audio file.

Run from backend with python -m scripts.test_audio_translation <audio> <kn|hi|ta|te>.
"""
import json
import sys
from pathlib import Path
from unittest.mock import MagicMock

from services.ai.routing_engine import analyze_and_route_complaint
from services.ai.stt_service import transcribe_audio_file


def main():
    audio, language = Path(sys.argv[1]), sys.argv[2]
    speech = transcribe_audio_file(audio, language)
    if not speech["success"] or not speech["transcript"]:
        raise RuntimeError(speech["message"])
    if "--database" in sys.argv[3:]:
        from database import SessionLocal
        with SessionLocal() as db:
            analysis = analyze_and_route_complaint(speech["transcript"], db, preferred_language=language)
    else:
        # Exercise classification without writing tickets or requiring PostgreSQL.
        db = MagicMock()
        db.query.return_value.all.return_value = []
        analysis = analyze_and_route_complaint(speech["transcript"], db, preferred_language=language)
    print(json.dumps({"speech": speech, "analysis": analysis}, ensure_ascii=True, default=str))
    if not analysis["translation_applied"] or not analysis["english_translation"]:
        raise RuntimeError("English translation unavailable")
    if any("\u0900" <= ch <= "\u0dff" for ch in analysis["english_translation"]):
        raise RuntimeError("Translation contains Indic script")


if __name__ == "__main__":
    main()
