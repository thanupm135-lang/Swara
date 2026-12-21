"""Business logic for complaint creation, ticket lifecycle, routing, and notifications."""
from sqlalchemy.orm import Session, joinedload

from models import (
    AssignmentStatus,
    Complaint,
    ComplaintAssignment,
    ComplaintHistory,
    ComplaintResponse,
    Department,
    NotificationType,
    Ticket,
    TicketStatus,
    User,
)
from services.ai import analyze_and_route_complaint
from services.notification_service import (
    create_notification,
    notify_admins,
    notify_department_staff,
)
from utils import generate_unique_ticket_number


def load_complaint_full(db: Session, complaint_id: int) -> Complaint | None:
    return (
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
        .filter(Complaint.complaint_id == complaint_id)
        .first()
    )


def submit_student_complaint(
    db: Session,
    student: User,
    title: str,
    original_text: str,
    preferred_language: str | None = None,
    complaint_audio: str | None = None,
    formatted_complaint: str | None = None,
) -> Complaint:
    # Run intelligent free AI pipeline — never trust any frontend department ID!
    ai_result = analyze_and_route_complaint(
        text=original_text,
        db=db,
        student_department_id=student.department_id,
        preferred_language=preferred_language,
        title=title,
    )

    suggested_dept_id = ai_result["suggested_department_id"]
    needs_review = bool(ai_result["routing_review_required"]) or ai_result["is_sensitive"]

    # If confidence is low or sensitive, hold for Admin review instead of blindly assigning
    assigned_dept_id = None if needs_review else suggested_dept_id
    dept_code = "REV" if needs_review else (ai_result["suggested_department_code"] or "GEN")

    complaint = Complaint(
        title=title.strip(),
        complaint_audio=complaint_audio,
        original_text=original_text.strip(),
        formatted_complaint=(formatted_complaint or "").strip() or ai_result["english_translation"].strip() or original_text.strip(),
        original_language=ai_result["original_language"],
        complaint_category=ai_result["category"],
        urgency=ai_result["urgency"],
        sentiment=ai_result["sentiment"],
        student_user_id=student.user_id,
        assigned_department_id=assigned_dept_id,
        suggested_department_id=suggested_dept_id,
        ai_confidence=ai_result["ai_confidence"],
        routing_review_required=needs_review,
        manually_reassigned=False,
        is_sensitive=ai_result["is_sensitive"],
        ai_reasoning=ai_result["ai_reasoning"],
        translation_method=ai_result["translation_method"],
    )
    db.add(complaint)
    db.flush()

    initial_status = TicketStatus.RECEIVED.value if needs_review else TicketStatus.ASSIGNED.value
    ticket_number = generate_unique_ticket_number(db, dept_code)
    ticket = Ticket(
        ticket_number=ticket_number,
        complaint_id=complaint.complaint_id,
        ticket_status=initial_status,
    )
    db.add(ticket)
    db.flush()

    # Record initial SUBMITTED history entry
    db.add(
        ComplaintHistory(
            ticket_id=ticket.ticket_id,
            previous_status=None,
            new_status=TicketStatus.SUBMITTED.value,
            updated_by=student.user_id,
            remarks=f"Complaint submitted in {ai_result['original_language']}.",
        )
    )

    if needs_review:
        review_reason = (
            "Sensitive complaint restricted for Admin review."
            if ai_result["is_sensitive"]
            else f"Low AI routing confidence ({round(ai_result['ai_confidence'] * 100, 1)}%) — awaiting Admin department review."
        )
        db.add(
            ComplaintHistory(
                ticket_id=ticket.ticket_id,
                previous_status=TicketStatus.SUBMITTED.value,
                new_status=TicketStatus.RECEIVED.value,
                updated_by=student.user_id,
                remarks=review_reason,
            )
        )
        notify_admins(
            db,
            f"Ticket {ticket_number} requires Admin routing review ({review_reason})",
            NotificationType.ROUTING_REVIEW_REQUIRED,
            ticket.ticket_id,
        )
        create_notification(
            db,
            student.user_id,
            f"Your complaint {ticket_number} has been submitted and is awaiting Admin routing verification.",
            NotificationType.COMPLAINT_SUBMITTED,
            ticket.ticket_id,
        )
    else:
        dept = db.query(Department).filter(Department.department_id == assigned_dept_id).first()
        dept_name = dept.department_name if dept else "Responsible Department"
        db.add(
            ComplaintAssignment(
                complaint_id=complaint.complaint_id,
                department_id=assigned_dept_id,
                assignment_status=AssignmentStatus.ASSIGNED.value,
            )
        )
        db.add(
            ComplaintHistory(
                ticket_id=ticket.ticket_id,
                previous_status=TicketStatus.SUBMITTED.value,
                new_status=TicketStatus.ASSIGNED.value,
                updated_by=student.user_id,
                remarks=f"Intelligently routed to {dept_name} ({round(ai_result['ai_confidence'] * 100, 1)}% confidence).",
            )
        )
        notify_department_staff(
            db,
            assigned_dept_id,
            f"New complaint {ticket_number} ({ai_result['urgency']} urgency) assigned to {dept_name}.",
            NotificationType.COMPLAINT_ASSIGNED,
            ticket.ticket_id,
        )
        create_notification(
            db,
            student.user_id,
            f"Your complaint {ticket_number} was submitted and assigned to {dept_name}.",
            NotificationType.COMPLAINT_ASSIGNED,
            ticket.ticket_id,
        )

    db.commit()
    return load_complaint_full(db, complaint.complaint_id)


def reassign_complaint_by_admin(
    db: Session,
    complaint: Complaint,
    admin: User,
    new_department_id: int,
    remarks: str,
    staff_id: int | None = None,
) -> Complaint:
    ticket = complaint.ticket
    prev_status = ticket.ticket_status if ticket else TicketStatus.SUBMITTED.value

    target_dept = db.query(Department).filter(Department.department_id == new_department_id).first()
    if not target_dept:
        raise ValueError("Target department not found.")

    # Mark previous active assignments as REASSIGNED
    for existing in complaint.assignments:
        if existing.assignment_status in (AssignmentStatus.ASSIGNED.value, AssignmentStatus.ACCEPTED.value):
            existing.assignment_status = AssignmentStatus.REASSIGNED.value

    complaint.assigned_department_id = new_department_id
    complaint.routing_review_required = False
    complaint.manually_reassigned = True

    db.add(
        ComplaintAssignment(
            complaint_id=complaint.complaint_id,
            department_id=new_department_id,
            staff_id=staff_id,
            assignment_status=AssignmentStatus.ASSIGNED.value,
        )
    )

    if ticket:
        ticket.ticket_status = TicketStatus.ASSIGNED.value
        db.add(
            ComplaintHistory(
                ticket_id=ticket.ticket_id,
                previous_status=prev_status,
                new_status=TicketStatus.ASSIGNED.value,
                updated_by=admin.user_id,
                remarks=f"Assigned/reassigned to {target_dept.department_name} by Admin. {remarks}",
            )
        )
        notify_department_staff(
            db,
            new_department_id,
            f"Ticket {ticket.ticket_number} has been assigned to {target_dept.department_name} by Admin.",
            NotificationType.COMPLAINT_ASSIGNED,
            ticket.ticket_id,
        )
        create_notification(
            db,
            complaint.student_user_id,
            f"Your complaint {ticket.ticket_number} has been routed to {target_dept.department_name}.",
            NotificationType.COMPLAINT_ASSIGNED,
            ticket.ticket_id,
        )

    db.commit()
    return load_complaint_full(db, complaint.complaint_id)
