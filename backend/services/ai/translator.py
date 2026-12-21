"""Free, open-source multilingual translator (Kannada, Hindi, Tamil, Telugu -> English).

Translation priority (ZERO paid APIs):
1. Local Argos Translate (offline open-source NMT), if installed with language packs.
2. Self-hosted LibreTranslate (free open-source server), if LIBRETRANSLATE_URL is configured.
3. Built-in local offline SVCE campus-domain phrase & glossary translator (always available).
"""
import re
from functools import lru_cache
from queue import Empty, Queue
from threading import BoundedSemaphore, Thread
import httpx

from config import settings
from services.ai.language_detector import detect_language, _normalize_preferred
from services.ai.indic_translation import translate_locally, translate_onnx

# Optional offline Argos Translate
try:
    import argostranslate.translate as _argos_translate
    _HAS_ARGOS = True
except Exception:
    _argos_translate = None
    _HAS_ARGOS = False


# Rich local campus-domain phrase/token glossaries (native script + romanized)
CAMPUS_GLOSSARY = {
    "kn": {
        "ಹಾಲ್ ಟಿಕೆಟ್ ಜನರೇಟ್ ಆಗ್ತಿಲ್ಲ": "hall ticket has not been generated",
        "ಹಾಲ್ ಟಿಕೆಟ್ ಜನರೇಟ್ ಆಗುತ್ತಿಲ್ಲ": "hall ticket has not been generated",
        "ಹಾಲ್ ಟಿಕೆಟ್ ಜನರೇಟ್ ಆಗ್ತಿಲ್ಲ": "hall ticket has not been generated",
        "ಹಾಲ್ ಟಿಕೆಟ್ ಜನರೇಟ್ ಆಗಿಲ್ಲ": "hall ticket has not been generated",
        "ನಾನು ಏನ್ ಮಾಡ್ಬೇಕು": "what should I do",
        "ನಾನು ಏನು ಮಾಡಬೇಕು": "what should I do",
        "ಎಕ್ಸಾಮ್": "exam",
        "ನನ್ನ": "my",
        "ಹಾಲ್ ಟಿಕೆಟ್ ಆಗಿಲ್ಲ": "hall ticket has not been generated",
        "ಏನ್ ಮಾಡೋದು": "what should I do",
        "ಏನು ಮಾಡಬೇಕು": "what should I do",
        # Phrases first (longest matched first)
        "ಹಾಲ್ ಟಿಕೆಟ್": "hall ticket",
        "ಇಂಟರ್ನಲ್ ಮಾರ್ಕ್ಸ್": "internal marks",
        "ಆಂತರಿಕ ಅಂಕಗಳು": "internal marks",
        "ಅಂಕಗಳು": "marks",
        "ಪರೀಕ್ಷಾ ಪೋರ್ಟಲ್": "examination portal",
        "ಪರೀಕ್ಷೆ ವೇಳಾಪಟ್ಟಿ": "exam timetable",
        "ಪರೀಕ್ಷೆ": "examination",
        "ವೇಳಾಪಟ್ಟಿ": "timetable",
        "ಹಣ ಪಾವತಿ": "fee payment",
        "ಶುಲ್ಕ ರಸೀದಿ": "fee receipt",
        "ಶುಲ್ಕ": "fees",
        "ರಸೀದಿ": "receipt",
        "ಪಾವತಿ": "payment",
        "ಹಾಸ್ಟೆಲ್": "hostel",
        "ಕುಡಿಯುವ ನೀರು": "drinking water",
        "ನೀರು ಬರುತ್ತಿಲ್ಲ": "water is not coming",
        "ನೀರು": "water",
        "ಊಟ": "food",
        "ವಿದ್ಯುತ್": "electricity",
        "ಗ್ರಂಥಾಲಯ": "library",
        "ಪುಸ್ತಕ": "book",
        "ಪ್ರಾಜೆಕ್ಟರ್": "projector",
        "ವೈಫೈ": "wifi",
        "ಇಂಟರ್ನೆಟ್": "internet",
        "ಕಂಪ್ಯೂಟರ್": "computer",
        "ಲ್ಯಾಬ್": "lab",
        "ಉಪನ್ಯಾಸಕರು": "faculty",
        "ಶಿಕ್ಷಕರು": "faculty",
        "ಅಧ್ಯಾಪಕರು": "faculty",
        "ವಿಭಾಗ": "department",
        "ಹಾಜರಾತಿ": "attendance",
        "ಅಪ್‌ಲೋಡ್ ಮಾಡಿಲ್ಲ": "has not uploaded",
        "ಅಪ್ಲೋಡ್ ಮಾಡಿಲ್ಲ": "has not uploaded",
        "ಅಪ್ಲೋಡ್": "uploaded",
        "ಕಾಣಿಸುತ್ತಿಲ್ಲ": "not reflected",
        "ಜನರೇಟ್ ಆಗಿಲ್ಲ": "not generated",
        "ಬರುತ್ತಿಲ್ಲ": "not coming",
        "ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ": "not working",
        "ಸಮಸ್ಯೆ": "problem",
        "ತುರ್ತು": "urgent",
        "ಬೇಗ": "urgently",
        "ನನ್ನ": "my",
        "ನಮ್ಮ": "our",
        "ಇಲ್ಲ": "not available",
        "ಆಗಿಲ್ಲ": "not done",
        "ಕಿರುಕುಳ": "harassment",
        "ರಾಗಿಂಗ್": "ragging",
        "ಮೆಸ್": "mess",
        "ಸ್ನಾನಗೃಹ": "bathroom",
        # Romanized Kanglish
        "neeru": "water",
        "barthilla": "not coming",
        "baruthilla": "not coming",
        "agilla": "not done",
        "haakilla": "not uploaded",
        "hakilla": "not uploaded",
        "parikshe": "examination",
        "shulka": "fee",
        "pustaka": "book",
        "nanna": "my",
        "namma": "our",
        "samasye": "problem",
        "bega": "urgently",
    },
    "hi": {
        "हॉल टिकट": "hall ticket",
        "इंटरनल मार्क्स": "internal marks",
        "आंतरिक अंक": "internal marks",
        "अंक": "marks",
        "परीक्षा पोर्टल": "examination portal",
        "परीक्षा समय सारणी": "exam timetable",
        "परीक्षा": "examination",
        "समय सारणी": "timetable",
        "फीस रसीद": "fee receipt",
        "फीस": "fees",
        "शुल्क": "fees",
        "रसीद": "receipt",
        "भुगतान": "payment",
        "छात्रावास": "hostel",
        "हॉस्टल": "hostel",
        "पीने का पानी": "drinking water",
        "पानी नहीं आ रहा": "water is not coming",
        "पानी": "water",
        "खाना": "food",
        "मेस": "mess",
        "बिजली": "electricity",
        "पुस्तकालय": "library",
        "लाइब्रेरी": "library",
        "किताब": "book",
        "प्रोजेक्टर": "projector",
        "वाईफाई": "wifi",
        "वाई-फाई": "wifi",
        "इंटरनेट": "internet",
        "कंप्यूटर": "computer",
        "लैब": "lab",
        "शिक्षक": "faculty",
        "फैकल्टी": "faculty",
        "प्रोफेसर": "professor",
        "विभाग": "department",
        "उपस्थिति": "attendance",
        "अपलोड नहीं किया": "has not uploaded",
        "अपलोड": "uploaded",
        "दिखाई नहीं दे रहे": "not reflected",
        "दिख नहीं रहा": "not reflected",
        "जनरेट नहीं हुआ": "not generated",
        "काम नहीं कर रहा": "not working",
        "नहीं आ रहा": "not coming",
        "समस्या": "problem",
        "तुरंत": "urgently",
        "आपातकालीन": "urgent",
        "उत्पीड़न": "harassment",
        "रैगिंग": "ragging",
        "मेरा": "my",
        "मेरी": "my",
        "हमारे": "our",
        "नहीं": "not",
        # Romanized Hinglish
        "paani": "water",
        "paisa": "fee",
        "pariksha": "examination",
        "shulk": "fees",
        "pustakalay": "library",
        "nahi": "not",
        "nahin": "not",
        "samasya": "problem",
        "mera": "my",
        "meri": "my",
        "abhi": "now",
        "turant": "urgently",
        "baje": "time",
        "khana": "food",
        "bijli": "electricity",
        "rassed": "receipt",
    },
    "ta": {
        "ஹால் டிக்கெட்": "hall ticket",
        "அக மதிப்பெண்கள்": "internal marks",
        "மதிப்பெண்கள்": "marks",
        "தேர்வு போர்டல்": "examination portal",
        "தேர்வு அட்டவணை": "exam timetable",
        "தேர்வு": "examination",
        "கட்டண ரசீது": "fee receipt",
        "கட்டணம்": "fees",
        "ரசீது": "receipt",
        "விடுதி": "hostel",
        "குடிநீர்": "drinking water",
        "தண்ணீர் வரவில்லை": "water is not coming",
        "தண்ணீர்": "water",
        "உணவு": "food",
        "மின்சாரம்": "electricity",
        "நூலகம்": "library",
        "புத்தகம்": "book",
        "புரொஜெக்டர்": "projector",
        "வைஃபை": "wifi",
        "இணையம்": "internet",
        "கணினி": "computer",
        "ஆய்வகம்": "lab",
        "ஆசிரியர்": "faculty",
        "பேராசிரியர்": "professor",
        "துறை": "department",
        "வருகைப்பதிவு": "attendance",
        "பதிவேற்றவில்லை": "has not uploaded",
        "பதிவேற்றப்பட்டது": "uploaded",
        "காட்டவில்லை": "not reflected",
        "வேலை செய்யவில்லை": "not working",
        "உருவாகவில்லை": "not generated",
        "பிரச்சினை": "problem",
        "பிரச்சனை": "problem",
        "அவசரம்": "urgent",
        "துன்புறுத்தல்": "harassment",
        "என்": "my",
        "எனது": "my",
        "இல்லை": "not available",
        # Romanized Tanglish
        "thanni": "water",
        "varala": "not coming",
        "kattanam": "fees",
        "thervu": "examination",
        "noolagam": "library",
        "prachanai": "problem",
        "ennoda": "my",
        "pannala": "not done",
        "podala": "not uploaded",
    },
    "te": {
        "హాల్ టికెట్": "hall ticket",
        "ఇంటర్నల్ మార్క్స్": "internal marks",
        "మార్కులు": "marks",
        "పరీక్ష పోర్టల్": "examination portal",
        "పరీక్ష టైమ్ టేబుల్": "exam timetable",
        "పరీక్ష": "examination",
        "ఫీజు రసీదు": "fee receipt",
        "ఫీజు": "fees",
        "రసీదు": "receipt",
        "చెల్లింపు": "payment",
        "హాస్టల్": "hostel",
        "తాగునీరు": "drinking water",
        "నీళ్ళు రావడం లేదు": "water is not coming",
        "నీరు": "water",
        "నీళ్ళు": "water",
        "భోజనం": "food",
        "విద్యుత్": "electricity",
        "గ్రంథాలయం": "library",
        "లైబ్రరీ": "library",
        "పుస్తకం": "book",
        "ప్రొజెక్టర్": "projector",
        "వైఫై": "wifi",
        "ఇంటర్నెట్": "internet",
        "కంప్యూటర్": "computer",
        "ల్యాబ్": "lab",
        "అధ్యాపకులు": "faculty",
        "ఫ్యాకల్టీ": "faculty",
        "విభాగం": "department",
        "హాజరు": "attendance",
        "అప్‌లోడ్ చేయలేదు": "has not uploaded",
        "అప్లోడ్ చేయలేదు": "has not uploaded",
        "కనిపించడం లేదు": "not reflected",
        "పని చేయడం లేదు": "not working",
        "జనరేట్ కాలేదు": "not generated",
        "రావడం లేదు": "not coming",
        "సమస్య": "problem",
        "అత్యవసరం": "urgent",
        "వేధింపు": "harassment",
        "నా": "my",
        "మా": "our",
        "లేదు": "not available",
        # Romanized Tenglish
        "neellu": "water",
        "raaledu": "not coming",
        "cheyaledu": "not done",
        "pettaledu": "not uploaded",
        "pariksha": "examination",
        "samasya": "problem",
        "naa": "my",
        "ledu": "not available",
    },
}


