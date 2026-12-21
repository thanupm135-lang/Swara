from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from authentication import get_current_user
from database import get_db
from models import Notification, User
from services.serializers import serialize_notification

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


@router.get("")
def list_my_notifications(
    unread_only: bool = False,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = (
        db.query(Notification)
        .options(joinedload(Notification.ticket))
        .filter(Notification.user_id == current_user.user_id)
    )
    if unread_only:
        query = query.filter(Notification.is_read == False)  # noqa: E712
    items = query.order_by(Notification.created_at.desc()).limit(min(limit, 100)).all()
    unread_count = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.user_id, Notification.is_read == False)  # noqa: E712
        .count()
    )
    return {
        "notifications": [serialize_notification(n) for n in items],
        "unread_count": unread_count,
    }


@router.patch("/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = (
        db.query(Notification)
        .filter(
            Notification.notification_id == notification_id,
            Notification.user_id == current_user.user_id,
        )
        .first()
    )
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found.")
    notif.is_read = True
    db.commit()
    return {"message": "Notification marked as read."}


@router.patch("/read-all")
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(
        Notification.user_id == current_user.user_id,
        Notification.is_read == False,  # noqa: E712
    ).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked as read."}
