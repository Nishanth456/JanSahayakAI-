from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Department(Base):
    __tablename__ = "departments"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    ward = Column(String(50), nullable=False, index=True)
    contact_number = Column(String(30), nullable=False)

    complaints = relationship("Complaint", back_populates="department")


class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(String(32), primary_key=True, index=True)  # e.g., JSA-2026-001
    citizen_name = Column(String(120), nullable=False, default="Anonymous Citizen")
    phone = Column(String(30), nullable=False, index=True)
    language = Column(String(10), nullable=False, default="en")  # en | hi | te | ta | kn
    category = Column(String(80), nullable=False, index=True)
    description = Column(Text, nullable=False)
    ward = Column(String(50), nullable=False, index=True)
    area = Column(String(150), nullable=True)
    landmark = Column(String(150), nullable=True)
    severity = Column(String(20), nullable=False, default="Medium")  # Low | Medium | High | Critical
    status = Column(String(50), nullable=False, default="Open", index=True)
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    duplicate_group_id = Column(String(64), nullable=True, index=True)
    inflow_count = Column(Integer, nullable=False, default=1)
    last_dept_checkin_at = Column(DateTime(timezone=True), nullable=True)
    sla_deadline = Column(DateTime(timezone=True), nullable=True)
    escalation_level = Column(Integer, nullable=False, default=0)
    citizen_verified = Column(Boolean, nullable=False, default=False)
    resolution_feedback = Column(Text, nullable=True)
    rating = Column(Integer, nullable=True)  # 1-5 citizen feedback rating
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    department = relationship("Department", back_populates="complaints")
    status_history = relationship(
        "StatusHistory",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="StatusHistory.timestamp.asc()",
    )
    call_logs = relationship(
        "CallLog",
        back_populates="complaint",
        cascade="all, delete-orphan",
        order_by="CallLog.created_at.desc()",
    )


class StatusHistory(Base):
    __tablename__ = "status_history"

    id = Column(Integer, primary_key=True, index=True)
    complaint_id = Column(String(32), ForeignKey("complaints.id"), nullable=False, index=True)
    old_status = Column(String(50), nullable=True)
    new_status = Column(String(50), nullable=False)
    remarks = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    complaint = relationship("Complaint", back_populates="status_history")


class CallLog(Base):
    __tablename__ = "call_logs"

    id = Column(Integer, primary_key=True, index=True)
    execution_id = Column(String(128), nullable=True, unique=True, index=True)  # Bolna `id`
    complaint_id = Column(String(32), ForeignKey("complaints.id"), nullable=True, index=True)
    direction = Column(String(20), nullable=False, default="inbound")  # inbound | outbound
    language = Column(String(10), nullable=False, default="en")
    transcript = Column(Text, nullable=True)
    recording_url = Column(String(512), nullable=True)
    outcome = Column(String(100), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)

    complaint = relationship("Complaint", back_populates="call_logs")
