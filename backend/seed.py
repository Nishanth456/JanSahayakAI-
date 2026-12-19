from datetime import datetime, timedelta, timezone

from database import Base, SessionLocal, engine
from models import CallLog, Complaint, Department, StatusHistory


def seed_database() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(Department).count() > 0 or db.query(Complaint).count() > 0:
            print("Database already seeded. Skipping.")
            return

        now = datetime.now(timezone.utc)

        departments = [
            Department(name="Water Supply", ward="Ward 12", contact_number="+919000001001"),
            Department(name="Sanitation", ward="Ward 8", contact_number="+919000001002"),
            Department(name="Roads", ward="Ward 5", contact_number="+919000001003"),
            Department(name="Streetlights", ward="Ward 3", contact_number="+919000001004"),
        ]
        db.add_all(departments)
        db.flush()

        dept_map = {dept.name: dept.id for dept in departments}

        sample_complaints = [
            {
                "id": "JSA-2026-001",
                "citizen_name": "Ramesh Kumar",
                "phone": "+919876543210",
                "language": "te",
                "category": "Water Supply",
                "description": "Drinking water pipe leaking near Ward 12 Main Road for 2 days. Road is flooded.",
                "ward": "Ward 12",
                "severity": "High",
                "status": "In Progress",
                "department_id": dept_map["Water Supply"],
                "duplicate_group_id": "INC-W12-WATER",
                "sla_deadline": now + timedelta(hours=10),
                "escalation_level": 0,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=14),
            },
            {
                "id": "JSA-2026-002",
                "citizen_name": "Lakshmi Devi",
                "phone": "+919876543211",
                "language": "te",
                "category": "Water Supply",
                "description": "Major water pipeline leakage flooding the junction opposite Gandhi Park in Ward 12.",
                "ward": "Ward 12",
                "severity": "High",
                "status": "Open",
                "department_id": dept_map["Water Supply"],
                "duplicate_group_id": "INC-W12-WATER",
                "sla_deadline": now + timedelta(hours=18),
                "escalation_level": 0,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=6),
            },
            {
                "id": "JSA-2026-003",
                "citizen_name": "Priya Sharma",
                "phone": "+919876543212",
                "language": "hi",
                "category": "Sanitation",
                "description": "Overflowing garbage bin near Ward 8 market entrance causing foul smell.",
                "ward": "Ward 8",
                "severity": "Medium",
                "status": "Open",
                "department_id": dept_map["Sanitation"],
                "duplicate_group_id": "INC-W08-SANITATION",
                "sla_deadline": now + timedelta(hours=36),
                "escalation_level": 0,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=12),
            },
            {
                "id": "JSA-2026-004",
                "citizen_name": "Suresh Nair",
                "phone": "+919876543213",
                "language": "en",
                "category": "Roads",
                "description": "Deep pothole near Ward 5 bus stop caused two bike skids this morning.",
                "ward": "Ward 5",
                "severity": "Critical",
                "status": "Escalated",
                "department_id": dept_map["Roads"],
                "duplicate_group_id": None,
                "sla_deadline": now - timedelta(hours=3),
                "escalation_level": 1,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=27),
            },
            {
                "id": "JSA-2026-005",
                "citizen_name": "Karthik Reddy",
                "phone": "+919876543214",
                "language": "ta",
                "category": "Streetlights",
                "description": "Three streetlights non-functional on Temple Street in Ward 3.",
                "ward": "Ward 3",
                "severity": "Low",
                "status": "Verified",
                "department_id": dept_map["Streetlights"],
                "duplicate_group_id": None,
                "sla_deadline": now + timedelta(hours=40),
                "escalation_level": 0,
                "citizen_verified": True,
                "resolution_feedback": "Lights are working properly now. Thank you.",
                "created_at": now - timedelta(days=2),
            },
            {
                "id": "JSA-2026-006",
                "citizen_name": "Anita Verma",
                "phone": "+919876543215",
                "language": "hi",
                "category": "Sanitation",
                "description": "Drainage blockage behind Ward 8 community hall overflowing after rain.",
                "ward": "Ward 8",
                "severity": "High",
                "status": "Resolved - Pending Verification",
                "department_id": dept_map["Sanitation"],
                "duplicate_group_id": "INC-W08-SANITATION",
                "sla_deadline": now + timedelta(hours=6),
                "escalation_level": 0,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=20),
            },
            {
                "id": "JSA-2026-007",
                "citizen_name": "Arjun Rao",
                "phone": "+919876543216",
                "language": "en",
                "category": "Water Supply",
                "description": "Low drinking water pressure in Ward 3 residential blocks since yesterday.",
                "ward": "Ward 3",
                "severity": "Medium",
                "status": "In Progress",
                "department_id": dept_map["Water Supply"],
                "duplicate_group_id": None,
                "sla_deadline": now + timedelta(hours=30),
                "escalation_level": 0,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=18),
            },
            {
                "id": "JSA-2026-008",
                "citizen_name": "Meena Kumari",
                "phone": "+919876543217",
                "language": "hi",
                "category": "Roads",
                "description": "Broken sidewalk tiles near Ward 12 primary school creating tripping hazard.",
                "ward": "Ward 12",
                "severity": "Medium",
                "status": "Open",
                "department_id": dept_map["Roads"],
                "duplicate_group_id": None,
                "sla_deadline": now + timedelta(hours=44),
                "escalation_level": 0,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=4),
            },
            {
                "id": "JSA-2026-009",
                "citizen_name": "Vikram Patel",
                "phone": "+919876543218",
                "language": "en",
                "category": "Streetlights",
                "description": "Flickering lamp post near Ward 5 park gate.",
                "ward": "Ward 5",
                "severity": "Low",
                "status": "Verified",
                "department_id": dept_map["Streetlights"],
                "duplicate_group_id": None,
                "sla_deadline": now + timedelta(hours=24),
                "escalation_level": 0,
                "citizen_verified": True,
                "resolution_feedback": "Fixed within a day.",
                "created_at": now - timedelta(days=3),
            },
            {
                "id": "JSA-2026-010",
                "citizen_name": "Deepa Krishnan",
                "phone": "+919876543219",
                "language": "ta",
                "category": "Sanitation",
                "description": "Missed garbage collection for 3 consecutive days in Ward 5 Lane 4.",
                "ward": "Ward 5",
                "severity": "Medium",
                "status": "Reopened",
                "department_id": dept_map["Sanitation"],
                "duplicate_group_id": None,
                "sla_deadline": now - timedelta(hours=1),
                "escalation_level": 1,
                "citizen_verified": False,
                "resolution_feedback": "Citizen reported garbage still not collected during outbound verification.",
                "created_at": now - timedelta(days=2, hours=4),
            },
            {
                "id": "JSA-2026-011",
                "citizen_name": "Farhan Ali",
                "phone": "+919876543220",
                "language": "hi",
                "category": "Roads",
                "description": "Uncovered manhole near Ward 8 railway crossing. Urgent safety hazard.",
                "ward": "Ward 8",
                "severity": "Critical",
                "status": "In Progress",
                "department_id": dept_map["Roads"],
                "duplicate_group_id": None,
                "sla_deadline": now + timedelta(hours=2),
                "escalation_level": 1,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=4),
            },
            {
                "id": "JSA-2026-012",
                "citizen_name": "Savitri Bai",
                "phone": "+919876543221",
                "language": "te",
                "category": "Streetlights",
                "description": "Streetlight outage across entire Ward 12 cross road since last night.",
                "ward": "Ward 12",
                "severity": "High",
                "status": "Open",
                "department_id": dept_map["Streetlights"],
                "duplicate_group_id": None,
                "sla_deadline": now + timedelta(hours=16),
                "escalation_level": 0,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=8),
            },
        ]

        for item in sample_complaints:
            complaint = Complaint(**item)
            db.add(complaint)
            db.add(
                StatusHistory(
                    complaint_id=item["id"],
                    old_status=None,
                    new_status="Open",
                    remarks="Complaint registered via JanSahayak AI.",
                    timestamp=item["created_at"],
                )
            )
            if item["status"] != "Open":
                db.add(
                    StatusHistory(
                        complaint_id=item["id"],
                        old_status="Open",
                        new_status=item["status"],
                        remarks=item.get("resolution_feedback")
                        or f"Status updated to {item['status']}.",
                        timestamp=item["created_at"] + timedelta(hours=2),
                    )
                )

        # Sample call logs for demo detail drawer
        db.add_all(
            [
                CallLog(
                    execution_id="seed-exec-001",
                    complaint_id="JSA-2026-001",
                    direction="inbound",
                    language="te",
                    transcript=(
                        "Agent: నమస్కారం! జనసహాయక్ AI కు స్వాగతం. మీ సమస్య ఏమిటి?\n"
                        "Customer: మా వార్డు 12 లో రెండు రోజులుగా తాగునీటి పైపు లీక్ అవుతోంది. రోడ్డు మొత్తం నీటితో నిండిపోయింది.\n"
                        "Agent: మీ ఫిర్యాదు నమోదు చేయబడింది. ఫిర్యాదు ID: JSA-2026-001."
                    ),
                    outcome="registered",
                    created_at=now - timedelta(hours=14),
                ),
                CallLog(
                    execution_id="seed-exec-010",
                    complaint_id="JSA-2026-010",
                    direction="outbound",
                    language="ta",
                    transcript=(
                        "Agent: வணக்கம் தீபா. உங்கள் குப்பை சேகரிப்பு புகார் JSA-2026-010 சரிசெய்யப்பட்டதா?\n"
                        "Customer: இல்லை, இன்னும் குப்பை எடுக்கவில்லை.\n"
                        "Agent: மன்னிக்கவும். உங்கள் புகாரை மீண்டும் திறந்து மேலதிகாரிக்கு அனுப்புகிறேன்."
                    ),
                    outcome="reopened",
                    created_at=now - timedelta(hours=5),
                ),
            ]
        )

        db.commit()
        # No-op check keeping seed compatible with rating column
        print("Seeded 4 departments, 12 complaints, status history, and sample call logs.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
