import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from database import Base, SessionLocal, engine
import models  # noqa: F401 - ensure SQLAlchemy registers all tables
from routers.bolna import router as bolna_router
from routers.complaints import router as complaints_router
from services.dispatch import run_daily_department_checkins


def _ensure_sqlite_migrations() -> None:
    """Safely add new columns to existing SQLite tables without losing seeded data."""
    if not str(engine.url).startswith("sqlite"):
        return
    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(complaints)")).fetchall()}
        migrations = {
            "rating": "ALTER TABLE complaints ADD COLUMN rating INTEGER",
            "area": "ALTER TABLE complaints ADD COLUMN area VARCHAR(150)",
            "landmark": "ALTER TABLE complaints ADD COLUMN landmark VARCHAR(150)",
            "inflow_count": "ALTER TABLE complaints ADD COLUMN inflow_count INTEGER NOT NULL DEFAULT 1",
            "last_dept_checkin_at": "ALTER TABLE complaints ADD COLUMN last_dept_checkin_at DATETIME",
        }
        for col_name, ddl in migrations.items():
            if col_name not in cols:
                conn.execute(text(ddl))
        # Migrate legacy generic ward names to Bengaluru areas
        ward_to_area = {
            "Ward 12": ("Koramangala", "Near Sony World Signal"),
            "Ward 8": ("Indiranagar", "Near 100 Feet Road Metro"),
            "Ward 5": ("BTM Layout", "Near BTM Water Tank"),
            "Ward 3": ("Jayanagar", "Near 4th Block Complex"),
        }
        for old_ward, (new_area, default_landmark) in ward_to_area.items():
            conn.execute(
                text(
                    "UPDATE complaints SET ward = :area, area = COALESCE(area, :area), "
                    "landmark = COALESCE(landmark, :landmark) WHERE ward = :old_ward"
                ),
                {"area": new_area, "landmark": default_landmark, "old_ward": old_ward},
            )
        conn.execute(
            text(
                "UPDATE departments SET ward = CASE ward "
                "WHEN 'Ward 12' THEN 'Koramangala' "
                "WHEN 'Ward 8' THEN 'Indiranagar' "
                "WHEN 'Ward 5' THEN 'BTM Layout' "
                "WHEN 'Ward 3' THEN 'Jayanagar' "
                "ELSE ward END"
            )
        )


async def _daily_checkin_loop() -> None:
    """Periodically triggers daily department check-in calls every 24 hours."""
    while True:
        await asyncio.sleep(24 * 60 * 60)
        db = SessionLocal()
        try:
            await run_daily_department_checkins(db, force=False)
        except Exception:
            pass
        finally:
            db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_sqlite_migrations()
    task = asyncio.create_task(_daily_checkin_loop())
    try:
        yield
    finally:
        task.cancel()


app = FastAPI(title="JanSahayak AI API", version="1.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(complaints_router)
app.include_router(bolna_router)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "jansahayak-ai-backend"}
