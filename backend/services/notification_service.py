from sqlalchemy.orm import Session

from models import AccountStatus, Notification, NotificationType, User, UserRole


def create_notification(
    db: Session,
    user_id: int,
    message: str,
    notification_type: NotificationType | str = NotificationType.SYSTEM,
    ticket_id: int | None = None,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        ticket_id=ticket_id,
        notification_message=message,
        notification_type=notification_type.value if isinstance(notification_type, NotificationType) else notification_type,
        is_read=False,
    )
    db.add(notif)
    return notif


def notify_admins(
    db: Session,
    message: str,
    notification_type: NotificationType | str = NotificationType.SYSTEM,
    ticket_id: int | None = None,
) -> None:
    admins = (
        db.query(User)
        .filter(
            User.role == UserRole.ADMIN.value,
            User.account_status == AccountStatus.ACTIVE.value,
        )
        .all()
    )
    for admin in admins:
        create_notification(db, admin.user_id, message, notification_type, ticket_id)


def notify_department_staff(
    db: Session,
    department_id: int | None,
    message: str,
    notification_type: NotificationType | str = NotificationType.COMPLAINT_ASSIGNED,
    ticket_id: int | None = None,
) -> None:
    if not department_id:
        return
    staff_members = (
        db.query(User)
        .filter(
            User.role == UserRole.DEPARTMENT_STAFF.value,
            User.department_id == department_id,
            User.account_status == AccountStatus.ACTIVE.value,
        )
        .all()
    )
    for member in staff_members:
        create_notification(db, member.user_id, message, notification_type, ticket_id)
