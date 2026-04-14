from __future__ import annotations
from typing import Optional, List
from pydantic import BaseModel


# ── Business ─────────────────────────────────────────────────────────────────

STATUS_VALUES = [
    "new",
    "not_interested",
    "interested_callback",
    "interested_whatsapp",
    "manager_not_in",
    "scheduled_callback",
]

STATUS_LABELS = {
    "new": "New / Not Contacted",
    "not_interested": "Not Interested",
    "interested_callback": "Interested – Call Back",
    "interested_whatsapp": "Interested – Send WhatsApp",
    "manager_not_in": "Call Back – Manager Not In",
    "scheduled_callback": "Scheduled Callback",
}


class BusinessOut(BaseModel):
    id: int
    place_id: str
    name: str
    phone: Optional[str]
    address: Optional[str]
    category: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    area: Optional[str]
    status: str
    website_built_url: Optional[str]
    callback_at: Optional[str]
    notes: Optional[str]
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


class BusinessPatch(BaseModel):
    status: Optional[str] = None
    website_built_url: Optional[str] = None
    callback_at: Optional[str] = None
    notes: Optional[str] = None


class BusinessListResponse(BaseModel):
    items: List[BusinessOut]
    total: int
    page: int
    page_size: int


# ── ScanJob ───────────────────────────────────────────────────────────────────

class ScanJobOut(BaseModel):
    id: int
    started_at: str
    finished_at: Optional[str]
    status: str
    total_found: int
    new_added: int
    duplicates_skipped: int
    error_message: Optional[str]

    class Config:
        from_attributes = True


class ScanStartResponse(BaseModel):
    job_id: int
    message: str


# ── Meta ──────────────────────────────────────────────────────────────────────

class StatsResponse(BaseModel):
    total: int
    by_status: dict
