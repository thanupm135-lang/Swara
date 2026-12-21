from collections import defaultdict
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from authentication import require_admin
from database import get_db
from models import (
    AccountStatus,
    Complaint,
    ComplaintAssignment,
    ComplaintHistory,
    ComplaintResponse,
    Department,
    NotificationType,
    Ticket,
    TicketStatus,
    User,
    UserRole,
)
from schemas.complaint import AdminReassignRequest, UserStatusUpdateRequest
from schemas.department import DepartmentCreate, DepartmentUpdate
from services.complaint_service import load_complaint_full, reassign_complaint_by_admin
from services.notification_service import create_notification
from services.dashboard_metrics import complaint_metrics
from services.serializers import (
    serialize_complaint,
    serialize_department,
    serialize_user,
)

router = APIRouter(prefix="/api/admin", tags=["Admin"])

PRIMARY_DEPT_CODES = ["EXAM", "ACC", "LIB", "IT", "HOSTEL"]
ACADEMIC_DEPT_CODES = ["CSE", "ISE", "ECE", "ME", "CV"]


@router.get("/dashboard")
def admin_dashboard(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    complaints = (
        db.query(Complaint)
        .options(
            joinedload(Complaint.student).joinedload(User.department),
            joinedload(Complaint.assigned_department),
            joinedload(Complaint.suggested_department),
            joinedload(Complaint.ticket).joinedload(Ticket.history).joinedload(ComplaintHistory.actor),
            joinedload(Complaint.assignments).joinedload(ComplaintAssignment.department),
            joinedload(Complaint.assignments).joinedload(ComplaintAssignment.staff),
            joinedload(Complaint.responses).joinedload(ComplaintResponse.staff),
        )
        .order_by(Complaint.created_at.desc())
        .all()
    )

    total = len(complaints)
    resolved = sum(1 for c in complaints if c.ticket and c.ticket.ticket_status == TicketStatus.RESOLVED.value)
    in_progress = sum(1 for c in complaints if c.ticket and c.ticket.ticket_status == TicketStatus.IN_PROGRESS.value)
    escalated = sum(1 for c in complaints if c.ticket and c.ticket.ticket_status == TicketStatus.ESCALATED.value)
    rejected = sum(1 for c in complaints if c.ticket and c.ticket.ticket_status == TicketStatus.REJECTED.value)
    pending = sum(
        1
        for c in complaints
        if c.ticket
        and c.ticket.ticket_status in (TicketStatus.SUBMITTED.value, TicketStatus.RECEIVED.value, TicketStatus.ASSIGNED.value)
    )

    # Department breakdown for drill-down bar chart
    dept_counts: dict[str, int] = defaultdict(int)
    for c in complaints:
        code = c.assigned_department.department_code.upper() if c.assigned_department else "REVIEW"
        dept_counts[code] += 1

    all_depts = db.query(Department).all()
    dept_name_by_code = {d.department_code.upper(): d.department_name for d in all_depts}

    primary_chart = [
        {"code": "EXAM", "name": dept_name_by_code.get("EXAM", "Examination"), "count": dept_counts.get("EXAM", 0)},
        {"code": "ACC", "name": dept_name_by_code.get("ACC", "Accounts"), "count": dept_counts.get("ACC", 0)},
        {"code": "LIB", "name": dept_name_by_code.get("LIB", "Library"), "count": dept_counts.get("LIB", 0)},
        {"code": "IT", "name": dept_name_by_code.get("IT", "IT"), "count": dept_counts.get("IT", 0)},
        {"code": "HOSTEL", "name": "Hostel", "count": dept_counts.get("HOSTEL", 0)},
    ]

    others_count = sum(
        count
        for code, count in dept_counts.items()
        if code not in PRIMARY_DEPT_CODES
    )
    primary_chart.append({"code": "OTHERS", "name": "Others", "count": others_count, "drilldown": True})

    academic_breakdown = [
        {"code": code, "name": dept_name_by_code.get(code, code), "count": dept_counts.get(code, 0)}
        for code in ACADEMIC_DEPT_CODES
    ]

    pending_staff_list = (
        db.query(User)
        .options(joinedload(User.department))
        .filter(
            User.role == UserRole.DEPARTMENT_STAFF.value,
            User.account_status == AccountStatus.PENDING.value,
        )
        .order_by(User.created_at.desc())
        .all()
    )

    awaiting_review = [c for c in complaints if c.routing_review_required]

    return {
        **complaint_metrics(complaints),
        "stats": {
            "total": total,
            "resolved": resolved,
            "pending": pending,
            "in_progress": in_progress,
            "escalated": escalated,
            "rejected": rejected,
            "awaiting_review": len(awaiting_review),
            "pending_staff_approvals": len(pending_staff_list),
        },
        "overview_chart": [
            {"name": "Resolved", "value": resolved, "color": "#087F8C"},
            {"name": "In Progress", "value": in_progress, "color": "#26A69A"},
            {"name": "Pending", "value": pending, "color": "#9DE2D5"},
            {"name": "Escalated", "value": escalated, "color": "#FF8A80"},
            {"name": "Rejected", "value": rejected, "color": "#94A3B8"},
        ],
        "department_chart": {
            "primary": primary_chart,
            "academic_breakdown": academic_breakdown,
        },
        "recent_complaints": [serialize_complaint(c) for c in complaints[:6]],
        "pending_staff": [serialize_user(u) for u in pending_staff_list[:5]],
        "review_queue": [serialize_complaint(c) for c in awaiting_review[:5]],
    }


@router.get("/complaints")
def list_all_complaints(
    department_id: int | None = None,
    status_filter: str | None = Query(default=None, alias="status"),
    urgency: str | None = None,
    review_required: bool | None = None,
    search: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Complaint)
        .join(Ticket, Ticket.complaint_id == Complaint.complaint_id)
        .options(
            joinedload(Complaint.student).joinedload(User.department),
            joinedload(Complaint.assigned_department),
            joinedload(Complaint.suggested_department),
            joinedload(Complaint.ticket).joinedload(Ticket.history).joinedload(ComplaintHistory.actor),
            joinedload(Complaint.assignments).joinedload(ComplaintAssignment.department),
            joinedload(Complaint.assignments).joinedload(ComplaintAssignment.staff),
            joinedload(Complaint.responses).joinedload(ComplaintResponse.staff),
        )
    )

    if department_id is not None:
        query = query.filter(Complaint.assigned_department_id == department_id)
    if status_filter and status_filter.upper() != "ALL":
        query = query.filter(Ticket.ticket_status == status_filter.upper())
    if urgency and urgency.upper() != "ALL":
        query = query.filter(Complaint.urgency == urgency.upper())
    if review_required is not None:
        query = query.filter(Complaint.routing_review_required == review_required)
    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Complaint.title.ilike(like),
                Complaint.original_text.ilike(like),
                Complaint.formatted_complaint.ilike(like),
                Ticket.ticket_number.ilike(like),
                Complaint.complaint_category.ilike(like),
            )
        )

    total = query.count()
    items = (
        query.order_by(Complaint.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "complaints": [serialize_complaint(c) for c in items],
    }


@router.get("/complaints/{complaint_id}")
def get_admin_complaint_detail(
    complaint_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    complaint = load_complaint_full(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    return {"complaint": serialize_complaint(complaint)}


@router.post("/complaints/{complaint_id}/reassign")
def reassign_complaint(
    complaint_id: int,
    data: AdminReassignRequest,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    complaint = load_complaint_full(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")

    try:
        updated = reassign_complaint_by_admin(
            db=db,
            complaint=complaint,
            admin=current_user,
            new_department_id=data.department_id,
            remarks=data.remarks,
            staff_id=data.staff_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    return {
        "message": "Complaint reassigned successfully.",
        "complaint": serialize_complaint(updated),
    }


# ---------------- STAFF APPROVALS ----------------
@router.get("/staff-requests")
def list_staff_requests(
    status_filter: str = Query(default="PENDING", alias="status"),
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = (
        db.query(User)
        .options(joinedload(User.department))
        .filter(User.role == UserRole.DEPARTMENT_STAFF.value)
    )
    if status_filter.upper() != "ALL":
        query = query.filter(User.account_status == status_filter.upper())
    items = query.order_by(User.created_at.desc()).all()
    return {"requests": [serialize_user(u) for u in items]}


@router.post("/staff-requests/{user_id}/approve")
def approve_staff(
    user_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .options(joinedload(User.department))
        .filter(User.user_id == user_id, User.role == UserRole.DEPARTMENT_STAFF.value)
        .first()
    )
    if not user:
        raise HTTPException(status_code=404, detail="Staff account not found.")
    user.account_status = AccountStatus.ACTIVE.value
    create_notification(
        db,
        user.user_id,
        f"Congratulations {user.name}! Your staff account for {user.department_name} has been approved by the Administrator.",
        NotificationType.STAFF_ACCOUNT_APPROVED,
    )
    db.commit()
    return {"message": f"{user.name} approved successfully.", "user": serialize_user(user)}


@router.post("/staff-requests/{user_id}/reject")
def reject_staff(
    user_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .options(joinedload(User.department))
        .filter(User.user_id == user_id, User.role == UserRole.DEPARTMENT_STAFF.value)
        .first()
    )
    if not user:
        raise HTTPException(status_code=404, detail="Staff account not found.")
    user.account_status = AccountStatus.REJECTED.value
    create_notification(
        db,
        user.user_id,
        "Your staff registration request was rejected by the Administrator.",
        NotificationType.STAFF_ACCOUNT_REJECTED,
    )
    db.commit()
    return {"message": f"{user.name} rejected.", "user": serialize_user(user)}


# ---------------- MANAGE USERS (STAFF & STUDENTS) ----------------
@router.get("/users")
def list_users(
    role: str | None = None,
    account_status: str | None = None,
    search: str | None = None,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    query = db.query(User).options(joinedload(User.department))
    if role and role.upper() != "ALL":
        query = query.filter(User.role == role.upper())
    if account_status and account_status.upper() != "ALL":
        query = query.filter(User.account_status == account_status.upper())
    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.name.ilike(like),
                User.gmail.ilike(like),
                User.usn.ilike(like),
                User.emp_id.ilike(like),
            )
        )
    users = query.order_by(User.created_at.desc()).all()
    return {"users": [serialize_user(u) for u in users]}


@router.patch("/users/{user_id}/status")
def update_user_status(
    user_id: int,
    data: UserStatusUpdateRequest,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if user_id == current_user.user_id:
        raise HTTPException(status_code=400, detail="Admin cannot block or deactivate their own account.")
    new_status = data.account_status.strip().upper()
    valid = {s.value for s in AccountStatus}
    if new_status not in valid:
        raise HTTPException(status_code=400, detail=f"Invalid account status '{new_status}'.")

    user = db.query(User).options(joinedload(User.department)).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    user.account_status = new_status
    db.commit()
    return {"message": f"Account status updated to {new_status}.", "user": serialize_user(user)}


# ---------------- MANAGE DEPARTMENTS ----------------
@router.get("/departments")
def admin_list_departments(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    depts = db.query(Department).options(joinedload(Department.hod)).order_by(Department.department_name).all()
    staff_counts = dict(
        db.query(User.department_id, func.count(User.user_id))
        .filter(User.role == UserRole.DEPARTMENT_STAFF.value)
        .group_by(User.department_id)
        .all()
    )
    complaint_counts = dict(
        db.query(Complaint.assigned_department_id, func.count(Complaint.complaint_id))
        .group_by(Complaint.assigned_department_id)
        .all()
    )
    return {
        "departments": [
            serialize_department(
                d,
                staff_count=staff_counts.get(d.department_id, 0),
                complaint_count=complaint_counts.get(d.department_id, 0),
            )
            for d in depts
        ]
    }


@router.post("/departments", status_code=status.HTTP_201_CREATED)
def create_department(
    data: DepartmentCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    code = data.department_code.strip().upper()
    name = data.department_name.strip()
    dup = (
        db.query(Department)
        .filter(or_(Department.department_code == code, Department.department_name.ilike(name)))
        .first()
    )
    if dup:
        raise HTTPException(status_code=409, detail="Department name or code already exists.")

    dept = Department(
        department_name=name,
        department_code=code,
        is_academic=data.is_academic,
        description=data.description,
        hod_id=data.hod_id,
    )
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return {"message": "Department created.", "department": serialize_department(dept)}


@router.put("/departments/{department_id}")
def update_department(
    department_id: int,
    data: DepartmentUpdate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    dept = db.query(Department).filter(Department.department_id == department_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found.")

    if data.department_name is not None:
        dept.department_name = data.department_name.strip()
    if data.department_code is not None:
        dept.department_code = data.department_code.strip().upper()
    if data.is_academic is not None:
        dept.is_academic = data.is_academic
    if data.description is not None:
        dept.description = data.description
    if data.hod_id is not None:
        if data.hod_id == 0:
            dept.hod_id = None
        else:
            hod_user = db.query(User).filter(User.user_id == data.hod_id).first()
            if not hod_user:
                raise HTTPException(status_code=404, detail="Selected HOD user not found.")
            dept.hod_id = hod_user.user_id

    db.commit()
    dept = db.query(Department).options(joinedload(Department.hod)).filter(Department.department_id == department_id).first()
    return {"message": "Department updated.", "department": serialize_department(dept)}


@router.get("/departments/{department_id}/staff")
def get_department_staff(
    department_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    staff = (
        db.query(User)
        .options(joinedload(User.department))
        .filter(User.department_id == department_id, User.role == UserRole.DEPARTMENT_STAFF.value)
        .order_by(User.name)
        .all()
    )
    return {"staff": [serialize_user(s) for s in staff]}


# ---------------- REPORTS ----------------
@router.get("/reports")
def get_reports(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    complaints = (
        db.query(Complaint)
        .options(joinedload(Complaint.assigned_department), joinedload(Complaint.ticket))
        .all()
    )

    by_dept: dict[str, dict] = defaultdict(lambda: {"department": "", "total": 0, "resolved": 0, "pending": 0, "in_progress": 0, "escalated": 0})
    by_category: dict[str, int] = defaultdict(int)
    by_language: dict[str, int] = defaultdict(int)
    by_month: dict[str, dict] = defaultdict(lambda: {"month": "", "total": 0, "resolved": 0})

    for c in complaints:
        dname = c.assigned_department.department_name if c.assigned_department else "Awaiting Review"
        st = c.ticket.ticket_status if c.ticket else "SUBMITTED"
        by_dept[dname]["department"] = dname
        by_dept[dname]["total"] += 1
        if st == TicketStatus.RESOLVED.value:
            by_dept[dname]["resolved"] += 1
        elif st == TicketStatus.IN_PROGRESS.value:
            by_dept[dname]["in_progress"] += 1
        elif st == TicketStatus.ESCALATED.value:
            by_dept[dname]["escalated"] += 1
        else:
            by_dept[dname]["pending"] += 1

        by_category[c.complaint_category] += 1
        by_language[c.original_language] += 1

        month_key = c.created_at.strftime("%Y-%m") if c.created_at else "Unknown"
        by_month[month_key]["month"] = month_key
        by_month[month_key]["total"] += 1
        if st == TicketStatus.RESOLVED.value:
            by_month[month_key]["resolved"] += 1

    dept_performance = []
    for row in by_dept.values():
        rate = round((row["resolved"] / row["total"]) * 100, 1) if row["total"] else 0.0
        dept_performance.append({**row, "resolution_rate": rate})

    return {
        "department_stats": sorted(dept_performance, key=lambda x: x["total"], reverse=True),
        "category_stats": [{"category": k, "count": v} for k, v in sorted(by_category.items(), key=lambda x: x[1], reverse=True)],
        "language_stats": [{"language": k, "count": v} for k, v in sorted(by_language.items(), key=lambda x: x[1], reverse=True)],
        "monthly_stats": sorted(by_month.values(), key=lambda x: x["month"]),
    }
