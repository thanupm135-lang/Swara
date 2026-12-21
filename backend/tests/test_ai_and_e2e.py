"""Comprehensive AI routing & full end-to-end PostgreSQL integration tests."""
import sys
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from database import SessionLocal
from main import app
from models import Complaint, Department, Notification, PasswordResetToken, Ticket, User
from services.ai import analyze_and_route_complaint, detect_language, translate_to_english


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


@pytest.fixture()
def db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ---------------- AI LANGUAGE DETECTION & TRANSLATION ----------------
def test_language_detection_multilingual():
    assert detect_language("ನನ್ನ ಹಾಲ್ ಟಿಕೆಟ್ ಜನರೇಟ್ ಆಗಿಲ್ಲ")["name"] == "Kannada"
    assert detect_language("मेरा हॉल टिकट जनरेट नहीं हुआ")["name"] == "Hindi"
    assert detect_language("என் ஹால் டிக்கெட் உருவாகவில்லை")["name"] == "Tamil"
    assert detect_language("నా హాల్ టికెట్ జనరేట్ కాలేదు")["name"] == "Telugu"
    assert detect_language("College Wi-Fi is not working in lab 3")["name"] == "English"


def test_google_translation_multilingual(monkeypatch):
    translations = {
        "ಹಾಸ್ಟೆಲ್ ಕುಡಿಯುವ ನೀರು ಬರುತ್ತಿಲ್ಲ": "Drinking water is not available in the hostel.",
        "फीस रसीद जनरेट नहीं हुआ": "The fee receipt has not been generated.",
    }
    monkeypatch.setattr("services.ai.translator._try_google_translate", lambda text, language: translations[text])
    kn = translate_to_english("ಹಾಸ್ಟೆಲ್ ಕುಡಿಯುವ ನೀರು ಬರುತ್ತಿಲ್ಲ")
    assert "hostel" in kn["translated_text"].lower()
    assert "water" in kn["translated_text"].lower()
    assert kn["translation_applied"] is True

    hi = translate_to_english("फीस रसीद जनरेट नहीं हुआ")
    assert "receipt" in hi["translated_text"].lower()


# ---------------- INTELLIGENT CONTEXTUAL ROUTING ----------------
def test_critical_marks_distinction(db_session):
    cse = db_session.query(Department).filter(Department.department_code == "CSE").first()
    ece = db_session.query(Department).filter(Department.department_code == "ECE").first()
    assert cse and ece

    # Case A: Faculty has NOT uploaded internal marks -> Student's own academic dept
    r_cse = analyze_and_route_complaint(
        text="My faculty has not uploaded my internal marks.",
        db=db_session,
        student_department_id=cse.department_id,
    )
    assert r_cse["suggested_department_code"] == "CSE"

    r_ece = analyze_and_route_complaint(
        text="My faculty has not uploaded my internal marks.",
        db=db_session,
        student_department_id=ece.department_id,
    )
    assert r_ece["suggested_department_code"] == "ECE"

    # Case B: Uploaded marks NOT reflected in examination portal -> Examination Dept
    r_portal = analyze_and_route_complaint(
        text="My faculty uploaded my marks, but they are not reflected in the examination portal.",
        db=db_session,
        student_department_id=cse.department_id,
    )
    assert r_portal["suggested_department_code"] == "EXAM"


def test_campus_level_routing(db_session):
    cse = db_session.query(Department).filter(Department.department_code == "CSE").first()
    cases = [
        ("Hall ticket not generated for semester exam", "EXAM"),
        ("Examination timetable issue with subject clash", "EXAM"),
        ("Payment successful but receipt not generated", "ACC"),
        ("Academic fee issue in accounts portal", "ACC"),
        ("Library access problem with my ID card", "LIB"),
        ("College Wi-Fi issue in seminar block", "IT"),
        ("Projector problem in classroom 204", "IT"),
        ("Hostel water problem since morning", "HOSTEL"),
        ("ECE faculty complaint about lab timing", "ECE"),
    ]
    for text, expected_code in cases:
        res = analyze_and_route_complaint(text, db_session, student_department_id=cse.department_id)
        assert res["suggested_department_code"] == expected_code, f"Failed for: {text} -> {res}"


