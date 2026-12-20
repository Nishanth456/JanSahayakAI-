from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from database import get_db
from models import CallLog, Complaint, StatusHistory
from schemas import (
    RequestCallRequest,
    SimulateCallRequest,
    ToolRegisterComplaintRequest,
    WebCallSessionRequest,
)
from services.bolna import (
    create_web_call_session,
    extract_field,
    get_bolna_config,
    parse_boolean,
    trigger_outbound_call,
)
from services.dispatch import (
    dispatch_to_department,
    trigger_citizen_resolution_callback,
)
from services.intelligence import (
    create_complaint_record,
    normalize_language,
    utcnow,
)

router = APIRouter(prefix="/api", tags=["bolna"])


@router.post("/bolna/web-call-session")
async def bolna_web_call_session(payload: WebCallSessionRequest):
    """Server-side proxy so BOLNA_API_KEY is never exposed in the browser."""
    result = await create_web_call_session(
        user_data=payload.user_data,
        agent_id=payload.agent_id,
    )
    if not result.get("ok"):
        raise HTTPException(
            status_code=result.get("status_code", 502),
            detail=result.get("error", "Failed to create Bolna web-call session"),
        )
    return result["data"]


@router.post("/bolna/request-call")
async def bolna_request_call(payload: RequestCallRequest):
    """Calls a citizen's mobile phone immediately using Bolna Agent 1 (JanSahayak Inbound)."""
    raw_phone = payload.phone.strip().replace(" ", "").replace("-", "")
    digits = "".join(ch for ch in raw_phone if ch.isdigit())
    if len(digits) == 10:
        target_phone = f"+91{digits}"
    elif raw_phone.startswith("+") and len(digits) >= 10:
        target_phone = f"+{digits}"
    elif len(digits) == 12 and digits.startswith("91"):
        target_phone = f"+{digits}"
    else:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid 10-digit Indian mobile number (e.g., 9876543210 or +919876543210).",
        )

    cfg = get_bolna_config()
    if not cfg["api_key"] or not cfg["inbound_agent_id"]:
        raise HTTPException(
            status_code=400,
            detail="Bolna Inbound Agent is not configured on the server yet.",
        )

    language = normalize_language(payload.language)
    user_data = {
        "citizen_name": (payload.citizen_name or "Anonymous Citizen").strip(),
        "language": language,
        "source": "website_callback",
    }

    result = await trigger_outbound_call(
        recipient_phone_number=target_phone,
        user_data=user_data,
        agent_id=cfg["inbound_agent_id"],
    )
    if not result.get("ok"):
        raise HTTPException(
            status_code=result.get("status_code", 502),
            detail=result.get("error", "Failed to initiate call via Bolna."),
        )

    data = result.get("data") if isinstance(result.get("data"), dict) else {}
    return {
        "ok": True,
        "target_phone": target_phone,
        "execution_id": data.get("execution_id") or data.get("id"),
        "message": f"Calling {target_phone} now! Answer to report or track your civic complaint.",
    }


@router.post("/tools/register-complaint")
async def tool_register_complaint(payload: ToolRegisterComplaintRequest, db: Session = Depends(get_db)):
    """Mid-call Bolna Custom Function: creates ticket and returns ID + duplicate warning in <50ms."""
    complaint, dup_count = create_complaint_record(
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
        source_remark="Registered live mid-call via Bolna Custom Function.",
    )
    dispatch_res = await dispatch_to_department(db, complaint, call_purpose="department_dispatch")
    dept_name = complaint.department.name if complaint.department else complaint.category
    duplicate_message = (
        f" Note: {dup_count} similar open complaint(s) already exist in {complaint.ward} under incident {complaint.duplicate_group_id}."
        if complaint.duplicate_group_id and dup_count > 0
        else ""
    )
    dispatch_message = (
        f" The {dept_name} team has been notified immediately due to priority or inflow."
        if dispatch_res.get("dispatched")
        else ""
    )
    return {
        "complaint_id": complaint.id,
        "category": complaint.category,
        "severity": complaint.severity,
        "ward": complaint.ward,
        "area": complaint.area,
        "landmark": complaint.landmark,
        "department": dept_name,
        "inflow_count": complaint.inflow_count,
        "department_dispatched": bool(dispatch_res.get("dispatched")),
        "duplicate_group_id": complaint.duplicate_group_id,
        "duplicate_count": dup_count,
        "spoken_confirmation": (
            f"Your complaint has been registered with ID {complaint.id} "
            f"and routed to the {dept_name} department with {complaint.severity} priority."
            f"{duplicate_message}{dispatch_message}"
        ),
    }


