"""
Async wrapper around Google Places API (Nearby Search + Place Details).
Handles pagination, rate limiting, and retries.
"""
import asyncio
import logging
from typing import Optional

import aiohttp

logger = logging.getLogger(__name__)

NEARBY_URL = "https://maps.googleapis.com/maps/api/place/nearbysearch/json"
DETAILS_URL = "https://maps.googleapis.com/maps/api/place/details/json"

DETAILS_FIELDS = "place_id,name,formatted_phone_number,international_phone_number,formatted_address,website"

# Concurrency limits
_nearby_sem = asyncio.Semaphore(5)
_details_sem = asyncio.Semaphore(10)

MAX_RETRIES = 3
RETRY_BASE_DELAY = 2.0  # seconds


async def _get(session: aiohttp.ClientSession, url: str, params: dict) -> dict:
    """GET with exponential-backoff retry on OVER_QUERY_LIMIT."""
    for attempt in range(MAX_RETRIES):
        async with session.get(url, params=params) as resp:
            data = await resp.json()
        status = data.get("status", "")
        if status == "OVER_QUERY_LIMIT":
            delay = RETRY_BASE_DELAY * (2 ** attempt)
            logger.warning("OVER_QUERY_LIMIT — waiting %.1fs (attempt %d)", delay, attempt + 1)
            await asyncio.sleep(delay)
            continue
        if status == "REQUEST_DENIED":
            raise PermissionError(f"Google Places API key denied: {data.get('error_message', '')}")
        return data
    return {"status": "OVER_QUERY_LIMIT", "results": []}


async def nearby_search_page(
    session: aiohttp.ClientSession,
    api_key: str,
    lat: float,
    lng: float,
    radius: int,
    place_type: str,
    page_token: Optional[str] = None,
) -> dict:
    """Fetch one page of Nearby Search results."""
    async with _nearby_sem:
        if page_token:
            # When using a page token, only key + pagetoken are valid params
            params = {"key": api_key, "pagetoken": page_token}
        else:
            params = {
                "key": api_key,
                "location": f"{lat},{lng}",
                "radius": radius,
                "type": place_type,
            }
        return await _get(session, NEARBY_URL, params)


async def place_details(
    session: aiohttp.ClientSession,
    api_key: str,
    place_id: str,
) -> Optional[dict]:
    """Fetch Place Details for a single place_id. Returns None on error."""
    async with _details_sem:
        params = {
            "key": api_key,
            "place_id": place_id,
            "fields": DETAILS_FIELDS,
        }
        try:
            data = await _get(session, DETAILS_URL, params)
            if data.get("status") == "OK":
                return data.get("result", {})
        except Exception as exc:
            logger.error("Details fetch failed for %s: %s", place_id, exc)
        return None


async def fetch_all_pages(
    session: aiohttp.ClientSession,
    api_key: str,
    lat: float,
    lng: float,
    radius: int,
    place_type: str,
) -> list[dict]:
    """Fetch up to 3 pages (60 results) for a given type+area combo."""
    results = []
    page_token = None
    for page_num in range(3):
        if page_num > 0 and page_token:
            # Google requires a short delay before the token is valid
            await asyncio.sleep(2.1)
        data = await nearby_search_page(session, api_key, lat, lng, radius, place_type, page_token)
        page_results = data.get("results", [])
        results.extend(page_results)
        page_token = data.get("next_page_token")
        if not page_token:
            break
    return results
