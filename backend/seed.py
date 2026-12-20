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
            Department(name="Water Supply", ward="Koramangala", contact_number="+919000001001"),
            Department(name="Sanitation", ward="Indiranagar", contact_number="+919000001002"),
            Department(name="Roads", ward="BTM Layout", contact_number="+919000001003"),
            Department(name="Streetlights", ward="Jayanagar", contact_number="+919000001004"),
        ]
        db.add_all(departments)
        db.flush()

        dept_map = {dept.name: dept.id for dept in departments}

        sample_complaints = [
            {
                "id": "JSA-2026-001",
                "citizen_name": "Ramesh Kumar",
                "phone": "+919876543210",
                "language": "kn",
                "category": "Water Supply",
                "description": "Drinking water pipe leaking near Koramangala 4th Block for 2 days. Road is flooded.",
                "ward": "Koramangala",
                "area": "Koramangala 4th Block",
                "landmark": "Near Sony World Signal",
                "severity": "High",
                "status": "In Progress",
                "department_id": dept_map["Water Supply"],
                "duplicate_group_id": "INC-KOR-WATER",
                "inflow_count": 3,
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
                "description": "Major water pipeline leakage flooding the junction opposite Forum Mall in Koramangala.",
                "ward": "Koramangala",
                "area": "Koramangala 7th Block",
                "landmark": "Opposite Nexus Forum Mall",
                "severity": "High",
                "status": "Department Informed",
                "department_id": dept_map["Water Supply"],
                "duplicate_group_id": "INC-KOR-WATER",
                "inflow_count": 3,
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
                "description": "Overflowing garbage bin near Indiranagar 100 Feet Road causing foul smell.",
                "ward": "Indiranagar",
                "area": "HAL 2nd Stage, Indiranagar",
                "landmark": "Near 100 Feet Road Metro Pillar 42",
                "severity": "Medium",
                "status": "Open",
                "department_id": dept_map["Sanitation"],
                "duplicate_group_id": "INC-IND-SANITATION",
                "inflow_count": 2,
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
                "description": "Deep pothole near BTM Layout 2nd Stage bus stop caused two bike skids this morning.",
                "ward": "BTM Layout",
                "area": "16th Main, BTM 2nd Stage",
                "landmark": "Near BTM Water Tank",
                "severity": "Critical",
                "status": "Escalated",
                "department_id": dept_map["Roads"],
                "duplicate_group_id": None,
                "inflow_count": 4,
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
                "description": "Three streetlights non-functional on Temple Street in Jayanagar 4th Block.",
                "ward": "Jayanagar",
                "area": "Jayanagar 4th Block",
                "landmark": "Near Cool Joint",
                "severity": "Low",
                "status": "Verified",
                "department_id": dept_map["Streetlights"],
                "duplicate_group_id": None,
                "inflow_count": 1,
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
                "description": "Drainage blockage behind Whitefield ITPL Main Road overflowing after rain.",
                "ward": "Whitefield",
                "area": "Whitefield Main Road",
                "landmark": "Near ITPL Main Gate",
                "severity": "High",
                "status": "In Progress",
                "department_id": dept_map["Sanitation"],
                "duplicate_group_id": "INC-WFD-SANITATION",
                "inflow_count": 2,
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
                "description": "Low drinking water pressure in HSR Layout Sector 2 residential blocks since yesterday.",
                "ward": "HSR Layout",
                "area": "HSR Layout Sector 2",
                "landmark": "Near BDA Complex",
                "severity": "Medium",
                "status": "In Progress",
                "department_id": dept_map["Water Supply"],
                "duplicate_group_id": None,
                "inflow_count": 1,
                "sla_deadline": now + timedelta(hours=30),
                "escalation_level": 0,
                "citizen_verified": False,
                "created_at": now - timedelta(hours=18),
            },
            {
                "id": "JSA-2026-008",
                "citizen_name": "Meena Kumari",
                "phone": "+919876543217",
                "language": "kn",
                "category": "Roads",
                "description": "Broken sidewalk tiles near Malleshwaram 8th Cross creating tripping hazard.",
                "ward": "Malleshwaram",
                "area": "Malleshwaram 8th Cross",
                "landmark": "Near Mantri Square",
                "severity": "Medium",
                "status": "Open",
                "department_id": dept_map["Roads"],
                "duplicate_group_id": None,
                "inflow_count": 2,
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
                "description": "Flickering lamp post near Electronic City Phase 1 toll gate.",
                "ward": "Electronic City",
                "area": "Electronic City Phase 1",
                "landmark": "Near Infosys Gate 1",
                "severity": "Low",
                "status": "Completed",
                "department_id": dept_map["Streetlights"],
                "duplicate_group_id": None,
                "inflow_count": 1,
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
                "description": "Missed garbage collection for 3 consecutive days near Marathahalli Bridge.",
                "ward": "Marathahalli",
                "area": "Marathahalli Outer Ring Road",
                "landmark": "Near Kalamandir",
                "severity": "Medium",
                "status": "Reopened",
                "department_id": dept_map["Sanitation"],
                "duplicate_group_id": None,
                "inflow_count": 3,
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
                "description": "Uncovered manhole near Hebbal Flyover service road. Urgent safety hazard.",
                "ward": "Hebbal",
                "area": "Hebbal Ring Road",
                "landmark": "Near Esteem Mall",
                "severity": "Critical",
                "status": "Department Informed",
                "department_id": dept_map["Roads"],
                "duplicate_group_id": None,
                "inflow_count": 2,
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
                "description": "Streetlight outage across entire Whitefield Hope Farm Junction since last night.",
                "ward": "Whitefield",
                "area": "Hope Farm Junction, Whitefield",
                "landmark": "Near Hope Farm Signal",
                "severity": "High",
                "status": "Open",
                "department_id": dept_map["Streetlights"],
                "duplicate_group_id": None,
                "inflow_count": 2,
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

        db.add_all(
            [
                CallLog(
                    execution_id="seed-exec-001",
                    complaint_id="JSA-2026-001",
                    direction="inbound",
                    language="kn",
                    transcript=(
                        "Agent: ನಮಸ್ಕಾರ! ಜನಸಹಾಯಕ್ AI ಗೆ ಸ್ವಾಗತ. ನಿಮ್ಮ ಸಮಸ್ಯೆ ಏನು?\n"
                        "Customer: ಕೋರಮಂಗಲ 4ನೇ ಬ್ಲಾಕ್‌ನಲ್ಲಿ ಎರಡು ದಿನಗಳಿಂದ ಕುಡಿಯುವ ನೀರಿನ ಪೈಪ್ ಸೋರುತ್ತಿದೆ.\n"
                        "Agent: ನಿಮ್ಮ ದೂರು ದಾಖಲಾಗಿದೆ. ದೂರು ID: JSA-2026-001."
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
                        "Agent: வணக்கம் தீபா. மாரத்தஹள்ளி குப்பை சேகரிப்பு புகார் JSA-2026-010 சரிசெய்யப்பட்டதா?\n"
                        "Customer: இல்லை, இன்னும் குப்பை எடுக்கவில்லை.\n"
                        "Agent: மன்னிக்கவும். உங்கள் புகாரை மீண்டும் திறந்து மேலதிகாரிக்கு அனுப்புகிறேன்."
                    ),
                    outcome="reopened",
                    created_at=now - timedelta(hours=5),
                ),
            ]
        )

        db.commit()
        print("Seeded 4 departments, 12 Bengaluru complaints, status history, and sample call logs.")
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
