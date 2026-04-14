"""
Orchestrates the full Swansea business scan:
  - 25 place types × 20 sub-areas = up to 500 Nearby Search queries
  - Place Details call per unique place to check for website absence
  - Inserts no-website businesses into the DB
  - Updates ScanJob progress in real time
"""
import asyncio
import logging
from datetime import datetime, timezone

import aiohttp
from sqlalchemy import select, update
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from database import AsyncSessionLocal
from models import Business, ScanJob
from services.places_client import fetch_all_pages, place_details

logger = logging.getLogger(__name__)

RADIUS = 1500  # metres per sub-area

PLACE_TYPES = [
    "restaurant", "cafe", "bakery", "bar", "meal_takeaway",
    "food", "night_club",
    "hair_care", "beauty_salon", "spa", "gym",
    "clothing_store", "shoe_store", "jewelry_store",
    "home_goods_store", "furniture_store", "florist",
    "car_repair", "car_wash", "laundry",
    "electrician", "plumber", "painter",
    "dentist", "physiotherapist",
]

SWANSEA_AREAS = [
    ("City Centre",     51.6214, -3.9436),
    ("Uplands",         51.6270, -3.9600),
    ("Sketty",          51.6180, -4.0130),
    ("Gowerton",        51.6430, -4.0620),
    ("Llansamlet",      51.6420, -3.8820),
    ("Morriston",       51.6620, -3.9300),
    ("Clydach",         51.6860, -3.8990),
    ("Pontarddulais",   51.7150, -4.0490),
    ("Birchgrove",      51.6700, -3.9000),
    ("Manselton",       51.6390, -3.9590),
    ("Fforestfach",     51.6300, -3.9750),
    ("Gendros",         51.6220, -3.9920),
    ("Penlan",          51.6500, -3.9350),
    ("Townhill",        51.6380, -3.9440),
    ("St Thomas",       51.6100, -3.9140),
    ("Swansea Marina",  51.6070, -3.9320),
    ("Mumbles",         51.5690, -3.9760),
    ("Gorseinon",       51.6710, -4.0510),
    ("Pontlliw",        51.6830, -4.0160),
    ("Loughor",         51.6690, -4.0730),
]


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def _update_job(job_id: int, **kwargs):
    async with AsyncSessionLocal() as session:
        await session.execute(
            update(ScanJob).where(ScanJob.id == job_id).values(**kwargs)
        )
        await session.commit()


async def run_scan(job_id: int, api_key: str):
    """Main scan coroutine — runs as a FastAPI background task."""
    total_found = 0
    new_added = 0
    duplicates_skipped = 0

    # Load existing place_ids into memory for fast dedup
    async with AsyncSessionLocal() as session:
        rows = await session.execute(select(Business.place_id))
        seen_place_ids: set[str] = {r[0] for r in rows.all()}

    logger.info("Scan job %d started. %d existing businesses in DB.", job_id, len(seen_place_ids))

    try:
        async with aiohttp.ClientSession() as http:
            for area_name, lat, lng in SWANSEA_AREAS:
                for place_type in PLACE_TYPES:
                    try:
                        page_results = await fetch_all_pages(
                            http, api_key, lat, lng, RADIUS, place_type
                        )
                    except PermissionError as exc:
                        logger.error("API key error: %s", exc)
                        await _update_job(
                            job_id,
                            status="failed",
                            finished_at=_now(),
                            error_message=str(exc),
                            total_found=total_found,
                            new_added=new_added,
                            duplicates_skipped=duplicates_skipped,
                        )
                        return

                    new_ids = [
                        r["place_id"] for r in page_results
                        if r.get("place_id") and r["place_id"] not in seen_place_ids
                    ]
                    total_found += len(page_results)
                    duplicates_skipped += len(page_results) - len(new_ids)

                    # Fetch details concurrently for new place_ids
                    details_tasks = [
                        place_details(http, api_key, pid) for pid in new_ids
                    ]
                    detail_results = await asyncio.gather(*details_tasks, return_exceptions=True)

                    to_insert = []
                    for pid, detail in zip(new_ids, detail_results):
                        seen_place_ids.add(pid)
                        if isinstance(detail, Exception) or detail is None:
                            continue
                        # Skip businesses that already have a website
                        if detail.get("website"):
                            continue
                        # Find matching nearby result for coordinates
                        nearby = next((r for r in page_results if r.get("place_id") == pid), {})
                        geo = nearby.get("geometry", {}).get("location", {})
                        phone = (
                            detail.get("formatted_phone_number")
                            or detail.get("international_phone_number")
                        )
                        to_insert.append({
                            "place_id": pid,
                            "name": detail.get("name") or nearby.get("name", "Unknown"),
                            "phone": phone,
                            "address": detail.get("formatted_address"),
                            "category": place_type,
                            "latitude": geo.get("lat"),
                            "longitude": geo.get("lng"),
                            "area": area_name,
                            "status": "new",
                            "created_at": _now(),
                            "updated_at": _now(),
                        })

                    if to_insert:
                        async with AsyncSessionLocal() as session:
                            stmt = sqlite_insert(Business).values(to_insert)
                            stmt = stmt.on_conflict_do_nothing(index_elements=["place_id"])
                            await session.execute(stmt)
                            await session.commit()
                        new_added += len(to_insert)

                    # Update job progress after each type+area combo
                    await _update_job(
                        job_id,
                        total_found=total_found,
                        new_added=new_added,
                        duplicates_skipped=duplicates_skipped,
                    )

        await _update_job(
            job_id,
            status="completed",
            finished_at=_now(),
            total_found=total_found,
            new_added=new_added,
            duplicates_skipped=duplicates_skipped,
        )
        logger.info(
            "Scan job %d completed. found=%d new=%d dupes=%d",
            job_id, total_found, new_added, duplicates_skipped,
        )

    except Exception as exc:
        logger.exception("Scan job %d failed: %s", job_id, exc)
        await _update_job(
            job_id,
            status="failed",
            finished_at=_now(),
            error_message=str(exc),
            total_found=total_found,
            new_added=new_added,
            duplicates_skipped=duplicates_skipped,
        )