def _try_argos_translate(text: str, source_code: str, target_code: str = "en") -> str | None:
    if not _HAS_ARGOS or source_code == target_code:
        return None
    try:
        installed = _argos_translate.get_installed_languages()
        from_lang = next((l for l in installed if l.code == source_code), None)
        to_lang = next((l for l in installed if l.code == target_code), None)
        if from_lang and to_lang:
            translation = from_lang.get_translation(to_lang)
            if translation:
                return translation.translate(text)
    except Exception:
        pass
    return None


def _try_libretranslate(text: str, source_code: str, target_code: str = "en") -> str | None:
    url = settings.LIBRETRANSLATE_URL
    if not url or source_code == target_code:
        return None
    endpoint = url.rstrip("/") + "/translate"
    try:
        with httpx.Client(timeout=6.0) as client:
            resp = client.post(
                endpoint,
                json={"q": text, "source": source_code, "target": target_code, "format": "text"},
            )
            if resp.status_code == 200:
                data = resp.json()
                translated = data.get("translatedText")
                if translated:
                    return translated
    except Exception:
        pass
    return None


def _lexicon_translate(text: str, source_code: str) -> tuple[str, int]:
    """Offline campus-domain phrase substitution. Returns (translated_text, replacement_count)."""
    glossary = CAMPUS_GLOSSARY.get(source_code, {})
    if not glossary:
        return text, 0

    result = text
    replacements = 0
    # Match longest phrases first
    for src_phrase in sorted(glossary.keys(), key=len, reverse=True):
        en_phrase = glossary[src_phrase]
        # ASCII terms require word boundaries to avoid corrupting English words
        if src_phrase.isascii():
            pattern = re.compile(rf"\b{re.escape(src_phrase)}\b", re.IGNORECASE)
            result, count = pattern.subn(en_phrase, result)
            replacements += count
        else:
            if src_phrase in result:
                result = result.replace(src_phrase, f" {en_phrase} ")
                replacements += 1

    # Normalize spacing
    result = re.sub(r"\s+", " ", result).strip()
    result = re.sub(r"\s+what should I do[?!.]?$", ". What should I do?", result, flags=re.IGNORECASE)
    return result, replacements