@router.get("/tools/complaint-status")
def tool_complaint_status(
    complaint_id: Optional[str] = Query(default=None),
    phone: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Mid-call Bolna Custom Function: checks complaint status by ID or phone number."""
    if not complaint_id and not phone:
        raise HTTPException(status_code=400, detail="Provide complaint_id or phone")

    query = db.query(Complaint).options(joinedload(Complaint.department))
    if complaint_id:
        complaint = query.filter(func.lower(Complaint.id) == complaint_id.strip().lower()).first()
    else:
        complaint = query.filter(Complaint.phone == phone.strip()).order_by(Complaint.created_at.desc()).first()

    if not complaint:
        return {
            "found": False,
            "spoken_summary": "I could not find a complaint matching those details. Please verify your complaint ID or phone number.",
        }

    dept_name = complaint.department.name if complaint.department else complaint.category
    return {
        "found": True,
        "complaint_id": complaint.id,
        "status": complaint.status,
        "category": complaint.category,
        "ward": complaint.ward,
        "severity": complaint.severity,
        "department": dept_name,
        "citizen_verified": complaint.citizen_verified,
        "spoken_summary": (
            f"Complaint {complaint.id} regarding {complaint.category} in {complaint.ward} "
            f"is currently {complaint.status} with the {dept_name} department."
        ),
    }


@router.post("/webhooks/bolna")
async def bolna_inbound_webhook(payload: Dict[str, Any], db: Session = Depends(get_db)):
    """
    Receives Bolna webhook events for inbound calls.
    Ignores intermediate states (queued, initiated, ringing, in-progress) and only processes status == 'completed'.
    """
    status = str(payload.get("status", "")).strip().lower()
    if status != "completed":
        return {"ignored": True, "reason": f"intermediate status '{status}'"}

    execution_id = payload.get("id") or payload.get("execution_id")
    if execution_id and db.query(CallLog).filter(CallLog.execution_id == execution_id).first():
        return {"ignored": True, "reason": f"duplicate execution_id '{execution_id}'"}

    transcript = payload.get("transcript") or ""
    extracted = payload.get("extracted_data") or {}
    telephony = payload.get("telephony_data") or {}
    recording_url = telephony.get("recording_url")
    phone = (
        telephony.get("from_number")
        or telephony.get("to_number")
        or extract_field(extracted, "phone", "phone_number", default="+910000000000")
    )
    language = normalize_language(extract_field(extracted, "language", default="en"))

    # If the mid-call tool already registered a complaint, attach the call log to it
    existing_complaint_id = extract_field(extracted, "complaint_id")
    existing_complaint = None
    if existing_complaint_id:
        existing_complaint = (
            db.query(Complaint)
            .filter(func.lower(Complaint.id) == str(existing_complaint_id).strip().lower())
            .first()
        )

    if existing_complaint:
        call_log = CallLog(
            execution_id=execution_id,
            complaint_id=existing_complaint.id,
            direction="inbound",
            language=language,
            transcript=transcript,
            recording_url=recording_url,
            outcome="completed_attached",
            created_at=utcnow(),
        )
        db.add(call_log)
        db.commit()
        return {"ok": True, "action": "attached_to_existing", "complaint_id": existing_complaint.id}

    description = extract_field(
        extracted,
        "description",
        "issue",
        "complaint",
        "summary",
        "Call Summary",
        default=transcript[:300] if transcript else "Civic grievance reported via voice call.",
    )
    ward = extract_field(extracted, "ward", "area", "location", default="Koramangala")
    area = extract_field(extracted, "area", "street", "colony")
    landmark = extract_field(extracted, "landmark", "nearby_landmark")
    citizen_name = extract_field(extracted, "citizen_name", "name", default="Voice Caller")
    category = extract_field(extracted, "category", "issue_type")
    severity = extract_field(extracted, "severity", "priority")

    complaint, dup_count = create_complaint_record(
        db,
        citizen_name=str(citizen_name),
        phone=str(phone),
        language=language,
        description=str(description),
        ward=str(ward),
        area=str(area) if area else None,
        landmark=str(landmark) if landmark else None,
        category=str(category) if category else None,
        severity=str(severity) if severity else None,
        source_remark="Registered via Bolna inbound post-call webhook.",
        execution_id=execution_id,
        transcript=transcript,
        recording_url=recording_url,
        direction="inbound",
        outcome="registered",
    )
    dispatch_res = await dispatch_to_department(db, complaint, call_purpose="department_dispatch")
    return {
        "ok": True,
        "action": "created",
        "complaint_id": complaint.id,
        "duplicate_group_id": complaint.duplicate_group_id,
        "duplicate_count": dup_count,
        "department_dispatched": bool(dispatch_res.get("dispatched")),
    }


@router.post("/webhooks/bolna-outbound")
async def bolna_outbound_webhook(payload: Dict[str, Any], db: Session = Depends(get_db)):
    """
    Receives Bolna webhook events for outbound verification/follow-up calls.
    Only processes status == 'completed'. Reopens and escalates if is_fixed is False.
    """
    status = str(payload.get("status", "")).strip().lower()
    if status != "completed":
        return {"ignored": True, "reason": f"intermediate status '{status}'"}

    execution_id = payload.get("id") or payload.get("execution_id")
    if execution_id and db.query(CallLog).filter(CallLog.execution_id == execution_id).first():
        return {"ignored": True, "reason": f"duplicate execution_id '{execution_id}'"}

    transcript = payload.get("transcript") or ""
    extracted = payload.get("extracted_data") or {}
    telephony = payload.get("telephony_data") or {}
    user_data = payload.get("user_data") or {}
    recording_url = telephony.get("recording_url")

    complaint_id = (
        extract_field(extracted, "complaint_id")
        or user_data.get("complaint_id")
    )
    if not complaint_id:
        raise HTTPException(status_code=400, detail="Missing complaint_id in outbound webhook payload")

    complaint = (
        db.query(Complaint)
        .filter(func.lower(Complaint.id) == str(complaint_id).strip().lower())
        .first()
    )
    if not complaint:
        raise HTTPException(status_code=404, detail=f"Complaint {complaint_id} not found")

    call_purpose = str(
        extract_field(extracted, "call_purpose")
        or user_data.get("call_purpose")
        or "citizen_resolution_callback"
    ).strip().lower()

    feedback = extract_field(extracted, "feedback", "remarks", "Call Summary", default="")
    old_status = complaint.status

    if call_purpose == "department_dispatch":
        if complaint.status == "Open":
            complaint.status = "Department Informed"
        complaint.last_dept_checkin_at = utcnow()
        outcome = "department_informed"
        remark = f"Department confirmed receipt of complaint {complaint.id}. {feedback}".strip()
        db.add(
            StatusHistory(
                complaint_id=complaint.id,
                old_status=old_status,
                new_status=complaint.status,
                remarks=remark,
                timestamp=utcnow(),
            )
        )
        db.add(
            CallLog(
                execution_id=execution_id,
                complaint_id=complaint.id,
                direction="outbound",
                language="en",
                transcript=transcript,
                recording_url=recording_url,
                outcome=outcome,
                created_at=utcnow(),
            )
        )
        db.commit()
        return {
            "ok": True,
            "complaint_id": complaint.id,
            "new_status": complaint.status,
            "outcome": outcome,
        }

    if call_purpose == "department_daily_checkin":
        is_resolved_raw = extract_field(extracted, "is_resolved", "is_fixed", "resolved", "department_status")
        is_resolved = parse_boolean(is_resolved_raw)
        complaint.last_dept_checkin_at = utcnow()

        if is_resolved is True:
            complaint.status = "Closed"
            outcome = "dept_resolved_closed"
            remark = (
                f"Department confirmed issue resolved during daily check-in; marked Closed. "
                f"Calling citizen to inform. {feedback}"
            ).strip()
            db.add(
                StatusHistory(
                    complaint_id=complaint.id,
                    old_status=old_status,
                    new_status="Closed",
                    remarks=remark,
                    timestamp=utcnow(),
                )
            )
            db.add(
                CallLog(
                    execution_id=execution_id,
                    complaint_id=complaint.id,
                    direction="outbound",
                    language="en",
                    transcript=transcript,
                    recording_url=recording_url,
                    outcome=outcome,
                    created_at=utcnow(),
                )
            )
            await trigger_citizen_resolution_callback(
                db,
                complaint,
                call_purpose="citizen_resolution_callback",
            )
            db.commit()
            return {
                "ok": True,
                "complaint_id": complaint.id,
                "new_status": complaint.status,
                "outcome": outcome,
                "citizen_callback_triggered": True,
            }

        complaint.status = "In Progress"
        outcome = "dept_in_progress"
        remark = f"Daily department check-in: still In Progress. {feedback}".strip()
        db.add(
            StatusHistory(
                complaint_id=complaint.id,
                old_status=old_status,
                new_status="In Progress",
                remarks=remark,
                timestamp=utcnow(),
            )
        )
        db.add(
            CallLog(
                execution_id=execution_id,
                complaint_id=complaint.id,
                direction="outbound",
                language="en",
                transcript=transcript,
                recording_url=recording_url,
                outcome=outcome,
                created_at=utcnow(),
            )
        )
        db.commit()
        return {
            "ok": True,
            "complaint_id": complaint.id,
            "new_status": complaint.status,
            "outcome": outcome,
        }

    # Default: citizen resolution callback / verification
    is_fixed_raw = extract_field(extracted, "is_fixed", "is_resolved", "resolved", "issue_fixed")
    is_fixed = parse_boolean(is_fixed_raw)
    rating_raw = extract_field(extracted, "rating", "score", "stars")
    parsed_rating = None
    if rating_raw is not None:
        try:
            candidate = int(float(str(rating_raw).strip()))
            if 1 <= candidate <= 5:
                parsed_rating = candidate
        except ValueError:
            parsed_rating = None

    if parsed_rating is not None:
        complaint.rating = parsed_rating

    old_status = complaint.status
    if is_fixed is True:
        complaint.status = "Verified"
        complaint.citizen_verified = True
        outcome = "verified"
        remark = f"Citizen confirmed issue is fixed during verification call. {feedback}".strip()
    elif is_fixed is False:
        complaint.status = "Reopened"
        complaint.citizen_verified = False
        complaint.escalation_level += 1
        outcome = "reopened"
        remark = f"Citizen reported issue is NOT fixed during verification call. Escalated to level {complaint.escalation_level}. {feedback}".strip()
    else:
        outcome = "inconclusive"
        remark = f"Outbound follow-up call completed. Feedback: {feedback or 'No structured confirmation captured.'}"

    if parsed_rating is not None:
        remark = f"{remark} Rating: {parsed_rating}/5."

    if feedback:
        complaint.resolution_feedback = str(feedback)

    db.add(
        StatusHistory(
            complaint_id=complaint.id,
            old_status=old_status,
            new_status=complaint.status,
            remarks=remark,
            timestamp=utcnow(),
        )
    )
    db.add(
        CallLog(
            execution_id=execution_id,
            complaint_id=complaint.id,
            direction="outbound",
            language=complaint.language,
            transcript=transcript,
            recording_url=recording_url,
            outcome=outcome,
            created_at=utcnow(),
        )
    )
    db.commit()
    return {
        "ok": True,
        "complaint_id": complaint.id,
        "new_status": complaint.status,
        "escalation_level": complaint.escalation_level,
        "outcome": outcome,
    }


@router.post("/demo/simulate-call")
async def simulate_call(payload: SimulateCallRequest, db: Session = Depends(get_db)):
    """Demo safety net: simulates inbound voice registration, dept check-in, OR outbound verification reply."""
    if payload.mode == "dept_checkin":
        if not payload.complaint_id:
            raise HTTPException(status_code=400, detail="complaint_id is required for dept_checkin mode")
        complaint = (
            db.query(Complaint)
            .filter(func.lower(Complaint.id) == payload.complaint_id.strip().lower())
            .first()
        )
        if not complaint:
            raise HTTPException(status_code=404, detail=f"Complaint {payload.complaint_id} not found")

        old_status = complaint.status
        complaint.last_dept_checkin_at = utcnow()
        if payload.is_fixed:
            complaint.status = "Closed"
            outcome = "simulated_dept_closed"
            transcript = (
                f"Agent: Daily check-in for {complaint.id} ({complaint.ward}). Has it been resolved?\n"
                f"Department: Yes, the team resolved it today. {payload.feedback or ''}"
            ).strip()
            remark = f"[Simulated Dept Check-in] Department confirmed resolved; marked Closed. Calling citizen. {payload.feedback or ''}".strip()
            await trigger_citizen_resolution_callback(db, complaint, call_purpose="citizen_resolution_callback")
        else:
            complaint.status = "In Progress"
            outcome = "simulated_dept_in_progress"
            transcript = (
                f"Agent: Daily check-in for {complaint.id} ({complaint.ward}). Has it been resolved?\n"
                f"Department: Still working on it, {payload.feedback or 'repairs in progress.'}"
            )
            remark = f"[Simulated Dept Check-in] Updated daily progress as In Progress. {payload.feedback or ''}".strip()

        db.add(
            StatusHistory(
                complaint_id=complaint.id,
                old_status=old_status,
                new_status=complaint.status,
                remarks=remark,
                timestamp=utcnow(),
            )
        )
        db.add(
            CallLog(
                execution_id=None,
                complaint_id=complaint.id,
                direction="outbound",
                language="en",
                transcript=transcript,
                outcome=outcome,
                created_at=utcnow(),
            )
        )
        db.commit()
        return {
            "ok": True,
            "mode": "dept_checkin",
            "complaint_id": complaint.id,
            "new_status": complaint.status,
            "outcome": outcome,
        }

    if payload.mode == "outbound_verify":
        if not payload.complaint_id:
            raise HTTPException(status_code=400, detail="complaint_id is required for outbound_verify mode")
        complaint = (
            db.query(Complaint)
            .filter(func.lower(Complaint.id) == payload.complaint_id.strip().lower())
            .first()
        )
        if not complaint:
            raise HTTPException(status_code=404, detail=f"Complaint {payload.complaint_id} not found")

        old_status = complaint.status
        if payload.is_fixed:
            complaint.status = "Verified"
            complaint.citizen_verified = True
            outcome = "verified"
            transcript = (
                f"Agent: Hello {complaint.citizen_name}, has your issue ({complaint.id}) been fixed?\n"
                f"Customer: Yes, it is fixed now. {payload.feedback or ''}"
            ).strip()
            remark = f"[Simulated Verification] Citizen confirmed fixed. {payload.feedback or ''}".strip()
        else:
            complaint.status = "Reopened"
            complaint.citizen_verified = False
            complaint.escalation_level += 1
            outcome = "reopened"
            transcript = (
                f"Agent: Hello {complaint.citizen_name}, has your issue ({complaint.id}) been fixed?\n"
                f"Customer: No, {payload.feedback or 'it is still not fixed.'}"
            )
            remark = (
                f"[Simulated Verification] Citizen reported NOT fixed. Escalated to level {complaint.escalation_level}. "
                f"{payload.feedback or ''}"
            ).strip()

        complaint.resolution_feedback = payload.feedback or outcome
        if payload.rating is not None:
            complaint.rating = payload.rating
            remark = f"{remark} Rating: {payload.rating}/5."
        db.add(
            StatusHistory(
                complaint_id=complaint.id,
                old_status=old_status,
                new_status=complaint.status,
                remarks=remark,
                timestamp=utcnow(),
            )
        )
        db.add(
            CallLog(
                execution_id=None,
                complaint_id=complaint.id,
                direction="outbound",
                language=complaint.language,
                transcript=transcript,
                outcome=f"simulated_{outcome}",
                created_at=utcnow(),
            )
        )
        db.commit()
        return {
            "ok": True,
            "mode": "outbound_verify",
            "complaint_id": complaint.id,
            "new_status": complaint.status,
            "escalation_level": complaint.escalation_level,
            "outcome": outcome,
        }

    # Default: inbound simulation
    description = payload.description or "Drinking water pipe leaking near Ward 12 Main Road for 2 days."
    transcript = payload.transcript or (
        f"Agent: Welcome to JanSahayak AI! Please describe your civic issue.\n"
        f"Customer: {description}\n"
        f"Agent: Thank you, I have logged your complaint and routed it to the right department."
    )
    complaint, dup_count = create_complaint_record(
        db,
        citizen_name=payload.citizen_name or "Demo Citizen",
        phone=payload.phone or "+919876543210",
        language=payload.language or "te",
        description=description,
        ward=payload.ward or "Ward 12",
        area=payload.area,
        landmark=payload.landmark,
        category=payload.category,
        severity=payload.severity,
        source_remark="[Simulated Voice Call] Registered via demo simulator.",
        transcript=transcript,
        direction="inbound",
        outcome="simulated_registered",
    )
    dispatch_res = await dispatch_to_department(db, complaint, call_purpose="department_dispatch")
    return {
        "ok": True,
        "mode": "inbound",
        "complaint_id": complaint.id,
        "category": complaint.category,
        "severity": complaint.severity,
        "ward": complaint.ward,
        "duplicate_group_id": complaint.duplicate_group_id,
        "duplicate_count": dup_count,
        "department_dispatched": bool(dispatch_res.get("dispatched")),
        "status": complaint.status,
    }
