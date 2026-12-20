import os
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import CallLog, Complaint, Department, StatusHistory
from schemas import (
    AnalyticsSummaryOut,
    ComplaintCreate,
    ComplaintDetailOut,
    ComplaintOut,
    ComplaintStatusUpdate,
    DepartmentOut,
    FeedbackRequest,
    PublicConfigOut,
    VerifyCallRequest,
)
from services.bolna import get_bolna_config
from services.dispatch import (
    dispatch_to_department,
    run_daily_department_checkins,
    trigger_citizen_resolution_callback,
)
from services.intelligence import (
    build_analytics_summary,
    create_complaint_record,
    utcnow,
)

router = APIRouter(prefix="/api", tags=["complaints"])


@router.get("/public/config", response_model=PublicConfigOut)
def get_public_config():
    """Returns non-secret config for the Citizen Voice Portal (phone number & enabled features)."""
    cfg = get_bolna_config()
    inbound_phone = os.getenv("BOLNA_INBOUND_PHONE", "").strip() or None
    return PublicConfigOut(
        bolna_inbound_phone=inbound_phone,
        web_call_enabled=bool(cfg["api_key"] and cfg["inbound_agent_id"]),
        outbound_call_enabled=bool(cfg["api_key"] and cfg["outbound_agent_id"]),
        supported_languages=["en", "hi", "te", "ta", "kn"],
    )


@router.get("/departments", response_model=List[DepartmentOut])
def list_departments(db: Session = Depends(get_db)):
    return db.query(Department).order_by(Department.id.asc()).all()


@router.get("/complaints", response_model=List[ComplaintOut])
def list_complaints(
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    ward: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(Complaint).options(joinedload(Complaint.department))

    if status:
        query = query.filter(func.lower(Complaint.status) == status.strip().lower())
    if category:
        query = query.filter(func.lower(Complaint.category) == category.strip().lower())
    if ward:
        query = query.filter(func.lower(Complaint.ward) == ward.strip().lower())
    if search:
        pattern = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(Complaint.id).like(pattern),
                func.lower(Complaint.citizen_name).like(pattern),
                func.lower(Complaint.phone).like(pattern),
                func.lower(Complaint.description).like(pattern),
                func.lower(Complaint.ward).like(pattern),
                func.lower(Complaint.category).like(pattern),
            )
        )

    return query.order_by(Complaint.created_at.desc()).all()


