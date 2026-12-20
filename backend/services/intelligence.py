import re
from collections import Counter
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

from sqlalchemy import func
from sqlalchemy.orm import Session

from models import CallLog, Complaint, Department, StatusHistory

VALID_CATEGORIES = ("Water Supply", "Sanitation", "Roads", "Streetlights")
VALID_SEVERITIES = ("Low", "Medium", "High", "Critical")
CLOSED_STATUSES = ("Verified", "Closed", "Completed")

CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "Water Supply": [
        "water", "pipe", "leak", "leakage", "tap", "drinking", "supply", "borewell", "flood", "flooded",
        "paani", "pani", "nal", "pipeline", "neeru", "neellu", "thanni", "thanir", "తాగునీరు", "నీరు", "పైపు",
        "पानी", "पाइप", "लीक", "தண்ணீர்",
    ],
    "Sanitation": [
        "garbage", "trash", "waste", "sanitation", "drain", "drainage", "sewage", "smell", "dirty", "bin",
        "kachra", "ganda", "naali", "nala", "chetha", "kuppai", "చెత్త", "డ్రైనేజీ", "कचरा", "नाली", "குப்பை",
    ],
    "Roads": [
        "road", "pothole", "manhole", "footpath", "sidewalk", "street", "bridge", "asphalt", "skid", "accident",
        "sadak", "gadda", "roadu", "rasta", "రోడ్డు", "గుంత", "सड़क", "गड्ढा", "சாலை",
    ],
    "Streetlights": [
        "light", "streetlight", "lamp", "pole", "bulb", "dark", "flicker", "flickering", "outage", "electric",
        "bijli", "batti", "deepam", "velugu", "లైట్", "వీధిదీపం", "बिजली", "लाइट", "விளக்கு",
    ],
}

CRITICAL_KEYWORDS = [
    "accident", "manhole", "open drain", "electrocution", "hospital", "school", "emergency",
    "collapse", "severe", "danger", "dangerous", "skid", "injured", "child", "critical",
]
HIGH_KEYWORDS = [
    "flood", "flooded", "burst", "major", "no water", "overflow", "overflowing",
    "2 days", "3 days", "4 days", "two days", "three days", "week", "urgent", "blocked",
    "outage", "entire", "broken", "leak", "leaking",
]
LOW_KEYWORDS = [
    "flicker", "flickering", "dim", "minor", "small", "paint", "cosmetic",
]

SLA_HOURS_BY_SEVERITY = {
    "Critical": 6,
    "High": 24,
    "Medium": 48,
    "Low": 72,
}

CATEGORY_SHORT_CODE = {
    "Water Supply": "WATER",
    "Sanitation": "SANITATION",
    "Roads": "ROADS",
    "Streetlights": "LIGHTS",
}


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def normalize_language(lang: Optional[str]) -> str:
    if not lang:
        return "en"
    code = lang.strip().lower().split("-")[0]
    return code if code in ("en", "hi", "te", "ta", "kn") else "en"


def normalize_ward(ward: Optional[str]) -> str:
    if not ward or not ward.strip():
        return "Koramangala"
    cleaned = ward.strip()
    if re.fullmatch(r"(?:ward\s*)?\d+", cleaned, flags=re.IGNORECASE):
        match = re.search(r"\d+", cleaned)
        if match:
            return f"Ward {int(match.group(0))}"
    return cleaned


def classify_category(description: str, hint: Optional[str] = None) -> str:
    if hint:
        hint_lower = hint.strip().lower()
        for cat in VALID_CATEGORIES:
            if cat.lower() == hint_lower or hint_lower in cat.lower():
                return cat

    text = description.lower()
    scores: Dict[str, int] = {cat: 0 for cat in VALID_CATEGORIES}
    for cat, keywords in CATEGORY_KEYWORDS.items():
        for kw in keywords:
            if kw in text:
                scores[cat] += 1

    best_cat, best_score = max(scores.items(), key=lambda item: item[1])
    if best_score > 0:
        return best_cat
    return "Sanitation"


