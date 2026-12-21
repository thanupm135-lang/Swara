"""Local sentiment, urgency, and sensitivity scoring (100% free & offline)."""
import re

CRITICAL_CUES = [
    r"\bragging\b", r"\bharass\w*\b", r"\bassault\b", r"\bthreat\w*\b",
    r"\bfire\b", r"\belectric shock\b", r"\bshort circuit\b", r"\bmedical emergency\b",
    r"\bemergency\b", r"\bunsafe\b", r"\bviolence\b", r"\baccident\b",
    r"\bexam tomorrow\b", r"\btomorrow'?s exam\b", r"\bno water for \d+ days?\b",
]

HIGH_CUES = [
    r"\burgent\b", r"\bimmediately\b", r"\basap\b", r"\bno water\b",
    r"\bwater (?:problem|issue|shortage|stopped|not coming)\b",
    r"\bno electricity\b", r"\bpower cut\b", r"\bhall ticket\b",
    r"\bexam(?:ination)?\b.*\b(?:today|tomorrow|soon|deadline|missing|not generated)\b",
    r"\bdeadline\b", r"\bpayment (?:deducted|debited|failed|successful)\b",
    r"\bdouble (?:payment|charged)\b", r"\bsevere\b", r"\bcritical\b",
    r"\bfood poisoning\b", r"\bdirty water\b", r"\bnot reflected\b",
]

LOW_CUES = [
    r"\bsuggestion\b", r"\brequest to add\b", r"\bwould be nice\b",
    r"\bminor\b", r"\bthank you\b", r"\bappreciate\b", r"\bgeneral feedback\b",
    r"\bimprove\b",
]

SENSITIVE_CUES = [
    r"\bragging\b", r"\bharass\w*\b", r"\bmisconduct\b", r"\bbully\w*\b",
    r"\bthreat\w*\b", r"\babuse\b", r"\bdiscriminat\w*\b", r"\bbias\w*\b",
    r"\bbribe\b", r"\bsexual\b", r"\bmental health\b", r"\bsafety\b",
    r"\bmisbehav\w*\b",
]

NEGATIVE_WORDS = {
    "not", "no", "issue", "problem", "broken", "failed", "missing", "delay",
    "delayed", "bad", "worst", "poor", "dirty", "wrong", "error", "unable",
    "pending", "stuck", "down", "stopped", "harassment", "unfair", "rude",
    "absent", "deducted", "leak", "leaking", "crash", "slow", "urgent",
    "unresponsive", "denied", "rejected", "frustrated", "trouble", "pain",
    "expired", "invalid", "unavailable", "shortage", "dirty", "damaged",
}

POSITIVE_WORDS = {
    "good", "great", "helpful", "thanks", "thank", "appreciate", "resolved",
    "improved", "nice", "excellent", "supportive", "happy", "suggestion",
    "clean", "fast", "smooth",
}


def analyze_sentiment_and_urgency(text: str) -> dict:
    """Return sentiment, urgency level, and sensitivity flag."""
    lower = (text or "").lower()
    tokens = re.findall(r"[a-z]+", lower)

    # Urgency
    urgency = "MEDIUM"
    if any(re.search(pat, lower) for pat in CRITICAL_CUES):
        urgency = "CRITICAL"
    elif any(re.search(pat, lower) for pat in HIGH_CUES):
        urgency = "HIGH"
    elif any(re.search(pat, lower) for pat in LOW_CUES):
        urgency = "LOW"

    # Sensitivity (restricts broad staff visibility)
    is_sensitive = any(re.search(pat, lower) for pat in SENSITIVE_CUES)

    # Sentiment
    neg_count = sum(1 for t in tokens if t in NEGATIVE_WORDS)
    pos_count = sum(1 for t in tokens if t in POSITIVE_WORDS)

    if is_sensitive or neg_count > pos_count:
        sentiment = "NEGATIVE"
    elif pos_count > neg_count and neg_count == 0:
        sentiment = "POSITIVE"
    else:
        sentiment = "NEUTRAL"

    return {
        "urgency": urgency,
        "sentiment": sentiment,
        "is_sensitive": is_sensitive,
    }
