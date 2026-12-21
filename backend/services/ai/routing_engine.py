"""Context-aware SVCE Intelligent Complaint Routing Engine.

Combines:
1. Language detection (Unicode script + transliteration + langdetect)
2. Free open-source translation (Argos / self-hosted LibreTranslate / offline SVCE lexicon)
3. Sentiment, urgency, and sensitivity scoring
4. Explicit contextual reasoning rules (critical marks distinction, explicit department detection)
5. Local scikit-learn TF-IDF + LogisticRegression classifier
6. Low-confidence safety gate -> flags complaint for Admin Review instead of guessing!
"""
import re
from sqlalchemy.orm import Session

from config import settings
from models import Department
from services.ai.classifier import CATEGORY_LABELS, classify_complaint
from services.ai.sentiment_urgency import analyze_sentiment_and_urgency
from services.ai.translator import translate_to_english

EXPLICIT_ACADEMIC_PATTERNS = {
    "CSE": re.compile(r"\b(cse|computer science)\b", re.IGNORECASE),
    "ISE": re.compile(r"\b(ise|information science)\b", re.IGNORECASE),
    "ECE": re.compile(r"\b(ece|electronics(?: and communication)?)\b", re.IGNORECASE),
    "ME": re.compile(r"\b(mech|mechanical)\b", re.IGNORECASE),
    "CV": re.compile(r"\b(civil)\b", re.IGNORECASE),
}

# Critical contextual rules evaluated BEFORE pure bag-of-words ML
EXAM_PORTAL_REFLECTION_RULE = re.compile(
    r"(upload\w*|enter\w*|submit\w*|updat\w*).{0,45}(not\s+reflect\w*|not\s+show\w*|not\s+appear\w*|missing|not\s+visible).{0,35}(portal|exam\w*\s+portal|website|result|grade)",
    re.IGNORECASE,
)
MARKS_NOT_UPLOADED_RULE = re.compile(
    r"(not\s+upload\w*|hasn'?t\s+upload\w*|haven'?t\s+upload\w*|did\s+not\s+upload|not\s+enter\w*|did\s+not\s+enter|failed\s+to\s+upload).{0,30}(internal\s+marks|marks|ia\s+marks|lab\s+marks|assessment)",
    re.IGNORECASE,
)
MARKS_NOT_UPLOADED_ALT = re.compile(
    r"(internal\s+marks|ia\s+marks|lab\s+marks).{0,30}(not\s+upload\w*|not\s+enter\w*|pending\s+from\s+(?:faculty|teacher|professor)|not\s+given)",
    re.IGNORECASE,
)


def _match_explicit_academic_dept(text: str) -> str | None:
    for code, pat in EXPLICIT_ACADEMIC_PATTERNS.items():
        if pat.search(text):
            return code
    return None


def _match_domain_rules(lower_text: str, student_dept_code: str | None) -> tuple[str, float, str, str] | None:
    """High-precision contextual rules returning (dept_code, confidence, category, reasoning)."""
    # 1. CRITICAL DISTINCTION A: Uploaded marks NOT reflected in examination portal -> EXAMINATION
    if EXAM_PORTAL_REFLECTION_RULE.search(lower_text) or (
        "marks" in lower_text
        and any(w in lower_text for w in ("exam portal", "examination portal", "result portal", "not reflected", "marks card"))
        and not (MARKS_NOT_UPLOADED_RULE.search(lower_text) and "portal" not in lower_text)
    ):
        return (
            "EXAM",
            0.94,
            CATEGORY_LABELS["EXAM"],
            "Context indicates marks were uploaded or finalized, but are not reflected in the Examination Portal → routed to Examination Department.",
        )

    # 2. CRITICAL DISTINCTION B: Faculty has NOT uploaded internal marks -> Student's own academic dept (or explicitly named dept)
    if MARKS_NOT_UPLOADED_RULE.search(lower_text) or MARKS_NOT_UPLOADED_ALT.search(lower_text):
        explicit = _match_explicit_academic_dept(lower_text)
        target_code = explicit or student_dept_code or "STUDENT_DEPT"
        cat = CATEGORY_LABELS.get(target_code, "Academic & Faculty")
        reason = (
            f"Context indicates faculty has not uploaded internal marks (department-level responsibility) → routed to {target_code} department."
        )
        return (target_code, 0.92, cat, reason)

    # 3. Hall ticket / Exam timetable / Revaluation / Marks card
    if any(k in lower_text for k in ("hall ticket", "exam timetable", "examination timetable", "revaluation", "marks card", "grade card", "supplementary exam", "exam seat")):
        return (
            "EXAM",
            0.95,
            CATEGORY_LABELS["EXAM"],
            "Examination-level document or scheduling issue → routed to Examination Department.",
        )

    # 4. Fees / Payment receipt / Scholarship / Refund
    if any(k in lower_text for k in ("fee receipt", "payment successful", "receipt not generated", "deducted", "debited", "academic fee", "tuition fee", "scholarship", "refund", "no dues", "fee issue")):
        return (
            "ACC",
            0.93,
            CATEGORY_LABELS["ACC"],
            "Financial, payment confirmation, or fee receipt issue → routed to Accounts Department.",
        )

    # 5. Library
    if any(k in lower_text for k in ("library", "borrow book", "digital library", "reading room", "library card", "library access", "returned book")):
        return (
            "LIB",
            0.93,
            CATEGORY_LABELS["LIB"],
            "Library access, book circulation, or reading room issue → routed to Library.",
        )

    # 6. Hostel Administration
    if any(k in lower_text for k in ("hostel", "mess food", "warden", "dormitory", "roommate", "geyser")):
        return (
            "HOSTEL",
            0.93,
            CATEGORY_LABELS["HOSTEL"],
            "Hostel residential, water, power, or mess issue → routed to Hostel Administration.",
        )

    # 7. IT Support (Wi-Fi, Projector, ERP, LAN)
    if any(k in lower_text for k in ("wi-fi", "wifi", "projector", "smartboard", "lan ", "internet", "erp portal", "college email", "hdmi", "microphone")):
        return (
            "IT",
            0.92,
            CATEGORY_LABELS["IT"],
            "Campus network, projector, portal, or AV infrastructure issue → routed to IT Department.",
        )

    # 8. Faculty / professor / HOD / syllabus / attendance / lab complaint with explicit or student dept
    if any(k in lower_text for k in ("faculty", "professor", "lecturer", "teacher", "hod", "syllabus", "attendance", "class timing", "project guide")):
        explicit = _match_explicit_academic_dept(lower_text)
        target_code = explicit or student_dept_code or "STUDENT_DEPT"
        cat = CATEGORY_LABELS.get(target_code, "Academic & Faculty")
        reason = (
            f"Academic/faculty complaint linked to {target_code} department → routed to responsible academic department."
        )
        return (target_code, 0.86, cat, reason)

    return None


