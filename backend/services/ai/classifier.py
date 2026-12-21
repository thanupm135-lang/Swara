"""Local scikit-learn TF-IDF + LogisticRegression complaint classifier.

Trained locally on a curated SVCE campus dataset covering all 10 departments
and critical contextual distinctions (zero paid APIs, millisecond inference).
"""
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

# Labels use department codes matching `departments.department_code`
# Special label `STUDENT_DEPT` indicates the student's own academic department
TRAINING_SAMPLES: list[tuple[str, str]] = [
    # Examination Department
    ("hall ticket not generated for semester exam", "EXAM"),
    ("my hall ticket has wrong photo and wrong subject code", "EXAM"),
    ("examination timetable conflict between two subjects", "EXAM"),
    ("exam timetable not published on portal", "EXAM"),
    ("faculty uploaded my internal marks but they are not reflected in the examination portal", "EXAM"),
    ("my internal marks were uploaded by teacher but not showing in exam portal", "EXAM"),
    ("marks uploaded by professor are missing on examination website", "EXAM"),
    ("marks updated in department but not reflected in university exam portal", "EXAM"),
    ("revaluation result delayed and marks card correction pending", "EXAM"),
    ("spelling mistake in my name on semester marks card", "EXAM"),
    ("supplementary exam registration link not working", "EXAM"),
    ("exam seat allotment missing for tomorrow examination", "EXAM"),
    ("result portal shows absent even though i attended the exam", "EXAM"),
    ("vtu semester grade card not issued by exam cell", "EXAM"),
    ("backlog exam fee approved but hall ticket blocked", "EXAM"),
    ("external practical exam schedule clash", "EXAM"),

    # Accounts / Fees / Finance
    ("academic fee payment issue in portal", "ACC"),
    ("payment successful money deducted but receipt not generated", "ACC"),
    ("tuition fee paid online receipt is missing", "ACC"),
    ("fee amount debited twice from bank account refund needed", "ACC"),
    ("scholarship disbursement status not updated in accounts", "ACC"),
    ("exam fee receipt not received from accounts section", "ACC"),
    ("fine amount wrongly charged on my college account", "ACC"),
    ("hostel fee payment confirmation pending", "ACC"),
    ("no dues certificate pending from accounts department", "ACC"),
    ("education loan bonafide fee structure letter delay", "ACC"),
    ("excess tuition fee refund not processed", "ACC"),
    ("college bus fee receipt not issued", "ACC"),
    ("payment gateway transaction successful but portal shows unpaid", "ACC"),

    # Library
    ("library access problem my id card does not scan", "LIB"),
    ("cannot borrow textbook from central library", "LIB"),
    ("digital library e-books portal credentials not working", "LIB"),
    ("wrong late return fine charged for library book", "LIB"),
    ("required reference books out of stock in library", "LIB"),
    ("reading room air conditioning and lights not working in library", "LIB"),
    ("library membership renewal issue", "LIB"),
    ("previous year question papers missing in library archive", "LIB"),
    ("library closing too early during exam preparation week", "LIB"),
    ("returned book still showing as pending in my library account", "LIB"),

    # IT Support (Wi-Fi, LAN, Projector, ERP, AV, Systems)
    ("college wifi not working in classroom block", "IT"),
    ("campus wifi speed is very slow and disconnecting", "IT"),
    ("projector not working in seminar hall room 302", "IT"),
    ("classroom smartboard and hdmi cable damaged", "IT"),
    ("computer lab internet lan connection is down", "IT"),
    ("unable to login to college erp student portal password reset failed", "IT"),
    ("audio microphone system faulty in auditorium", "IT"),
    ("college email account locked cannot access", "IT"),
    ("printer scanner not working in computer center", "IT"),
    ("cctv camera near corridor not working", "IT"),
    ("projector bulb dim cannot see slides during lecture", "IT"),
    ("software installation missing on lab desktop systems", "IT"),

    # Hostel Administration
    ("hostel water problem no drinking water since morning", "HOSTEL"),
    ("no water in boys hostel bathroom on third floor", "HOSTEL"),
    ("girls hostel mess food quality is very bad and unhygienic", "HOSTEL"),
    ("hostel electricity power cut in room overnight", "HOSTEL"),
    ("hostel room fan and tube light not working", "HOSTEL"),
    ("dirty washrooms and broken tap in hostel wing b", "HOSTEL"),
    ("hostel warden not responding to leave pass request", "HOSTEL"),
    ("hot water geyser broken in hostel bathroom", "HOSTEL"),
    ("mosquito problem and garbage not cleaned in hostel corridor", "HOSTEL"),
    ("room allotment issue in hostel", "HOSTEL"),
    ("mess drinking water purifier filter needs replacement", "HOSTEL"),
    ("hostel gate security timing complaint", "HOSTEL"),

    # Student's own academic department (generic faculty/internal marks/attendance/class issues)
    ("my faculty has not uploaded my internal marks", "STUDENT_DEPT"),
    ("professor did not enter my internal assessment marks yet", "STUDENT_DEPT"),
    ("teacher has not given my lab internal marks", "STUDENT_DEPT"),
    ("internal marks not uploaded by my faculty before deadline", "STUDENT_DEPT"),
    ("my class teacher is not taking attendance properly", "STUDENT_DEPT"),
    ("syllabus not completed on time by our subject faculty", "STUDENT_DEPT"),
    ("faculty rude behavior in classroom during lecture", "STUDENT_DEPT"),
    ("project guide not responding for final year review", "STUDENT_DEPT"),
    ("internal assignment evaluation seems unfair by lecturer", "STUDENT_DEPT"),
    ("attendance shortage wrongly calculated by faculty", "STUDENT_DEPT"),
    ("hod office not approving internship noc letter", "STUDENT_DEPT"),
    ("classroom timetable lectures cancelled frequently by staff", "STUDENT_DEPT"),

    # Explicit CSE
    ("cse faculty not completing data structures syllabus", "CSE"),
    ("computer science department lab practical issue", "CSE"),
    ("cse hod permission delayed for hackathon", "CSE"),
    ("cse internal marks not uploaded by professor", "CSE"),

    # Explicit ISE
    ("ise faculty has not uploaded internal marks", "ISE"),
    ("information science department lab equipment problem", "ISE"),
    ("ise professor absent frequently", "ISE"),
    ("ise project review schedule issue", "ISE"),

    # Explicit ECE
    ("ece faculty complaint regarding electronics lab", "ECE"),
    ("ece microcontroller kit not working in lab", "ECE"),
    ("electronics and communication internal marks delay", "ECE"),
    ("ece professor not uploading marks", "ECE"),

    # Explicit Mechanical
    ("mechanical faculty complaint about workshop timing", "ME"),
    ("mechanical lathe machine safety issue in workshop", "ME"),
    ("mechanical department internal marks not uploaded", "ME"),
    ("mech cad lab session cancelled repeatedly", "ME"),

    # Explicit Civil
    ("civil faculty not guiding surveying lab properly", "CV"),
    ("civil engineering lab testing machine broken", "CV"),
    ("civil department attendance issue", "CV"),
    ("civil professor internal marks delay", "CV"),
]

