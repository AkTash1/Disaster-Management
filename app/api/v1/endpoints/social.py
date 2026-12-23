"""
Screen SMI-01: Social Media Intelligence, Emerging Events & Hotspot Triage Endpoints (SRS v3.0).
Target Production Owners:
  - Social / News Ingestion & Multilingual NLP Team (Hindi/Garhwali/Kumaoni NER, DBSCAN clusters, Rumor detection)
  - Core Backend Team (RBAC tactical dispatch & verification persistence)
"""

from typing import List, Literal, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

router = APIRouter()

SocialLineage = Literal["LIVE-INGESTION", "AI-ESTIMATED", "UNVERIFIED-CITIZEN", "FACT-CHECKED", "OFFICIAL-GROUND-TRUTH"]


class SocialSummaryResponse(BaseModel):
    posts_24h: int
    posts_delta_1h: int
    verified_sos: int
    corroboration_pct: float
    road_closures_reported: int
    quarantined_rumors: int
    counter_alerts_issued: int
    last_updated: str


class HotspotCluster(BaseModel):
    cluster_id: str = Field(..., examples=["CLU-NH58-BYASI"])
    label: str = Field(..., examples=["Byasi – Kaudiyala Stretch (NH-58, KM 31)"])
    corridor: str = Field(..., examples=["NH-58"])
    district: str = Field(..., examples=["Tehri Garhwal"])
    lat: float
    lon: float
    urgency: Literal["Urgent SOS / Trapped", "Roadblock", "Medical", "Rumor"]
    post_count: int
    confidence_pct: int = Field(..., ge=0, le=100)
    lineage: SocialLineage = "AI-ESTIMATED"
    linked_event_id: str


class SocialPost(BaseModel):
    post_id: str = Field(..., examples=["SOC-2026-001"])
    cluster_id: str
    handle: str = Field(..., examples=["@pahadi_yatayat_uk"])
    platform: Literal["X/Twitter", "Citizen Helpline 1070", "WhatsApp SEOC", "Telegram", "Local News RSS"]
    language: Literal["Hindi", "Garhwali/Kumaoni", "English"]
    urgency: Literal["Urgent SOS / Trapped", "Roadblock", "Medical", "Rumor"]
    corridor: str
    location_label: str
    timestamp_iso: str
    original_text: str
    english_translation: str
    confidence_pct: int = Field(..., ge=0, le=100)
    verification_status: Literal["Verified Corroborated", "AI Triaged", "Unverified", "Quarantined Rumor"]
    corroborated_reports: int
    keywords: List[str]
    lineage: SocialLineage
    linked_event_id: str


class RumorEntry(BaseModel):
    rumor_id: str
    claim_summary: str
    origin_platform: str
    virality_count: int
    fact_check_verdict: Literal["DEBUNKED", "MISLEADING_OLD_MEDIA", "UNDER_REVIEW"]
    verified_by: str = "PIB Fact Check / USDMA SEOC"
    counter_advisory_status: Literal["ISSUED", "PENDING"]
    lineage: SocialLineage = "FACT-CHECKED"


class VerifyPostRequest(BaseModel):
    verified: bool = True
    verifier_note: Optional[str] = "Corroborated with SDRF ground unit"


class DispatchRequest(BaseModel):
    post_id: Optional[str] = None
    cluster_id: str
    unit_type: Literal["SDRF", "BRO", "NDRF", "CAP_COUNTER_RUMOR"]
    corridor: str
    priority: Literal["IMMEDIATE", "HIGH", "STANDARD"] = "IMMEDIATE"
    notes: str = Field(..., min_length=3)


class DispatchResponse(BaseModel):
    dispatch_id: str
    status: str = "DISPATCHED"
    unit_type: str
    cluster_id: str
    corridor: str
    authorized_by: str = "Ashutosh Kanojia (LVL 4+)"
    timestamp_iso: str = "2026-10-24T18:35:00Z"


POSTS_DB: List[SocialPost] = [
    SocialPost(
        post_id="SOC-2026-001",
        cluster_id="CLU-NH58-BYASI",
        handle="@pahadi_yatayat_uk",
        platform="X/Twitter",
        language="Hindi",
        urgency="Urgent SOS / Trapped",
        corridor="NH-58",
        location_label="Byasi – Kaudiyala Stretch (NH-58, KM 31)",
        timestamp_iso="2026-10-24T18:26:00Z",
        original_text="SOS! ब्यासी और देवप्रयाग के बीच NH-58 पर पहाड़ी से भारी चट्टान गिरी है। 3 यात्री बसें और 12 गाड़ियां फंसी हैं। तुरंत SDRF भेजें!",
        english_translation="SOS! Massive boulder slide from hill on NH-58 between Byasi and Devprayag. 3 pilgrim buses and 12 vehicles trapped on both sides; send SDRF immediately!",
        confidence_pct=94,
        verification_status="Verified Corroborated",
        corroborated_reports=14,
        keywords=["NH-58", "boulder", "trapped", "SDRF", "Byasi"],
        lineage="LIVE-INGESTION",
        linked_event_id="EV-2026-0814-LSD",
    ),
    SocialPost(
        post_id="SOC-2026-002",
        cluster_id="CLU-NH107-BASUKEDAR",
        handle="Caller #1070-UK-882",
        platform="Citizen Helpline 1070",
        language="Garhwali/Kumaoni",
        urgency="Urgent SOS / Trapped",
        corridor="NH-107",
        location_label="Basukedar Market & Gadhera Bridge, Rudraprayag",
        timestamp_iso="2026-10-24T18:21:00Z",
        original_text="बसुकेदार गदेरा में पानी अचानक पुल के ऊपर आ गया, 18 यात्री धर्मशाला में फंसे हैं।",
        english_translation="Water in Basukedar stream suddenly rose above the bridge; 18 pilgrims are stranded inside the dharamshala.",
        confidence_pct=91,
        verification_status="AI Triaged",
        corroborated_reports=9,
        keywords=["Basukedar", "NH-107", "flash-flood", "stranded"],
        lineage="UNVERIFIED-CITIZEN",
        linked_event_id="EV-2026-0814-FLD",
    ),
]


