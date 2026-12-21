"""Centralized response serializers so ORM objects return consistent, safe JSON."""
from models import Complaint, Department, Notification, Ticket, User


def serialize_user(user: User) -> dict:
    return {
        "user_id": user.user_id,
        "role": user.role,
        "full_name": user.name,
        "email": user.gmail,
        "college_id": user.usn or user.emp_id or user.gmail,
        "usn": user.usn,
        "emp_id": user.emp_id,
        "department_id": user.department_id,
        "department": user.department.department_name if user.department else "Unassigned",
        "department_code": user.department.department_code if user.department else None,
        "account_status": user.account_status,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def serialize_department(
    dept: Department,
    staff_count: int = 0,
    complaint_count: int = 0,
) -> dict:
    return {
        "department_id": dept.department_id,
        "department_name": dept.department_name,
        "department_code": dept.department_code,
        "is_academic": dept.is_academic,
        "description": dept.description,
        "hod_id": dept.hod_id,
        "hod_name": dept.hod.name if dept.hod else None,
        "staff_count": staff_count,
        "complaint_count": complaint_count,
    }


def serialize_notification(notif: Notification) -> dict:
    return {
        "notification_id": notif.notification_id,
        "user_id": notif.user_id,
        "ticket_id": notif.ticket_id,
        "ticket_number": notif.ticket.ticket_number if notif.ticket else None,
        "notification_message": notif.notification_message,
        "notification_type": notif.notification_type,
        "is_read": notif.is_read,
        "created_at": notif.created_at.isoformat() if notif.created_at else None,
    }


def serialize_complaint(complaint: Complaint, include_student_details: bool = True) -> dict:
    ticket: Ticket | None = complaint.ticket
    latest_assignment = complaint.assignments[0] if complaint.assignments else None

    history_list = []
    if ticket and ticket.history:
        for h in ticket.history:
            history_list.append(
                {
                    "history_id": h.history_id,
                    "previous_status": h.previous_status,
                    "new_status": h.new_status,
                    "updated_by": h.updated_by,
                    "updated_by_name": h.actor.name if h.actor else "System",
                    "updated_by_role": h.actor.role if h.actor else "SYSTEM",
                    "remarks": h.remarks,
                    "updated_at": h.updated_at.isoformat() if h.updated_at else None,
                }
            )

    responses_list = []
    for r in complaint.responses or []:
        responses_list.append(
            {
                "response_id": r.response_id,
                "staff_id": r.staff_id,
                "staff_name": r.staff.name if r.staff else "Department Staff",
                "response_remarks": r.response_remarks,
                "resolution_details": r.resolution_details,
                "response_date": r.response_date.isoformat() if r.response_date else None,
            }
        )

    assignments_list = []
    for a in complaint.assignments or []:
        assignments_list.append(
            {
                "assignment_id": a.assignment_id,
                "department_id": a.department_id,
                "department_name": a.department.department_name if a.department else "Unassigned",
                "staff_id": a.staff_id,
                "staff_name": a.staff.name if a.staff else None,
                "assigned_date": a.assigned_date.isoformat() if a.assigned_date else None,
                "assignment_status": a.assignment_status,
            }
        )

    payload = {
        "complaint_id": complaint.complaint_id,
        "ticket_id": ticket.ticket_id if ticket else None,
        "ticket_number": ticket.ticket_number if ticket else None,
        "ticket_status": ticket.ticket_status if ticket else "SUBMITTED",
        "title": complaint.title,
        "complaint_audio": complaint.complaint_audio,
        "audio_url": f"/api/uploads/audio/{complaint.complaint_audio}" if complaint.complaint_audio else None,
        "original_text": complaint.original_text,
        "formatted_complaint": complaint.formatted_complaint,
        "original_language": complaint.original_language,
        "complaint_category": complaint.complaint_category,
        "urgency": complaint.urgency,
        "sentiment": complaint.sentiment,
        "is_sensitive": complaint.is_sensitive,
        "ai_confidence": complaint.ai_confidence,
        "routing_review_required": complaint.routing_review_required,
        "manually_reassigned": complaint.manually_reassigned,
        "ai_reasoning": complaint.ai_reasoning,
        "translation_method": complaint.translation_method,
        "assigned_department_id": complaint.assigned_department_id,
        "assigned_department_name": (
            complaint.assigned_department.department_name
            if complaint.assigned_department
            else "Admin Review Required"
        ),
        "suggested_department_id": complaint.suggested_department_id,
        "suggested_department_name": (
            complaint.suggested_department.department_name
            if complaint.suggested_department
            else "Admin Review Required"
        ),
        "assigned_staff_id": latest_assignment.staff_id if latest_assignment else None,
        "assigned_staff_name": (
            latest_assignment.staff.name if latest_assignment and latest_assignment.staff else None
        ),
        "assignment_status": latest_assignment.assignment_status if latest_assignment else None,
        "created_at": complaint.created_at.isoformat() if complaint.created_at else None,
        "updated_at": complaint.updated_at.isoformat() if complaint.updated_at else None,
        "history": history_list,
        "responses": responses_list,
        "assignments": assignments_list,
    }

    if include_student_details and complaint.student:
        payload["student"] = {
            "user_id": complaint.student.user_id,
            "full_name": complaint.student.name,
            "usn": complaint.student.usn,
            "email": complaint.student.gmail,
            "department_id": complaint.student.department_id,
            "department": complaint.student.department.department_name if complaint.student.department else "Unknown",
        }

    return payload