def _contains_indic_script(text: str) -> bool:
    return bool(re.search(r"[\u0900-\u0dff]", text))


@lru_cache(maxsize=1)
def _english_words():
    try:
        import cmudict
        return set(cmudict.words())
    except ImportError:
        return set()


def _is_english_output(text: str) -> bool:
    if not text or _contains_indic_script(text):
        return False
    words = re.findall(r"[A-Za-z]+", text.lower())
    dictionary = _english_words()
    from services.ai.language_detector import TRANSLITERATED_HINTS
    romanized = set().union(*TRANSLITERATED_HINTS.values()) - dictionary
    return bool(words and dictionary and not any(word in romanized for word in words)
                and sum(word in dictionary for word in words) / len(words) >= 0.8)


def _preserve_campus_terms(source: str, translated: str, language: str) -> str:
    """Correct a known Tamil campus terminology ambiguity in model output."""
    if language == "ta" and "விடுதி" in source:
        translated = re.sub(r"\bhotel\b", lambda match: "Hostel" if match.group()[0].isupper() else "hostel", translated, flags=re.IGNORECASE)
    if language == "ta" and "குடிநீர்" in source and not re.search(r"\b(drinking|potable)\s+water\b", translated, re.IGNORECASE):
        translated = re.sub(r"\bwater\b", "drinking water", translated, count=1, flags=re.IGNORECASE)
    return translated