@router.get("/complaints/track", response_model=List[ComplaintDetailOut])
def track_complaints(
    complaint_id: Optional[str] = Query(default=None),
    phone: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Citizen status tracker by Complaint ID OR Phone Number (website callback/status check)."""
    if not complaint_id and not phone:
        raise HTTPException(status_code=400, detail="Provide complaint_id or phone to track complaints.")

    query = db.query(Complaint).options(
        joinedload(Complaint.department),
        joinedload(Complaint.status_history),
        joinedload(Complaint.call_logs),
    )
    if complaint_id:
        query = query.filter(func.lower(Complaint.id) == complaint_id.strip().lower())
    elif phone:
        digits = "".join(ch for ch in phone if ch.isdigit())
        tail = digits[-10:] if len(digits) >= 10 else digits
        query = query.filter(
            or_(
                Complaint.phone == phone.strip(),
                Complaint.phone.like(f"%{tail}"),
            )
        )

    return query.order_by(Complaint.created_at.desc()).all()


@router.get("/complaints/{complaint_id}", response_model=ComplaintDetailOut)
def get_complaint(complaint_id: str, db: Session = Depends(get_db)):
    complaint = (
        db.query(Complaint)
        .options(
            joinedload(Complaint.department),
            joinedload(Complaint.status_history),
            joinedload(Complaint.call_logs),
        )
        .filter(func.lower(Complaint.id) == complaint_id.strip().lower())
        .first()
    )
    if not complaint:
        raise HTTPException(status_code=404, detail=f"Complaint {complaint_id} not found")
    return complaint


@router.post("/complaints", response_model=ComplaintDetailOut, status_code=201)
async def create_complaint(payload: ComplaintCreate, db: Session = Depends(get_db)):
    complaint, _dup_count = create_complaint_record(
        db,
        citizen_name=payload.citizen_name,
        phone=payload.phone,
        language=payload.language,
        description=payload.description,
        ward=payload.ward,
        area=payload.area,
        landmark=payload.landmark,
        category=payload.category,
        severity=payload.severity,
        source_remark="Registered via website.",
    )
    await dispatch_to_department(db, complaint, call_purpose="department_dispatch")
    return (
        db.query(Complaint)
        .options(
            joinedload(Complaint.department),
            joinedload(Complaint.status_history),
            joinedload(Complaint.call_logs),
        )
        .filter(Complaint.id == complaint.id)
        .first()
    )


async def _initiate_resolution_callback(
    db: Session,
    complaint: Complaint,
    *,
    call_purpose: str = "citizen_resolution_callback",
    phone_override: Optional[str] = None,
) -> Dict[str, Any]:
    return await trigger_citizen_resolution_callback(
        db,
        complaint,
        call_purpose=call_purpose,
        phone_override=phone_override,
    )


@router.patch("/complaints/{complaint_id}/status", response_model=ComplaintDetailOut)
async def update_complaint_status(
    complaint_id: str,
    payload: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
):
    complaint = db.query(Complaint).filter(func.lower(Complaint.id) == complaint_id.strip().lower()).first()
    if not complaint:
        raise HTTPException(status_code=404, detail=f"Complaint {complaint_id} not found")

    old_status = complaint.status
    requested_status = payload.status.strip()
    should_auto_call = False

    if requested_status.lower() in ("resolved", "resolved - pending verification"):
        complaint.status = "Resolved - Pending Verification"
        should_auto_call = payload.auto_call_on_resolve
    elif requested_status.lower() == "completed":
        complaint.status = "Completed"
        should_auto_call = False
    else:
        complaint.status = requested_status

    if payload.severity:
        complaint.severity = payload.severity.strip()
    if payload.department_id is not None:
        dept = db.query(Department).filter(Department.id == payload.department_id).first()
        if not dept:
            raise HTTPException(status_code=400, detail=f"Department {payload.department_id} not found")
        complaint.department_id = dept.id

    if complaint.status == "Verified":
        complaint.citizen_verified = True
    elif complaint.status == "Reopened":
        complaint.citizen_verified = False
        complaint.escalation_level += 1
    elif complaint.status == "Escalated":
        complaint.escalation_level += 1

    callback_note = ""
    if should_auto_call:
        callback_res = await _initiate_resolution_callback(db, complaint, call_purpose="resolution_and_feedback")
        callback_note = (
            " Outbound feedback call initiated."
            if callback_res.get("ok")
            else " Outbound feedback call queued/simulated."
        )

    db.add(
        StatusHistory(
            complaint_id=complaint.id,
            old_status=old_status,
            new_status=complaint.status,
            remarks=(payload.remarks or f"Status updated from {old_status} to {complaint.status}.") + callback_note,
            timestamp=utcnow(),
        )
    )
    db.commit()

    return (
        db.query(Complaint)
        .options(
            joinedload(Complaint.department),
            joinedload(Complaint.status_history),
            joinedload(Complaint.call_logs),
        )
        .filter(Complaint.id == complaint.id)
        .first()
    )


@router.post("/complaints/{complaint_id}/feedback", response_model=ComplaintDetailOut)
def submit_citizen_feedback(
    complaint_id: str,
    payload: FeedbackRequest,
    db: Session = Depends(get_db),
):
    """Allows a citizen to confirm resolution & submit 1-5 rating + feedback directly on the website."""
    complaint = db.query(Complaint).filter(func.lower(Complaint.id) == complaint_id.strip().lower()).first()
    if not complaint:
        raise HTTPException(status_code=404, detail=f"Complaint {complaint_id} not found")

    old_status = complaint.status
    if payload.rating is not None:
        complaint.rating = payload.rating
    if payload.feedback:
        complaint.resolution_feedback = payload.feedback.strip()

    if payload.is_fixed:
        complaint.status = "Verified"
        complaint.citizen_verified = True
        remark = f"Citizen verified resolution on website."
    else:
        complaint.status = "Reopened"
        complaint.citizen_verified = False
        complaint.escalation_level += 1
        remark = f"Citizen reported issue NOT fixed on website. Escalated to level {complaint.escalation_level}."

    if payload.rating is not None:
        remark += f" Rating: {payload.rating}/5."
    if payload.feedback:
        remark += f" Feedback: {payload.feedback.strip()}"

    db.add(
        StatusHistory(
            complaint_id=complaint.id,
            old_status=old_status,
            new_status=complaint.status,
            remarks=remark,
            timestamp=utcnow(),
        )
    )
    db.commit()

    return (
        db.query(Complaint)
        .options(
            joinedload(Complaint.department),
            joinedload(Complaint.status_history),
            joinedload(Complaint.call_logs),
        )
        .filter(Complaint.id == complaint.id)
        .first()
    )


@router.post("/complaints/{complaint_id}/verify-call")
async def trigger_verify_call(
    complaint_id: str,
    payload: Optional[VerifyCallRequest] = None,
    db: Session = Depends(get_db),
):
    body = payload or VerifyCallRequest()
    complaint = db.query(Complaint).filter(func.lower(Complaint.id) == complaint_id.strip().lower()).first()
    if not complaint:
        raise HTTPException(status_code=404, detail=f"Complaint {complaint_id} not found")

    old_status = complaint.status
    if body.call_purpose in ("resolution_verification", "resolution_and_feedback") and complaint.status != "Verified":
        complaint.status = "Resolved - Pending Verification"
        db.add(
            StatusHistory(
                complaint_id=complaint.id,
                old_status=old_status,
                new_status="Resolved - Pending Verification",
                remarks=body.remarks or "Marked resolved by admin; outbound resolution & feedback call triggered.",
                timestamp=utcnow(),
            )
        )

    target_phone = (body.phone_override or complaint.phone).strip()
    result = await _initiate_resolution_callback(
        db,
        complaint,
        call_purpose=body.call_purpose,
        phone_override=target_phone,
    )
    db.commit()

    return {
        "complaint_id": complaint.id,
        "status": complaint.status,
        "target_phone": target_phone,
        "bolna": result,
    }


@router.post("/complaints/{complaint_id}/dispatch-department")
async def trigger_department_dispatch(
    complaint_id: str,
    call_purpose: str = Query(default="department_dispatch"),
    db: Session = Depends(get_db),
):
    """Manually trigger an outbound call to the assigned department team."""
    complaint = db.query(Complaint).filter(func.lower(Complaint.id) == complaint_id.strip().lower()).first()
    if not complaint:
        raise HTTPException(status_code=404, detail=f"Complaint {complaint_id} not found")
    return await dispatch_to_department(db, complaint, call_purpose=call_purpose, force=True)


@router.post("/complaints/run-daily-checkins")
async def trigger_daily_checkins(
    force: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    """Runs daily department follow-up calls for active complaints."""
    return await run_daily_department_checkins(db, force=force)


@router.get("/analytics/summary", response_model=AnalyticsSummaryOut)
def get_analytics_summary(db: Session = Depends(get_db)):
    return build_analytics_summary(db)