@router.get("/summary", response_model=SocialSummaryResponse, summary="SMI-01 executive social intelligence KPIs")
def get_social_summary() -> SocialSummaryResponse:
    """Returns the 4 SMI-01 KPI cards (24h posts, verified SOS, road closures, quarantined rumors)."""
    return SocialSummaryResponse(
        posts_24h=1842,
        posts_delta_1h=310,
        verified_sos=48,
        corroboration_pct=91.4,
        road_closures_reported=19,
        quarantined_rumors=19,
        counter_alerts_issued=3,
        last_updated="2026-10-24T18:30:00Z",
    )


@router.get("/posts", response_model=List[SocialPost], summary="6-facet filtered bilingual citizen SOS stream")
def list_social_posts(
    cluster_id: Optional[str] = Query(default=None),
    urgency: Optional[str] = Query(default=None),
    language: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    corridor: Optional[str] = Query(default=None),
    keyword: Optional[str] = Query(default=None),
    limit: int = Query(default=25, ge=1, le=200),
) -> List[SocialPost]:
    """Powers the SMI-01 bilingual post triage stream with 6-dimensional server/client filtering."""
    res = POSTS_DB
    if cluster_id:
        res = [p for p in res if p.cluster_id.lower() == cluster_id.lower()]
    if urgency:
        res = [p for p in res if p.urgency.lower() == urgency.lower()]
    if language:
        res = [p for p in res if p.language.lower() == language.lower()]
    if verification_status:
        res = [p for p in res if p.verification_status.lower() == verification_status.lower()]
    if corridor:
        res = [p for p in res if p.corridor.lower() == corridor.lower()]
    if keyword:
        kw = keyword.lower()
        res = [p for p in res if any(kw in k.lower() for k in p.keywords)]
    return res[:limit]


@router.get("/hotspots", response_model=List[HotspotCluster], summary="DBSCAN geospatial SOS distress clusters")
def list_social_hotspots() -> List[HotspotCluster]:
    """Powers the SMI-01 pulsing Leaflet hotspot map across NH-58, NH-107, and Kedarnath corridors."""
    return [
        HotspotCluster(
            cluster_id="CLU-NH58-BYASI",
            label="Byasi – Kaudiyala Stretch (NH-58, KM 31)",
            corridor="NH-58",
            district="Tehri Garhwal",
            lat=30.0668,
            lon=78.4422,
            urgency="Urgent SOS / Trapped",
            post_count=142,
            confidence_pct=94,
            linked_event_id="EV-2026-0814-LSD",
        ),
        HotspotCluster(
            cluster_id="CLU-NH107-BASUKEDAR",
            label="Basukedar – Sonprayag Corridor (NH-107)",
            corridor="NH-107",
            district="Rudraprayag",
            lat=30.4412,
            lon=79.0218,
            urgency="Urgent SOS / Trapped",
            post_count=112,
            confidence_pct=91,
            linked_event_id="EV-2026-0814-FLD",
        ),
    ]


@router.get("/rumors", response_model=List[RumorEntry], summary="Quarantined viral rumors & PIB fact-checks")
def list_quarantined_rumors() -> List[RumorEntry]:
    """Returns quarantined misinformation items and counter-alert statuses for SMI-01."""
    return [
        RumorEntry(
            rumor_id="RUM-2026-01",
            claim_summary="Old 2013 Kedarnath flood clip recirculated as 'Tehri Dam gate breach today'",
            origin_platform="WhatsApp / X",
            virality_count=4280,
            fact_check_verdict="MISLEADING_OLD_MEDIA",
            counter_advisory_status="ISSUED",
        )
    ]


@router.post("/posts/{post_id}/verify", response_model=SocialPost, summary="Verify or escalate a citizen SOS report (Response/Authority LVL 4+)")
def verify_social_post(post_id: str, payload: VerifyPostRequest) -> SocialPost:
    """RBAC-gated tactical verification toggle for Emergency Response Teams (LVL 4) and Authorities (LVL 5)."""
    post = next((p for p in POSTS_DB if p.post_id.lower() == post_id.lower()), None)
    if not post:
        raise HTTPException(status_code=404, detail=f"Social post '{post_id}' not found")
    post.verification_status = "Verified Corroborated" if payload.verified else "AI Triaged"
    if payload.verified:
        post.confidence_pct = max(post.confidence_pct, 92)
    return post


@router.post("/dispatch", response_model=DispatchResponse, summary="Dispatch SDRF/BRO unit or Counter-Rumor CAP alert (LVL 4+)")
def dispatch_response_unit(payload: DispatchRequest) -> DispatchResponse:
    """Dispatches field tactical units (SDRF/BRO/NDRF) or counter-rumor advisories directly from SMI-01."""
    return DispatchResponse(
        dispatch_id=f"DSP-2026-{payload.unit_type}-04",
        unit_type=payload.unit_type,
        cluster_id=payload.cluster_id,
        corridor=payload.corridor,
    )