CATEGORY_LABELS = {
    "EXAM": "Examination & Results",
    "ACC": "Fees & Accounts",
    "LIB": "Library Services",
    "IT": "IT Infrastructure & AV",
    "HOSTEL": "Hostel & Mess",
    "CSE": "Academic – CSE",
    "ISE": "Academic – ISE",
    "ECE": "Academic – ECE",
    "ME": "Academic – Mechanical",
    "CV": "Academic – Civil",
    "STUDENT_DEPT": "Academic & Faculty",
}

_PIPELINE: Pipeline | None = None


def _get_pipeline() -> Pipeline:
    global _PIPELINE
    if _PIPELINE is None:
        texts = [t for t, _ in TRAINING_SAMPLES]
        labels = [l for _, l in TRAINING_SAMPLES]
        pipe = Pipeline(
            [
                (
                    "tfidf",
                    TfidfVectorizer(
                        ngram_range=(1, 2),
                        sublinear_tf=True,
                        min_df=1,
                        stop_words="english",
                    ),
                ),
                (
                    "clf",
                    LogisticRegression(
                        C=3.0,
                        max_iter=1000,
                        class_weight="balanced",
                    ),
                ),
            ]
        )
        pipe.fit(texts, labels)
        _PIPELINE = pipe
    return _PIPELINE


def classify_complaint(english_text: str) -> dict:
    """Predict department code and confidence from English complaint text."""
    pipe = _get_pipeline()
    cleaned = (english_text or "").strip()
    if len(cleaned) < 4:
        return {
            "predicted_code": "UNKNOWN",
            "category": "Uncategorized",
            "confidence": 0.0,
            "top_candidates": [],
        }

    probs = pipe.predict_proba([cleaned])[0]
    classes = list(pipe.classes_)
    ranked = sorted(zip(classes, probs), key=lambda x: x[1], reverse=True)
    top_label, top_prob = ranked[0]

    # Slightly boost calibrated readability when top probability beats runner-up decisively
    second_prob = ranked[1][1] if len(ranked) > 1 else 0.0
    margin = top_prob - second_prob

    return {
        "predicted_code": top_label,
        "category": CATEGORY_LABELS.get(top_label, "General Campus Issue"),
        "confidence": round(float(top_prob), 3),
        "margin": round(float(margin), 3),
        "top_candidates": [
            {"department_code": c, "confidence": round(float(p), 3)}
            for c, p in ranked[:3]
        ],
    }
