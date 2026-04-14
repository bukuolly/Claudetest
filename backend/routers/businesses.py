from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Business
from schemas import BusinessListResponse, BusinessOut, BusinessPatch, STATUS_VALUES

router = APIRouter(prefix="/api/businesses", tags=["businesses"])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


@router.get("", response_model=BusinessListResponse)
async def list_businesses(
    status: Optional[List[str]] = Query(default=None),
    category: Optional[str] = None,
    area: Optional[str] = None,
    search: Optional[str] = None,
    sort: Optional[str] = Query(default="created_at_desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    q = select(Business)

    if status:
        q = q.where(Business.status.in_(status))
    if category:
        q = q.where(Business.category == category)
    if area:
        q = q.where(Business.area == area)
    if search:
        term = f"%{search}%"
        q = q.where(
            Business.name.ilike(term) | Business.address.ilike(term) | Business.phone.ilike(term)
        )

    # Sorting
    sort_map = {
        "callback_at_asc": Business.callback_at.asc(),
        "callback_at_desc": Business.callback_at.desc(),
        "name_asc": Business.name.asc(),
        "created_at_desc": Business.created_at.desc(),
        "created_at_asc": Business.created_at.asc(),
    }
    order = sort_map.get(sort, Business.created_at.desc())
    q = q.order_by(order)

    # Total count
    count_q = select(func.count()).select_from(q.subquery())
    total_result = await db.execute(count_q)
    total = total_result.scalar_one()

    # Paginate
    q = q.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(q)
    items = result.scalars().all()

    return BusinessListResponse(
        items=[BusinessOut.model_validate(b) for b in items],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{business_id}", response_model=BusinessOut)
async def get_business(business_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Business).where(Business.id == business_id))
    b = result.scalar_one_or_none()
    if not b:
        raise HTTPException(status_code=404, detail="Business not found")
    return BusinessOut.model_validate(b)


@router.patch("/{business_id}", response_model=BusinessOut)
async def patch_business(
    business_id: int,
    patch: BusinessPatch,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Business).where(Business.id == business_id))
    b = result.scalar_one_or_none()
    if not b:
        raise HTTPException(status_code=404, detail="Business not found")

    data = patch.model_dump(exclude_unset=True)
    if "status" in data and data["status"] not in STATUS_VALUES:
        raise HTTPException(status_code=422, detail=f"Invalid status: {data['status']}")

    for field, value in data.items():
        setattr(b, field, value)
    b.updated_at = _now()

    await db.commit()
    await db.refresh(b)
    return BusinessOut.model_validate(b)


@router.delete("/{business_id}", status_code=204)
async def delete_business(business_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Business).where(Business.id == business_id))
    b = result.scalar_one_or_none()
    if not b:
        raise HTTPException(status_code=404, detail="Business not found")
    await db.delete(b)
    await db.commit()
