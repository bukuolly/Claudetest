from typing import List

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from config import settings
from database import get_db, AsyncSessionLocal
from models import ScanJob
from schemas import ScanJobOut, ScanStartResponse
from services.scanner_service import run_scan

router = APIRouter(prefix="/api/scanner", tags=["scanner"])


@router.post("/start", response_model=ScanStartResponse)
async def start_scan(
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    if not settings.google_places_api_key:
        raise HTTPException(
            status_code=400,
            detail="GOOGLE_PLACES_API_KEY is not configured. Add it to your .env file.",
        )

    # Check if a scan is already running
    result = await db.execute(
        select(ScanJob).where(ScanJob.status == "running").limit(1)
    )
    if result.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="A scan is already running.")

    job = ScanJob()
    db.add(job)
    await db.commit()
    await db.refresh(job)

    background_tasks.add_task(run_scan, job.id, settings.google_places_api_key)

    return ScanStartResponse(job_id=job.id, message="Scan started")


@router.get("/status", response_model=ScanJobOut | None)
async def scan_status(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ScanJob).order_by(desc(ScanJob.id)).limit(1)
    )
    job = result.scalar_one_or_none()
    if not job:
        return None
    return ScanJobOut.model_validate(job)


@router.get("/jobs", response_model=List[ScanJobOut])
async def list_jobs(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ScanJob).order_by(desc(ScanJob.id)).limit(50)
    )
    return [ScanJobOut.model_validate(j) for j in result.scalars().all()]
