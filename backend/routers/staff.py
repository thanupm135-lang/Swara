"""Department Staff router — ONE common department-scoped template for ALL departments."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from authentication import require_staff
from database import get_db
from models import (
    AssignmentStatus,
    Complaint,
    ComplaintAssignment,
    ComplaintHistory,
    ComplaintResponse,
    NotificationType,
    Ticket,
    TicketStatus,
    User,
)
from schemas.complaint import StaffActionRequest, StaffStatusUpdateRequest
from services.complaint_service import load_complaint_full
from services.notification_service import create_notification, notify_admins
from services.serializers import serialize_complaint
from services.dashboard_metrics import complaint_metrics

router = APIRouter(prefix="/api/staff", tags=["Department Staff"])


def _base_staff_query(db: Session, staff: User):
    """Strictly enforces department-level isolation AND hides sensitive complaints unless explicitly assigned."""
    if not staff.department_id:
        raise HTTPException(
            status_code=403,
            detail="Your account is not linked to any department. Contact Administrator.",
        )

    return (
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
        .filter(
            Complaint.assigned_department_id == staff.department_id,
            Complaint.is_sensitive == False,  # noqa: E712
        )
    )


def _get_authorized_complaint(db: Session, staff: User, complaint_id: int) -> Complaint:
    complaint = load_complaint_full(db, complaint_id)
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found.")
    if complaint.assigned_department_id != staff.department_id:
        raise HTTPException(
            status_code=403,
            detail="Access denied. You can only access complaints assigned to your department.",
        )
    if complaint.is_sensitive:
        raise HTTPException(
            status_code=403,
            detail="Restricted: Sensitive complaints are only accessible to authorized Administrators.",
        )
    return complaint


@router.get("/dashboard")
def staff_dashboard(
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    complaints = (
        _base_staff_query(db, current_user)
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
        and c.ticket.ticket_status in (TicketStatus.ASSIGNED.value, TicketStatus.RECEIVED.value, TicketStatus.SUBMITTED.value, TicketStatus.ESCALATED.value)
    )

    return {
        **complaint_metrics(complaints),
        "department": current_user.department.department_name if current_user.department else "Unassigned",
        "stats": {
            "total": total,
            "pending": pending,
            "in_progress": in_progress,
            "resolved": resolved,
        },
        "recent_complaints": [serialize_complaint(c) for c in complaints[:6]],
    }


@router.get("/complaints")
def list_assigned_complaints(
    status_filter: str | None = Query(default=None, alias="status"),
    urgency: str | None = None,
    search: str | None = None,
    history_only: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    query = _base_staff_query(db, current_user)

    if history_only:
        query = query.filter(
            Ticket.ticket_status.in_([TicketStatus.RESOLVED.value, TicketStatus.REJECTED.value])
        )
    elif status_filter and status_filter.upper() != "ALL":
        query = query.filter(Ticket.ticket_status == status_filter.upper())

    if urgency and urgency.upper() != "ALL":
        query = query.filter(Complaint.urgency == urgency.upper())

    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Complaint.title.ilike(like),
                Complaint.original_text.ilike(like),
                Complaint.formatted_complaint.ilike(like),
                Ticket.ticket_number.ilike(like),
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
        "department": current_user.department.department_name if current_user.department else "Unassigned",
        "complaints": [serialize_complaint(c) for c in items],
    }


@router.get("/complaints/{complaint_id}")
def get_staff_complaint_detail(
    complaint_id: int,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    complaint = _get_authorized_complaint(db, current_user, complaint_id)
    return {"complaint": serialize_complaint(complaint)}


@router.post("/complaints/{complaint_id}/accept")
def accept_complaint(
    complaint_id: int,
    data: StaffActionRequest,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    complaint = _get_authorized_complaint(db, current_user, complaint_id)
    ticket = complaint.ticket
    prev = ticket.ticket_status

    latest = complaint.assignments[0] if complaint.assignments else None
    if latest and latest.department_id == current_user.department_id:
        latest.staff_id = current_user.user_id
        latest.assignment_status = AssignmentStatus.ACCEPTED.value
    else:
        db.add(
            ComplaintAssignment(
                complaint_id=complaint.complaint_id,
                department_id=current_user.department_id,
                staff_id=current_user.user_id,
                assignment_status=AssignmentStatus.ACCEPTED.value,
            )
        )

    ticket.ticket_status = TicketStatus.IN_PROGRESS.value
    db.add(
        ComplaintResponse(
            complaint_id=complaint.complaint_id,
            staff_id=current_user.user_id,
            response_remarks=data.remarks,
            resolution_details=data.resolution_details,
        )
    )
    db.add(
        ComplaintHistory(
            ticket_id=ticket.ticket_id,
            previous_status=prev,
            new_status=TicketStatus.IN_PROGRESS.value,
            updated_by=current_user.user_id,
            remarks=f"Accepted by {current_user.name}: {data.remarks}",
        )
    )
    create_notification(
        db,
        complaint.student_user_id,
        f"Your complaint {ticket.ticket_number} was accepted by {current_user.department.department_name} and is now In Progress.",
        NotificationType.COMPLAINT_ACCEPTED,
        ticket.ticket_id,
    )
    db.commit()
    return {
        "message": "Complaint accepted and marked In Progress.",
        "complaint": serialize_complaint(load_complaint_full(db, complaint_id)),
    }


@router.post("/complaints/{complaint_id}/reject")
def reject_complaint(
    complaint_id: int,
    data: StaffActionRequest,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    complaint = _get_authorized_complaint(db, current_user, complaint_id)
    ticket = complaint.ticket
    prev = ticket.ticket_status

    latest = complaint.assignments[0] if complaint.assignments else None
    if latest:
        latest.staff_id = current_user.user_id
        latest.assignment_status = AssignmentStatus.REJECTED.value

    ticket.ticket_status = TicketStatus.REJECTED.value
    complaint.routing_review_required = True  # Surface for Admin inspection

    db.add(
        ComplaintResponse(
            complaint_id=complaint.complaint_id,
            staff_id=current_user.user_id,
            response_remarks=f"Rejected: {data.remarks}",
            resolution_details=data.resolution_details,
        )
    )
    db.add(
        ComplaintHistory(
            ticket_id=ticket.ticket_id,
            previous_status=prev,
            new_status=TicketStatus.REJECTED.value,
            updated_by=current_user.user_id,
            remarks=f"Rejected by {current_user.name}: {data.remarks}",
        )
    )
    create_notification(
        db,
        complaint.student_user_id,
        f"Your complaint {ticket.ticket_number} was rejected by {current_user.department.department_name}. Reason: {data.remarks}",
        NotificationType.COMPLAINT_REJECTED,
        ticket.ticket_id,
    )
    notify_admins(
        db,
        f"Ticket {ticket.ticket_number} was rejected by {current_user.department.department_name} and may need reassignment.",
        NotificationType.ROUTING_REVIEW_REQUIRED,
        ticket.ticket_id,
    )
    db.commit()
    return {
        "message": "Complaint rejected with reason logged.",
        "complaint": serialize_complaint(load_complaint_full(db, complaint_id)),
    }


@router.patch("/complaints/{complaint_id}/status")
def update_complaint_status(
    complaint_id: int,
    data: StaffStatusUpdateRequest,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    allowed = {
        TicketStatus.IN_PROGRESS.value,
        TicketStatus.RESOLVED.value,
        TicketStatus.ESCALATED.value,
        TicketStatus.REJECTED.value,
    }
    new_status = data.status.strip().upper()
    if new_status not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{new_status}'. Allowed: {', '.join(sorted(allowed))}",
        )

    complaint = _get_authorized_complaint(db, current_user, complaint_id)
    ticket = complaint.ticket
    prev = ticket.ticket_status

    ticket.ticket_status = new_status
    if new_status == TicketStatus.RESOLVED.value and complaint.assignments:
        complaint.assignments[0].assignment_status = AssignmentStatus.COMPLETED.value
        complaint.assignments[0].staff_id = current_user.user_id

    db.add(
        ComplaintResponse(
            complaint_id=complaint.complaint_id,
            staff_id=current_user.user_id,
            response_remarks=data.remarks,
            resolution_details=data.resolution_details,
        )
    )
    db.add(
        ComplaintHistory(
            ticket_id=ticket.ticket_id,
            previous_status=prev,
            new_status=new_status,
            updated_by=current_user.user_id,
            remarks=data.remarks + (f" | Resolution: {data.resolution_details}" if data.resolution_details else ""),
        )
    )

    notif_type = (
        NotificationType.COMPLAINT_RESOLVED
        if new_status == TicketStatus.RESOLVED.value
        else NotificationType.COMPLAINT_ESCALATED
        if new_status == TicketStatus.ESCALATED.value
        else NotificationType.STATUS_UPDATED
    )
    create_notification(
        db,
        complaint.student_user_id,
        f"Update on {ticket.ticket_number}: Status changed to {new_status.replace('_', ' ')}. {data.remarks}",
        notif_type,
        ticket.ticket_id,
    )
    if new_status == TicketStatus.ESCALATED.value:
        notify_admins(
            db,
            f"Ticket {ticket.ticket_number} escalated by {current_user.department.department_name}: {data.remarks}",
            NotificationType.COMPLAINT_ESCALATED,
            ticket.ticket_id,
        )

    db.commit()
    return {
        "message": f"Status updated to {new_status.replace('_', ' ')}.",
        "complaint": serialize_complaint(load_complaint_full(db, complaint_id)),
    }


@router.post("/complaints/{complaint_id}/remarks")
def add_staff_remark(
    complaint_id: int,
    data: StaffActionRequest,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    complaint = _get_authorized_complaint(db, current_user, complaint_id)
    ticket = complaint.ticket

    db.add(
        ComplaintResponse(
            complaint_id=complaint.complaint_id,
            staff_id=current_user.user_id,
            response_remarks=data.remarks,
            resolution_details=data.resolution_details,
        )
    )
    db.add(
        ComplaintHistory(
            ticket_id=ticket.ticket_id,
            previous_status=ticket.ticket_status,
            new_status=ticket.ticket_status,
            updated_by=current_user.user_id,
            remarks=f"Remark added by {current_user.name}: {data.remarks}",
        )
    )
    create_notification(
        db,
        complaint.student_user_id,
        f"New remark on ticket {ticket.ticket_number}: {data.remarks}",
        NotificationType.STATUS_UPDATED,
        ticket.ticket_id,
    )
    db.commit()
    return {
        "message": "Remark saved.",
        "complaint": serialize_complaint(load_complaint_full(db, complaint_id)),
    }


@router.post("/complaints/{complaint_id}/resolve")
def resolve_complaint(
    complaint_id: int,
    data: StaffActionRequest,
    current_user: User = Depends(require_staff),
    db: Session = Depends(get_db),
):
    if not (data.resolution_details and data.resolution_details.strip()):
        data.resolution_details = data.remarks
    return update_complaint_status(
        complaint_id=complaint_id,
        data=StaffStatusUpdateRequest(
            status=TicketStatus.RESOLVED.value,
            remarks=data.remarks,
            resolution_details=data.resolution_details,
        ),
        current_user=current_user,
        db=db,
    )