def analyze_and_route_complaint(
    text: str,
    db: Session,
    student_department_id: int | None = None,
    preferred_language: str | None = None,
    title: str | None = None,
) -> dict:
    """Full AI pipeline: detect language -> translate -> sentiment/urgency -> contextual routing."""
    combined_input = f"{title}. {text}".strip() if title else (text or "").strip()

    # Step 1 & 2: Language detection + Translation
    trans_result = translate_to_english(text, preferred_language)
    english_text = trans_result["translated_text"]
    routing_text = english_text or trans_result["original_text"]
    analysis_text = f"{title}. {routing_text}".strip() if title else routing_text
    lower_text = analysis_text.lower()

    # Fetch departments lookup from PostgreSQL
    all_depts = db.query(Department).all()
    dept_by_code = {d.department_code.upper(): d for d in all_depts}
    dept_by_id = {d.department_id: d for d in all_depts}

    student_dept = dept_by_id.get(student_department_id) if student_department_id else None
    student_dept_code = student_dept.department_code.upper() if student_dept else None

    # Step 3: Sentiment, Urgency & Sensitivity
    tone = analyze_sentiment_and_urgency(analysis_text)

    # Step 4: Contextual rules + Step 5: ML classifier
    ml_result = classify_complaint(analysis_text)
    rule_match = _match_domain_rules(lower_text, student_dept_code)

    if rule_match:
        target_code, confidence, category, reasoning = rule_match
    else:
        target_code = ml_result["predicted_code"]
        confidence = ml_result["confidence"]
        category = ml_result["category"]
        if target_code == "STUDENT_DEPT":
            target_code = student_dept_code or "CSE"
            category = CATEGORY_LABELS.get(target_code, "Academic & Faculty")
        reasoning = (
            f"Classified locally by TF-IDF + Logistic Regression model ({round(confidence * 100, 1)}% confidence) "
            f"with top match '{target_code}'."
        )

    if target_code == "STUDENT_DEPT":
        target_code = student_dept_code or "UNKNOWN"

    # Resolve target Department record
    target_dept = dept_by_code.get(target_code.upper()) if target_code else None

    # If still unresolved (e.g. non-standard student department) try fallback to student_dept
    if not target_dept and target_code == student_dept_code and student_dept:
        target_dept = student_dept

    # Check if text is too vague / low confidence / unknown
    threshold = settings.ROUTING_CONFIDENCE_THRESHOLD
    is_vague = len(re.findall(r"[a-zA-Z]{2,}", english_text)) < 2
    routing_review_required = (
        target_dept is None
        or confidence < threshold
        or is_vague
    )

    if routing_review_required:
        if confidence < threshold:
            reasoning += (
                f" Confidence ({round(confidence * 100, 1)}%) is below threshold "
                f"({round(threshold * 100)}%) — flagged for Admin routing review."
            )
        elif is_vague:
            reasoning = "Complaint description is too short or ambiguous — flagged for Admin routing review."

    return {
        "original_text": trans_result["original_text"],
        "english_translation": english_text,
        "original_language": trans_result["source_language"],
        "language_code": trans_result["source_code"],
        "translation_method": trans_result["method"],
        "translation_applied": trans_result["translation_applied"],
        "category": category,
        "urgency": tone["urgency"],
        "sentiment": tone["sentiment"],
        "is_sensitive": tone["is_sensitive"],
        "suggested_department_id": target_dept.department_id if target_dept else None,
        "suggested_department_name": target_dept.department_name if target_dept else "Admin Review Required",
        "suggested_department_code": target_dept.department_code if target_dept else None,
        "ai_confidence": round(float(confidence), 3),
        "routing_review_required": routing_review_required,
        "ai_reasoning": reasoning,
        "top_candidates": ml_result["top_candidates"],
    }