def test_sensitive_and_low_confidence_flags(db_session):
    cse = db_session.query(Department).filter(Department.department_code == "CSE").first()
    sens = analyze_and_route_complaint(
        "Urgent ragging and harassment incident near corridor",
        db_session,
        student_department_id=cse.department_id,
    )
    assert sens["is_sensitive"] is True
    assert sens["urgency"] == "CRITICAL"

    vague = analyze_and_route_complaint(
        "Please help ok",
        db_session,
        student_department_id=cse.department_id,
    )
    assert vague["routing_review_required"] is True


# ---------------- FULL END-TO-END API WORKFLOW ----------------
def test_end_to_end_svce_lifecycle(client, db_session):
    tag = uuid.uuid4().hex[:6].upper()
    student_email = f"student.{tag.lower()}@svce.edu.in"
    student_usn = f"1VE24TST{tag[:2]}"
    cse_staff_email = f"csestaff.{tag.lower()}@svce.edu.in"
    cse_staff_emp = f"EMPCS{tag[:3]}"
    ece_staff_email = f"ecestaff.{tag.lower()}@svce.edu.in"
    ece_staff_emp = f"EMPEC{tag[:3]}"
    pw = "TestPass@2026"

    created_user_ids = []
    created_complaint_ids = []

    try:
        # 1. Public Admin registration MUST be blocked
        bad_admin = client.post(
            "/api/auth/register",
            json={
                "role": "Admin",
                "full_name": "Evil Admin",
                "email": f"evil.{tag.lower()}@svce.edu.in",
                "college_id": f"EVIL{tag[:3]}",
                "department": "IT",
                "password": pw,
                "confirm_password": pw,
            },
        )
        assert bad_admin.status_code == 403

        # 2. Student Registration -> ACTIVE + JWT
        s_reg = client.post(
            "/api/auth/register",
            json={
                "role": "Student",
                "full_name": "Test Student",
                "email": student_email,
                "college_id": student_usn,
                "department": "CSE",
                "password": pw,
                "confirm_password": pw,
            },
        )
        assert s_reg.status_code == 201, s_reg.text
        s_data = s_reg.json()
        s_token = s_data["access_token"]
        created_user_ids.append(s_data["user"]["user_id"])
        s_headers = {"Authorization": f"Bearer {s_token}"}

        # 3. Staff Registration -> PENDING
        cse_reg = client.post(
            "/api/auth/register",
            json={
                "role": "Staff",
                "full_name": "CSE Staff Tester",
                "email": cse_staff_email,
                "college_id": cse_staff_emp,
                "department": "CSE",
                "password": pw,
                "confirm_password": pw,
            },
        )
        assert cse_reg.status_code == 201, cse_reg.text
        assert cse_reg.json()["approval_required"] is True
        cse_staff_id = cse_reg.json()["user"]["user_id"]
        created_user_ids.append(cse_staff_id)

        ece_reg = client.post(
            "/api/auth/register",
            json={
                "role": "Staff",
                "full_name": "ECE Staff Tester",
                "email": ece_staff_email,
                "college_id": ece_staff_emp,
                "department": "ECE",
                "password": pw,
                "confirm_password": pw,
            },
        )
        assert ece_reg.status_code == 201
        ece_staff_id = ece_reg.json()["user"]["user_id"]
        created_user_ids.append(ece_staff_id)

        # 4. Pending Staff CANNOT log in
        pending_login = client.post(
            "/api/auth/login",
            json={"role": "Staff", "identifier": cse_staff_emp, "password": pw},
        )
        assert pending_login.status_code == 403
        assert "Pending" in pending_login.json()["detail"]

        # 5. Admin Login & Approve Both Staff
        a_login = client.post(
            "/api/auth/login",
            json={"role": "Admin", "identifier": "ADMIN001", "password": "Admin@Svce2026"},
        )
        assert a_login.status_code == 200, a_login.text
        a_headers = {"Authorization": f"Bearer {a_login.json()['access_token']}"}

        assert client.post(f"/api/admin/staff-requests/{cse_staff_id}/approve", headers=a_headers).status_code == 200
        assert client.post(f"/api/admin/staff-requests/{ece_staff_id}/approve", headers=a_headers).status_code == 200

        # 6. Approved Staff Can Log In
        cs_login = client.post(
            "/api/auth/login",
            json={"role": "Staff", "identifier": cse_staff_emp, "password": pw},
        )
        assert cs_login.status_code == 200
        cs_headers = {"Authorization": f"Bearer {cs_login.json()['access_token']}"}

        ec_login = client.post(
            "/api/auth/login",
            json={"role": "Staff", "identifier": ece_staff_emp, "password": pw},
        )
        assert ec_login.status_code == 200
        ec_headers = {"Authorization": f"Bearer {ec_login.json()['access_token']}"}

        # 7. Student raises CSE internal marks complaint
        comp_res = client.post(
            "/api/student/complaints",
            headers=s_headers,
            json={
                "title": "Internal marks not uploaded",
                "original_text": "My faculty has not uploaded my internal marks yet.",
                "preferred_language": "English",
            },
        )
        assert comp_res.status_code == 201, comp_res.text
        comp = comp_res.json()["complaint"]
        comp_id = comp["complaint_id"]
        ticket_no = comp["ticket_number"]
        created_complaint_ids.append(comp_id)
        assert comp["assigned_department_name"] == "CSE"

        # 8. Strict Department Isolation: ECE staff CANNOT view CSE complaint!
        forbidden = client.get(f"/api/staff/complaints/{comp_id}", headers=ec_headers)
        assert forbidden.status_code == 403

        # 9. CSE staff CAN view, accept, and resolve
        allowed = client.get(f"/api/staff/complaints/{comp_id}", headers=cs_headers)
        assert allowed.status_code == 200

        acc = client.post(
            f"/api/staff/complaints/{comp_id}/accept",
            headers=cs_headers,
            json={"remarks": "Checking with subject faculty."},
        )
        assert acc.status_code == 200
        assert acc.json()["complaint"]["ticket_status"] == "IN_PROGRESS"

        res = client.post(
            f"/api/staff/complaints/{comp_id}/resolve",
            headers=cs_headers,
            json={
                "remarks": "Internal marks uploaded.",
                "resolution_details": "Subject faculty updated all IA marks on department ledger.",
            },
        )
        assert res.status_code == 200
        assert res.json()["complaint"]["ticket_status"] == "RESOLVED"

        # 10. Student tracks ticket & checks notifications
        track = client.get(f"/api/student/track/{ticket_no}", headers=s_headers)
        assert track.status_code == 200
        assert track.json()["complaint"]["ticket_status"] == "RESOLVED"
        assert len(track.json()["complaint"]["history"]) >= 4

        notifs = client.get("/api/notifications", headers=s_headers)
        assert notifs.status_code == 200
        assert notifs.json()["unread_count"] >= 2

        # 11. Admin dashboard drill-down chart structure
        adash = client.get("/api/admin/dashboard", headers=a_headers)
        assert adash.status_code == 200
        dchart = adash.json()["department_chart"]
        assert any(item["code"] == "OTHERS" for item in dchart["primary"])
        assert {item["code"] for item in dchart["academic_breakdown"]} == {"CSE", "ISE", "ECE", "ME", "CV"}

        # 12. Admin reassignment works
        exam_dept = db_session.query(Department).filter(Department.department_code == "EXAM").first()
        reass = client.post(
            f"/api/admin/complaints/{comp_id}/reassign",
            headers=a_headers,
            json={"department_id": exam_dept.department_id, "remarks": "Routing test check"},
        )
        assert reass.status_code == 200
        assert reass.json()["complaint"]["assigned_department_name"] == "Examination"

        # 13. Student cannot access Admin endpoint
        assert client.get("/api/admin/dashboard", headers=s_headers).status_code == 403

    finally:
        # Clean up test records so PostgreSQL stays tidy
        for cid in created_complaint_ids:
            obj = db_session.query(Complaint).filter(Complaint.complaint_id == cid).first()
            if obj:
                db_session.delete(obj)
        db_session.commit()
        for uid in created_user_ids:
            db_session.query(PasswordResetToken).filter(PasswordResetToken.user_id == uid).delete()
            db_session.query(Notification).filter(Notification.user_id == uid).delete()
            u = db_session.query(User).filter(User.user_id == uid).first()
            if u:
                db_session.delete(u)
        db_session.commit()
