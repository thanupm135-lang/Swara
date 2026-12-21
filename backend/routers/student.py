from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from authentication import require_student
from database import get_db
from models import (
    Complaint,
    ComplaintAssignment,
    ComplaintHistory,
    ComplaintResponse,
    Ticket,
    TicketStatus,
    User,
)
from schemas.complaint import ComplaintCreateRequest
from services.complaint_service import load_complaint_full, submit_student_complaint
from services.serializers import serialize_complaint
from services.dashboard_metrics import complaint_metrics

router = APIRouter(prefix="/api/student", tags=["Student"])


@router.get("/dashboard")
def student_dashboard(
    current_user: User = Depends(require_student),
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
        .filter(Complaint.student_user_id == current_user.user_id)
        .order_by(Complaint.created_at.desc())
        .all()
    )

    total = len(complaints)
    resolved = sum(1 for c in complaints if c.ticket and c.ticket.ticket_status == TicketStatus.RESOLVED.value)
    in_progress = sum(1 for c in complaints if c.ticket and c.ticket.ticket_status == TicketStatus.IN_PROGRESS.value)
    pending = sum(
        1
        for c in complaints
        if c.ticket
        and c.ticket.ticket_status
        in (TicketStatus.SUBMITTED.value, TicketStatus.RECEIVED.value, TicketStatus.ASSIGNED.value, TicketStatus.ESCALATED.value)
    )

    return {
        **complaint_metrics(complaints),
        "stats": {
            "total": total,
            "pending": pending,
            "in_progress": in_progress,
            "resolved": resolved,
        },
        "recent_complaints": [serialize_complaint(c) for c in complaints[:6]],
    }


@router.post("/complaints", status_code=status.HTTP_201_CREATED)
def raise_complaint(
    data: ComplaintCreateRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    complaint = submit_student_complaint(
        db=db,
        student=current_user,
        title=data.title,
        original_text=data.original_text,
        preferred_language=data.preferred_language,
        complaint_audio=data.complaint_audio,
        formatted_complaint=data.formatted_complaint,
    )
    return {
        "message": (
            f"Complaint submitted successfully! Ticket Number: {complaint.ticket.ticket_number}"
        ),
        "complaint": serialize_complaint(complaint),
    }


@router.get("/complaints")
def list_my_complaints(
    status_filter: str | None = Query(default=None, alias="status"),
    search: str | None = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_student),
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
        .filter(Complaint.student_user_id == current_user.user_id)
    )

    if status_filter and status_filter.upper() != "ALL":
        query = query.filter(Ticket.ticket_status == status_filter.upper())

    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Complaint.title.ilike(like),
                Complaint.original_text.ilike(like),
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
def get_my_complaint_detail(
    complaint_id: int,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    complaint = load_complaint_full(db, complaint_id)
    if not complaint or complaint.student_user_id != current_user.user_id:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    return {"complaint": serialize_complaint(complaint)}


@router.get("/track/{ticket_number}")
def track_ticket(
    ticket_number: str,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    ticket = (
        db.query(Ticket)
        .filter(Ticket.ticket_number.ilike(ticket_number.strip()))
        .first()
    )
    if not ticket:
        raise HTTPException(status_code=404, detail="No ticket found with that ticket number.")

    complaint = load_complaint_full(db, ticket.complaint_id)
    if not complaint or complaint.student_user_id != current_user.user_id:
        raise HTTPException(status_code=403, detail="You can only track your own complaints.")

    return {"complaint": serialize_complaint(complaint)}
