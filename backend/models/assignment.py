from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from database import Base
from models.enums import AssignmentStatus


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ComplaintAssignment(Base):
    __tablename__ = "complaint_assignments"

    assignment_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    complaint_id = Column(
        Integer,
        ForeignKey("complaints.complaint_id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    department_id = Column(
        Integer,
        ForeignKey("departments.department_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    staff_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    assigned_date = Column(DateTime(timezone=True), nullable=False, default=utcnow)
    assignment_status = Column(
        String(30),
        nullable=False,
        default=AssignmentStatus.ASSIGNED.value,
    )

    # Relationships
    complaint = relationship("Complaint", back_populates="assignments")
    department = relationship("Department")
    staff = relationship("User")