def score_severity(description: str, hint: Optional[str] = None) -> str:
    if hint:
        hint_lower = hint.strip().lower()
        for sev in VALID_SEVERITIES:
            if sev.lower() == hint_lower:
                return sev

    text = description.lower()
    if any(kw in text for kw in CRITICAL_KEYWORDS):
        return "Critical"
    if any(kw in text for kw in HIGH_KEYWORDS):
        return "High"
    if any(kw in text for kw in LOW_KEYWORDS):
        return "Low"
    return "Medium"


def compute_sla_deadline(severity: str, now: Optional[datetime] = None) -> datetime:
    base = now or utcnow()
    hours = SLA_HOURS_BY_SEVERITY.get(severity, 48)
    return base + timedelta(hours=hours)


def find_department(db: Session, category: str, ward: str) -> Optional[Department]:
    exact = (
        db.query(Department)
        .filter(func.lower(Department.name) == category.lower(), func.lower(Department.ward) == ward.lower())
        .first()
    )
    if exact:
        return exact
    return db.query(Department).filter(func.lower(Department.name) == category.lower()).first()


def find_duplicate_group(
    db: Session,
    category: str,
    ward: str,
    window_hours: int = 48,
) -> Tuple[Optional[str], int]:
    """Check open complaints in same ward + category within the time window."""
    cutoff = utcnow() - timedelta(hours=window_hours)
    existing = (
        db.query(Complaint)
        .filter(
            func.lower(Complaint.category) == category.lower(),
            func.lower(Complaint.ward) == ward.lower(),
            Complaint.status.notin_(CLOSED_STATUSES),
            Complaint.created_at >= cutoff,
        )
        .order_by(Complaint.created_at.asc())
        .all()
    )
    if not existing:
        return None, 0

    # Reuse existing incident group ID or create a stable incident ID
    ward_num = re.search(r"\d+", ward)
    ward_tag = f"W{int(ward_num.group(0)):02d}" if ward_num else re.sub(r"[^A-Z0-9]", "", ward.upper())[:6]
    cat_tag = CATEGORY_SHORT_CODE.get(category, "ISSUE")
    group_id = next((c.duplicate_group_id for c in existing if c.duplicate_group_id), None) or f"INC-{ward_tag}-{cat_tag}"

    # Backfill earlier open complaints in the cluster if they didn't have group_id yet
    for item in existing:
        if not item.duplicate_group_id:
            item.duplicate_group_id = group_id

    return group_id, len(existing)


def generate_complaint_id(db: Session) -> str:
    year = utcnow().year
    prefix = f"JSA-{year}-"
    existing_ids = [
        row[0]
        for row in db.query(Complaint.id).filter(Complaint.id.like(f"{prefix}%")).all()
    ]
    max_seq = 0
    for cid in existing_ids:
        tail = cid.replace(prefix, "")
        if tail.isdigit():
            max_seq = max(max_seq, int(tail))
    return f"{prefix}{max_seq + 1:03d}"


