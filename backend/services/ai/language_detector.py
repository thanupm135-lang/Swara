"""Free, local, offline language detection for Kannada, Hindi, Tamil, Telugu, and English."""
import re

try:
    from langdetect import detect_langs, DetectorFactory
    DetectorFactory.seed = 0
    _HAS_LANGDETECT = True
except Exception:
    _HAS_LANGDETECT = False

LANGUAGE_MAP = {
    "kn": "Kannada",
    "hi": "Hindi",
    "ta": "Tamil",
    "te": "Telugu",
    "en": "English",
}

# Unicode script ranges for Indic scripts
SCRIPT_RANGES = {
    "kn": (0x0C80, 0x0CFF),  # Kannada
    "hi": (0x0900, 0x097F),  # Devanagari (Hindi)
    "ta": (0x0B80, 0x0BFF),  # Tamil
    "te": (0x0C00, 0x0C7F),  # Telugu
}

# Romanized transliteration markers for campus complaints
TRANSLITERATED_HINTS = {
    "kn": {
        "nanna", "nanage", "namma", "illa", "agilla", "barthilla", "bandilla",
        "kodilla", "neeru", "maadi", "beku", "haakilla", "hakilla", "parikshe",
        "shulka", "pustaka", "aagide", "aagilla", "tumba", "kelsa", "teacher",
        "adhyaapakaru", "guru", "madilla", "hostelalli", "collegalli",
    },
    "hi": {
        "mera", "meri", "mere", "nahi", "nahin", "hua", "hui", "hai", "hain",
        "paani", "paisa", "shikayat", "pariksha", "shulk", "pustakalay", "kamra",
        "baje", "kal", "bahut", "samasya", "daya", "karke", "milega", "diya",
        "abhi", "tak", "kyunki", "raha", "rahi", "bhi",
    },
    "ta": {
        "en", "ennoda", "enaku", "illai", "illa", "varala", "pannala", "thanni",
        "kattanam", "thervu", "noolagam", "aagala", "romba", "prachanai", "kudukka",
        "irukku", "panni", "vandhu", "mudiyala", "podala", "theriyala",
    },
    "te": {
        "naa", "naaku", "maaku", "ledu", "raaledu", "cheyaledu", "neellu",
        "pariksha", "raka", "chaala", "samasya", "ivvaledu", "ayindi", "kaaledu",
        "unna", "unnadi", "pettaledu", "kattanu", "vastundi", "vachindi",
    },
}


def detect_language(text: str, preferred_language: str | None = None) -> dict:
    """Detect language code, display name, confidence, and detection method."""
    cleaned = (text or "").strip()
    if not cleaned:
        code = _normalize_preferred(preferred_language) or "en"
        return {
            "code": code,
            "name": LANGUAGE_MAP.get(code, "English"),
            "confidence": 0.0,
            "method": "empty_default",
        }

    # 1. Unicode script detection (instant, 100% offline, highly reliable for native scripts)
    script_counts = {code: 0 for code in SCRIPT_RANGES}
    latin_count = 0
    for ch in cleaned:
        cp = ord(ch)
        if ("a" <= ch.lower() <= "z"):
            latin_count += 1
            continue
        for code, (start, end) in SCRIPT_RANGES.items():
            if start <= cp <= end:
                script_counts[code] += 1
                break

    best_script = max(script_counts, key=script_counts.get)
    best_script_count = script_counts[best_script]
    total_alpha = best_script_count + latin_count

    if best_script_count >= 2 and (total_alpha == 0 or best_script_count / max(total_alpha, 1) >= 0.2):
        ratio = best_script_count / max(total_alpha, 1)
        conf = round(min(0.99, 0.72 + 0.27 * ratio), 2)
        return {
            "code": best_script,
            "name": LANGUAGE_MAP[best_script],
            "confidence": conf,
            "method": "unicode_script",
        }

    # 2. Check romanized transliteration markers (Kanglish / Hinglish / Tanglish / Tenglish)
    tokens = set(re.findall(r"[a-zA-Z]+", cleaned.lower()))
    marker_scores = {
        code: len(tokens & words)
        for code, words in TRANSLITERATED_HINTS.items()
    }
    best_marker = max(marker_scores, key=marker_scores.get)
    if marker_scores[best_marker] >= 2:
        conf = round(min(0.88, 0.58 + 0.08 * marker_scores[best_marker]), 2)
        return {
            "code": best_marker,
            "name": LANGUAGE_MAP[best_marker],
            "confidence": conf,
            "method": "transliteration_markers",
        }

    # 3. Open-source langdetect library for general text
    if _HAS_LANGDETECT and len(cleaned) >= 12:
        try:
            preds = detect_langs(cleaned)
            if preds:
                top = preds[0]
                if top.lang in LANGUAGE_MAP:
                    return {
                        "code": top.lang,
                        "name": LANGUAGE_MAP[top.lang],
                        "confidence": round(float(top.prob), 2),
                        "method": "langdetect",
                    }
        except Exception:
            pass

    # 4. Fallback to preferred language if specified as English/Indic, otherwise English
    pref = _normalize_preferred(preferred_language)
    if pref and pref != "en" and marker_scores.get(pref, 0) >= 1:
        return {
            "code": pref,
            "name": LANGUAGE_MAP[pref],
            "confidence": 0.65,
            "method": "preferred_with_hint",
        }

    return {
        "code": "en",
        "name": "English",
        "confidence": 0.85,
        "method": "latin_default",
    }


def _normalize_preferred(pref: str | None) -> str | None:
    if not pref:
        return None
    p = pref.strip().lower()
    mapping = {
        "kn": "kn", "kannada": "kn", "ಕನ್ನಡ": "kn",
        "hi": "hi", "hindi": "hi", "हिंदी": "hi", "हिन्दी": "hi",
        "ta": "ta", "tamil": "ta", "தமிழ்": "ta",
        "te": "te", "telugu": "te", "తెలుగు": "te",
        "en": "en", "english": "en",
    }
    return mapping.get(p)