class GoogleRateLimited(Exception):
    pass


_google_slots = BoundedSemaphore(2)


def _try_google_translate(text: str, source_code: str) -> str | None:
    """Use deep-translator's Google Translate adapter. Requires internet access."""
    if not _google_slots.acquire(blocking=False):
        return None
    response = Queue(maxsize=1)

    def request():
        try:
            from deep_translator import GoogleTranslator
            response.put((GoogleTranslator(source=source_code, target="en").translate(text), None))
        except Exception as exc:
            response.put((None, exc))
        finally:
            _google_slots.release()

    # deep-translator does not set a requests timeout. Bound how long the API waits.
    Thread(target=request, daemon=True).start()
    try:
        translated, error = response.get(timeout=8)
        if error:
            raise error
        return translated
    except Empty:
        return None
    except Exception as exc:
        if type(exc).__name__ == "TooManyRequests":
            raise GoogleRateLimited from None
        # Do not log complaint contents or request URLs.
        return None


def translate_to_english(text: str, source_language: str | None = None) -> dict:
    """Translate the complete complaint using Google Translate via deep-translator."""
    cleaned = (text or "").strip()
    if not cleaned:
        return {
            "original_text": "",
            "translated_text": "",
            "source_language": "English",
            "source_code": "en",
            "method": "none",
            "translation_applied": False,
        }

    preferred = _normalize_preferred(source_language)
    if preferred == "en" and not _contains_indic_script(cleaned):
        return {"original_text": cleaned, "translated_text": cleaned, "source_language": "English",
                "source_code": "en", "method": "original_english", "translation_applied": False}
    detected = detect_language(cleaned, source_language)
    if preferred in {"kn", "hi", "ta", "te"}:
        # The student selected the source language. Short text can confuse detection.
        detected = {"code": preferred, "name": {"kn": "Kannada", "hi": "Hindi", "ta": "Tamil", "te": "Telugu"}[preferred]}
    src_code = detected["code"]
    src_name = detected["name"]

    if src_code == "en":
        if _normalize_preferred(source_language) in {"kn", "hi", "ta", "te"} or _contains_indic_script(cleaned):
            return {
                "original_text": cleaned, "translated_text": "",
                "source_language": source_language, "source_code": _normalize_preferred(source_language),
                "method": "translation_unavailable", "translation_applied": False,
            }
        return {
            "original_text": cleaned,
            "translated_text": cleaned,
            "source_language": "English",
            "source_code": "en",
            "method": "original_english",
            "translation_applied": False,
        }

    if src_code in {"kn", "hi", "ta", "te"} and not _contains_indic_script(cleaned):
        return {
            "original_text": cleaned, "translated_text": "",
            "source_language": src_name, "source_code": src_code,
            "method": "translation_unavailable", "translation_applied": False,
        }

    failure = "google_translation_unavailable"
    try:
        google_out = _try_google_translate(cleaned, src_code)
    except GoogleRateLimited:
        google_out = None
        failure = "google_rate_limited"
    if google_out and _is_english_output(google_out) and google_out.strip() != cleaned:
        return {
            "original_text": cleaned, "translated_text": google_out.strip(),
            "source_language": src_name, "source_code": src_code,
            "method": "google_deep_translator", "translation_applied": True,
        }
    # Use the installed offline model when Google is unavailable or rate limited.
    local_out = translate_onnx(cleaned, src_code) or translate_locally(cleaned, src_code)
    if local_out and _is_english_output(local_out):
        return {"original_text": cleaned, "translated_text": _preserve_campus_terms(cleaned, local_out, src_code),
                "source_language": src_name, "source_code": src_code,
                "method": "indictrans2_local_fallback", "translation_applied": True}
    # Never substitute the original text when both services fail.
    return {
        "original_text": cleaned,
        "translated_text": "",
        "source_language": src_name,
        "source_code": src_code,
        "method": failure,
        "translation_applied": False,
    }
