from datetime import timedelta
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from models import CallLog, Complaint, StatusHistory
from services.bolna import trigger_outbound_call
from services.intelligence import _as_aware_utc, find_department, utcnow

HIGH_PRIORITY_LEVELS = ("High", "Critical")
INFLOW_DISPATCH_THRESHOLD = 2
ACTIVE_DEPT_STATUSES = ("Department Informed", "In Progress", "Reopened")


def should_dispatch_department(complaint: Complaint) -> bool:
    """Dispatch immediately if priority is High/Critical or inflow count reaches threshold."""
    return (
        complaint.severity in HIGH_PRIORITY_LEVELS
        or (complaint.inflow_count or 1) >= INFLOW_DISPATCH_THRESHOLD
    )


def _build_outbound_user_data(
    complaint: Complaint,
    *,
    call_purpose: str,
    department_name: str,
) -> Dict[str, Any]:
    return {
        "call_purpose": call_purpose,
        "complaint_id": complaint.id,
        "citizen_name": complaint.citizen_name,
        "department_name": department_name,
        "category": complaint.category,
        "severity": complaint.severity,
        "inflow_count": complaint.inflow_count or 1,
        "ward": complaint.ward,
        "area": complaint.area or complaint.ward,
        "landmark": complaint.landmark or "Not specified",
        "issue": complaint.description,
        "language": complaint.language,
    }


def _extract_execution_id(db: Session, result: Dict[str, Any]) -> Optional[str]:
    execution_id = None
    if result.get("ok") and isinstance(result.get("data"), dict):
        execution_id = result["data"].get("execution_id") or result["data"].get("id")
    if execution_id and db.query(CallLog).filter(CallLog.execution_id == execution_id).first():
        return None
    return execution_id


async def dispatch_to_department(
    db: Session,
    complaint: Complaint,
    *,
    call_purpose: str = "department_dispatch",
    force: bool = False,
) -> Dict[str, Any]:
    """Call the assigned department team via Bolna Outbound Agent and update complaint progress."""
    if not force and not should_dispatch_department(complaint):
        return {
            "dispatched": False,
            "reason": "Below priority/inflow threshold",
        }

    dept = complaint.department or find_department(db, complaint.category, complaint.ward)
    if not dept or not dept.contact_number:
        return {
            "dispatched": False,
            "reason": "No department contact number configured",
        }

    user_data = _build_outbound_user_data(
        complaint,
        call_purpose=call_purpose,
        department_name=dept.name,
    )
    result = await trigger_outbound_call(
        recipient_phone_number=dept.contact_number,
        user_data=user_data,
    )

    now = utcnow()
    execution_id = _extract_execution_id(db, result)
    mode_tag = "initiated" if result.get("ok") else "queued/simulated"
    old_status = complaint.status

    if call_purpose == "department_dispatch":
        if complaint.status == "Open":
            complaint.status = "Department Informed"
        remark = (
            f"Informed {dept.name} team ({dept.contact_number}) to resolve issue "
            f"[Priority: {complaint.severity}, Inflow: {complaint.inflow_count or 1}]. "
            f"Outbound call {mode_tag}."
        )
        outcome = "department_informed" if result.get("ok") else "department_informed_simulated"
    else:
        if complaint.status == "Department Informed":
            complaint.status = "In Progress"
        remark = (
            f"Daily check-in call to {dept.name} team ({dept.contact_number}) {mode_tag}. "
            f"Progress tracked as {complaint.status}."
        )
        outcome = "dept_checkin_called" if result.get("ok") else "dept_checkin_simulated"

    complaint.last_dept_checkin_at = now
    db.add(
        StatusHistory(
            complaint_id=complaint.id,
            old_status=old_status,
            new_status=complaint.status,
            remarks=remark,
            timestamp=now,
        )
    )
    db.add(
        CallLog(
            execution_id=execution_id,
            complaint_id=complaint.id,
            direction="outbound",
            language="en",
            transcript=None,
            outcome=outcome,
            created_at=now,
        )
    )
    db.commit()
    return {
        "dispatched": True,
        "complaint_id": complaint.id,
        "department": dept.name,
        "contact_number": dept.contact_number,
        "status": complaint.status,
        "bolna": result,
    }


async def trigger_citizen_resolution_callback(
    db: Session,
    complaint: Complaint,
    *,
    call_purpose: str = "citizen_resolution_callback",
    phone_override: Optional[str] = None,
) -> Dict[str, Any]:
    """Calls the citizen to inform them their issue is resolved/closed and gather confirmation/rating."""
    target_phone = (phone_override or complaint.phone).strip()
    dept = complaint.department or find_department(db, complaint.category, complaint.ward)
    user_data = _build_outbound_user_data(
        complaint,
        call_purpose=call_purpose,
        department_name=dept.name if dept else complaint.category,
    )
    result = await trigger_outbound_call(
        recipient_phone_number=target_phone,
        user_data=user_data,
    )
    execution_id = _extract_execution_id(db, result)
    db.add(
        CallLog(
            execution_id=execution_id,
            complaint_id=complaint.id,
            direction="outbound",
            language=complaint.language,
            transcript=None,
            outcome="citizen_callback_initiated" if result.get("ok") else "citizen_callback_simulated",
            created_at=utcnow(),
        )
    )
    return result


async def run_daily_department_checkins(db: Session, *, force: bool = False) -> Dict[str, Any]:
    """Checks all active department-assigned complaints and triggers daily follow-up calls."""
    now = utcnow()
    cutoff = now - timedelta(hours=24)
    candidates: List[Complaint] = (
        db.query(Complaint)
        .filter(Complaint.status.in_(ACTIVE_DEPT_STATUSES))
        .all()
    )

    checked: List[Dict[str, Any]] = []
    skipped = 0
    for complaint in candidates:
        last_checked = _as_aware_utc(complaint.last_dept_checkin_at)
        if not force and last_checked is not None and last_checked > cutoff:
            skipped += 1
            continue
        res = await dispatch_to_department(
            db,
            complaint,
            call_purpose="department_daily_checkin",
            force=True,
        )
        checked.append(res)

    return {
        "ok": True,
        "checked_count": len(checked),
        "skipped_count": skipped,
        "results": checked,
    }
