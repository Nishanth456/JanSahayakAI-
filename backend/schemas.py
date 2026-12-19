from datetime import datetime
from typing import Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class DepartmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    ward: str
    contact_number: str


class StatusHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    complaint_id: str
    old_status: Optional[str] = None
    new_status: str
    remarks: Optional[str] = None
    timestamp: datetime


class CallLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    execution_id: Optional[str] = None
    complaint_id: Optional[str] = None
    direction: str
    language: str
    transcript: Optional[str] = None
    recording_url: Optional[str] = None
    outcome: Optional[str] = None
    created_at: datetime


class ComplaintCreate(BaseModel):
    citizen_name: str = Field(default="Anonymous Citizen")
    phone: str = Field(..., examples=["+919876543210"])
    language: str = Field(default="en", description="Plain ISO code: en, hi, te, ta")
    description: str
    ward: str = Field(..., examples=["Ward 12"])
    category: Optional[str] = None
    severity: Optional[str] = None


class ComplaintStatusUpdate(BaseModel):
    status: str
    remarks: Optional[str] = None
    severity: Optional[str] = None
    department_id: Optional[int] = None


class ComplaintOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    citizen_name: str
    phone: str
    language: str
    category: str
    description: str
    ward: str
    severity: str
    status: str
    department_id: Optional[int] = None
    department: Optional[DepartmentOut] = None
    duplicate_group_id: Optional[str] = None
    sla_deadline: Optional[datetime] = None
    escalation_level: int
    citizen_verified: bool
    resolution_feedback: Optional[str] = None
    created_at: datetime


class ComplaintDetailOut(ComplaintOut):
    status_history: List[StatusHistoryOut] = []
    call_logs: List[CallLogOut] = []


class AnalyticsSummaryOut(BaseModel):
    total: int
    resolved: int
    pending: int
    high_priority: int
    by_category: Dict[str, int]
    by_ward: Dict[str, int]
    ai_insights: List[str]
