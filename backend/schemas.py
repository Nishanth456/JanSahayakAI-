from datetime import datetime
from typing import Any, Dict, List, Optional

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
    language: str = Field(default="en", description="Plain ISO code: en, hi, te, ta, kn")
    description: str
    ward: str = Field(..., examples=["Koramangala"])
    area: Optional[str] = None
    landmark: Optional[str] = None
    category: Optional[str] = None
    severity: Optional[str] = None


class ComplaintStatusUpdate(BaseModel):
    status: str
    remarks: Optional[str] = None
    severity: Optional[str] = None
    department_id: Optional[int] = None
    auto_call_on_resolve: bool = Field(
        default=True,
        description="If true and status is Resolved/Resolved - Pending Verification, automatically calls the citizen via Bolna Agent 2.",
    )


class FeedbackRequest(BaseModel):
    is_fixed: bool = Field(default=True)
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    feedback: Optional[str] = None


class PublicConfigOut(BaseModel):
    bolna_inbound_phone: Optional[str] = None
    web_call_enabled: bool
    outbound_call_enabled: bool
    supported_languages: List[str]


class VerifyCallRequest(BaseModel):
    call_purpose: str = Field(default="resolution_verification")
    phone_override: Optional[str] = None
    remarks: Optional[str] = None


class WebCallSessionRequest(BaseModel):
    user_data: Dict[str, Any] = Field(default_factory=dict)
    agent_id: Optional[str] = None


class RequestCallRequest(BaseModel):
    phone: str = Field(..., examples=["+919876543210"])
    citizen_name: Optional[str] = Field(default="Anonymous Citizen")
    language: Optional[str] = Field(default="en")


class ToolRegisterComplaintRequest(BaseModel):
    citizen_name: str = Field(default="Anonymous Citizen")
    phone: str = Field(default="+910000000000")
    language: str = Field(default="en")
    description: str
    ward: str = Field(default="Koramangala")
    area: Optional[str] = None
    landmark: Optional[str] = None
    category: Optional[str] = None
    severity: Optional[str] = None


class SimulateCallRequest(BaseModel):
    mode: str = Field(default="inbound", description="inbound | outbound_verify")
    # For inbound simulation
    citizen_name: Optional[str] = "Ramesh Kumar"
    phone: Optional[str] = "+919876543210"
    language: Optional[str] = "te"
    description: Optional[str] = "Drinking water pipe leaking near Koramangala 4th Block for 2 days. Road is flooded."
    ward: Optional[str] = "Koramangala"
    area: Optional[str] = None
    landmark: Optional[str] = None
    category: Optional[str] = None
    severity: Optional[str] = None
    transcript: Optional[str] = None
    # For outbound_verify simulation
    complaint_id: Optional[str] = None
    is_fixed: Optional[bool] = False
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    feedback: Optional[str] = "Water is still leaking on the road."


class ComplaintOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    citizen_name: str
    phone: str
    language: str
    category: str
    description: str
    ward: str
    area: Optional[str] = None
    landmark: Optional[str] = None
    severity: str
    status: str
    department_id: Optional[int] = None
    department: Optional[DepartmentOut] = None
    duplicate_group_id: Optional[str] = None
    inflow_count: int = 1
    last_dept_checkin_at: Optional[datetime] = None
    sla_deadline: Optional[datetime] = None
    escalation_level: int
    citizen_verified: bool
    resolution_feedback: Optional[str] = None
    rating: Optional[int] = None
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
