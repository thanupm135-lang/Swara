from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from database import Base
from models.enums import TicketStatus


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Ticket(Base):
    __tablename__ = "tickets"

    ticket_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    ticket_number = Column(String(40), unique=True, nullable=False, index=True)
    complaint_id = Column(
        Integer,
        ForeignKey("complaints.complaint_id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    ticket_status = Column(
        String(30),
        nullable=False,
        default=TicketStatus.SUBMITTED.value,
        index=True,
    )
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=utcnow,
        onupdate=utcnow,
    )

    # Relationships
    complaint = relationship("Complaint", back_populates="ticket")
    history = relationship(
        "ComplaintHistory",
        back_populates="ticket",
        cascade="all, delete-orphan",
        order_by="ComplaintHistory.updated_at.asc()",
    )
    notifications = relationship(
        "Notification",
        back_populates="ticket",
    )
