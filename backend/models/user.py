from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.orm import relationship

from database import Base
from models.enums import AccountStatus, UserRole


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    name = Column(String(120), nullable=False)
    usn = Column(String(30), unique=True, nullable=True, index=True)
    emp_id = Column(String(30), unique=True, nullable=True, index=True)
    gmail = Column(String(160), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    department_id = Column(
        Integer,
        ForeignKey("departments.department_id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    role = Column(String(30), nullable=False, default=UserRole.STUDENT.value, index=True)
    account_status = Column(String(20), nullable=False, default=AccountStatus.ACTIVE.value, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    # Relationships
    department = relationship(
        "Department",
        back_populates="members",
        foreign_keys=[department_id],
    )
    complaints = relationship(
        "Complaint",
        back_populates="student",
        foreign_keys="Complaint.student_user_id",
    )
    notifications = relationship(
        "Notification",
        back_populates="user",
        cascade="all, delete-orphan",
    )
    responses = relationship(
        "ComplaintResponse",
        back_populates="staff",
        foreign_keys="ComplaintResponse.staff_id",
    )

    @property
    def identifier(self) -> str:
        return self.usn or self.emp_id or self.gmail

    @property
    def department_name(self) -> str:
        return self.department.department_name if self.department else "Unassigned"
