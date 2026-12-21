from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Complaint(Base):
    __tablename__ = "complaints"

    complaint_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    title = Column(String(200), nullable=False)
    complaint_audio = Column(String(500), nullable=True)
    original_text = Column(Text, nullable=False)
    formatted_complaint = Column(Text, nullable=False)
    original_language = Column(String(40), nullable=False, default="English", index=True)
    complaint_category = Column(String(100), nullable=False, index=True)
    urgency = Column(String(20), nullable=False, default="MEDIUM", index=True)
    sentiment = Column(String(20), nullable=False, default="NEGATIVE")

    student_user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # Separated from student's own department_id!
    assigned_department_id = Column(
        Integer,
        ForeignKey("departments.department_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    suggested_department_id = Column(
        Integer,
        ForeignKey("departments.department_id", ondelete="SET NULL"),
        nullable=True,
    )

    ai_confidence = Column(Float, nullable=False, default=0.0)
    routing_review_required = Column(Boolean, nullable=False, default=False, index=True)
    manually_reassigned = Column(Boolean, nullable=False, default=False)
    is_sensitive = Column(Boolean, nullable=False, default=False, index=True)
    ai_reasoning = Column(Text, nullable=True)
    translation_method = Column(String(80), nullable=True)

    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow, index=True)
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=utcnow,
        onupdate=utcnow,
    )

    # Relationships
    student = relationship(
        "User",
        back_populates="complaints",
        foreign_keys=[student_user_id],
    )
    assigned_department = relationship(
        "Department",
        back_populates="assigned_complaints",
        foreign_keys=[assigned_department_id],
    )
    suggested_department = relationship(
        "Department",
        foreign_keys=[suggested_department_id],
    )
    ticket = relationship(
        "Ticket",
        back_populates="complaint",
        uselist=False,
        cascade="all, delete-orphan",
    )
    assignments = relationship(
        "ComplaintAssignment",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="ComplaintAssignment.assigned_date.desc()",
    )
    responses = relationship(
        "ComplaintResponse",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="ComplaintResponse.response_date.desc()",
    )