def create_complaint_record(
    db: Session,
    *,
    citizen_name: str,
    phone: str,
    language: str,
    description: str,
    ward: str,
    area: Optional[str] = None,
    landmark: Optional[str] = None,
    category: Optional[str] = None,
    severity: Optional[str] = None,
    source_remark: str = "Complaint registered via JanSahayak AI.",
    execution_id: Optional[str] = None,
    transcript: Optional[str] = None,
    recording_url: Optional[str] = None,
    direction: str = "inbound",
    outcome: str = "registered",
) -> Tuple[Complaint, int]:
    now = utcnow()
    norm_lang = normalize_language(language)
    norm_ward = normalize_ward(ward)
    clean_area = area.strip() if area and area.strip() else None
    clean_landmark = landmark.strip() if landmark and landmark.strip() else None
    resolved_category = classify_category(description, category)
    resolved_severity = score_severity(description, severity)
    department = find_department(db, resolved_category, norm_ward)
    duplicate_group_id, duplicate_count = find_duplicate_group(db, resolved_category, norm_ward)
    inflow_count = duplicate_count + 1
    complaint_id = generate_complaint_id(db)

    complaint = Complaint(
        id=complaint_id,
        citizen_name=(citizen_name or "Anonymous Citizen").strip(),
        phone=(phone or "+910000000000").strip(),
        language=norm_lang,
        category=resolved_category,
        description=description.strip(),
        ward=norm_ward,
        area=clean_area,
        landmark=clean_landmark,
        severity=resolved_severity,
        status="Open",
        department_id=department.id if department else None,
        duplicate_group_id=duplicate_group_id,
        inflow_count=inflow_count,
        sla_deadline=compute_sla_deadline(resolved_severity, now),
        escalation_level=0,
        citizen_verified=False,
        created_at=now,
    )
    db.add(complaint)

    # Keep inflow_count synchronized across open complaints in the same duplicate cluster
    if duplicate_group_id:
        db.query(Complaint).filter(
            Complaint.duplicate_group_id == duplicate_group_id,
            Complaint.status.notin_(CLOSED_STATUSES),
        ).update({"inflow_count": inflow_count}, synchronize_session=False)

    dup_note = (
        f" Linked to duplicate incident {duplicate_group_id} ({duplicate_count} existing report(s))."
        if duplicate_group_id
        else ""
    )
    dept_note = f" Routed to {department.name}." if department else ""

    db.add(
        StatusHistory(
            complaint_id=complaint_id,
            old_status=None,
            new_status="Open",
            remarks=f"{source_remark}{dept_note}{dup_note}",
            timestamp=now,
        )
    )

    if execution_id or transcript or recording_url:
        db.add(
            CallLog(
                execution_id=execution_id,
                complaint_id=complaint_id,
                direction=direction,
                language=norm_lang,
                transcript=transcript,
                recording_url=recording_url,
                outcome=outcome,
                created_at=now,
            )
        )

    db.commit()
    db.refresh(complaint)
    return complaint, duplicate_count


def _as_aware_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def build_analytics_summary(db: Session) -> dict:
    complaints = db.query(Complaint).all()
    now = utcnow()

    total = len(complaints)
    resolved = sum(1 for c in complaints if c.status in CLOSED_STATUSES)
    pending = total - resolved
    high_priority = sum(
        1 for c in complaints if c.severity in ("High", "Critical") and c.status not in CLOSED_STATUSES
    )

    by_category = dict(Counter(c.category for c in complaints))
    by_ward = dict(Counter(c.ward for c in complaints))

    insights: List[str] = []

    # Duplicate incident insights
    dup_groups: Dict[str, List[Complaint]] = {}
    for c in complaints:
        if c.duplicate_group_id and c.status not in CLOSED_STATUSES:
            dup_groups.setdefault(c.duplicate_group_id, []).append(c)

    for group_id, items in sorted(dup_groups.items(), key=lambda kv: len(kv[1]), reverse=True):
        if len(items) >= 2:
            insights.append(
                f"{len(items)} {items[0].category} complaints in {items[0].ward} are linked to incident {group_id}."
            )

    # SLA breach insights
    breached = [
        c for c in complaints
        if c.status not in CLOSED_STATUSES and _as_aware_utc(c.sla_deadline) is not None and _as_aware_utc(c.sla_deadline) < now
    ]
    if breached:
        insights.append(
            f"{len(breached)} open complaint(s) have exceeded their SLA deadline and require escalation."
        )

    # Escalated / reopened insights
    reopened = sum(1 for c in complaints if c.status == "Reopened")
    if reopened:
        insights.append(
            f"{reopened} complaint(s) were reopened after citizen verification calls reported issues unresolved."
        )

    # Top open category recommendation
    open_by_cat = Counter(c.category for c in complaints if c.status not in CLOSED_STATUSES)
    if open_by_cat:
        top_cat, top_count = open_by_cat.most_common(1)[0]
        insights.append(f"Consider prioritizing the {top_cat} Department ({top_count} open case(s)).")

    return {
        "total": total,
        "resolved": resolved,
        "pending": pending,
        "high_priority": high_priority,
        "by_category": by_category,
        "by_ward": by_ward,
        "ai_insights": insights,
    }
