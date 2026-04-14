from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Business
from schemas import STATUS_LABELS, StatsResponse

router = APIRouter(prefix="/api/meta", tags=["meta"])


@router.get("/categories")
async def get_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Business.category)
        .where(Business.category.isnot(None))
        .distinct()
        .order_by(Business.category)
    )
    return [r[0] for r in result.all()]


@router.get("/areas")
async def get_areas(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Business.area)
        .where(Business.area.isnot(None))
        .distinct()
        .order_by(Business.area)
    )
    return [r[0] for r in result.all()]


@router.get("/stats", response_model=StatsResponse)
async def get_stats(db: AsyncSession = Depends(get_db)):
    total_result = await db.execute(select(func.count(Business.id)))
    total = total_result.scalar_one()

    status_result = await db.execute(
        select(Business.status, func.count(Business.id))
        .group_by(Business.status)
    )
    by_status = {}
    for status, count in status_result.all():
        label = STATUS_LABELS.get(status, status)
        by_status[status] = {"label": label, "count": count}

    # Ensure all statuses appear even if count is 0
    for key, label in STATUS_LABELS.items():
        if key not in by_status:
            by_status[key] = {"label": label, "count": 0}

    return StatsResponse(total=total, by_status=by_status)


@router.get("/status-labels")
async def get_status_labels():
    return STATUS_LABELS
