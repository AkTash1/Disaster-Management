"""
Screen MEI-01: Unified Multimodal Event Intelligence Dossier Endpoints (SRS v3.0).
Target Production Owners:
  - Multimodal Fusion & ML/SAR Team (5-stream evidence fusion, EOS-04/Sentinel SAR polygons, Knowledge Graph)
  - Core Backend Team (Canonical unified event persistence & signed SitRep exports)
"""

from typing import Dict, List, Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()


class EvidenceStreamCard(BaseModel):
    stream_id: Literal["hydrology", "satellite", "social", "sitrep", "infrastructure"]
    title: str
    lineage: str
    confidence_pct: int = Field(..., ge=0, le=100)
    summary: str
    key_metrics: Dict[str, str]


class KnowledgeGraphNode(BaseModel):
    id: str
    entity_type: Literal["Catchment", "Sensor", "SAR_Polygon", "Social_Cluster", "Highway", "Shelter", "Event"]
    label: str
    status: str


class KnowledgeGraphEdge(BaseModel):
    source: str
    target: str
    relation: str
    epistemic_type: Literal["confirmed", "inferred", "reported", "possible"]


class KnowledgeGraphResponse(BaseModel):
    event_id: str
    nodes: List[KnowledgeGraphNode]
    edges: List[KnowledgeGraphEdge]


class TimelineEntry(BaseModel):
    offset: str = Field(..., examples=["T-04h 15m"])
    timestamp_iso: str
    stream: Literal["hydrology", "satellite", "social", "sitrep", "infrastructure"]
    title: str
    lineage: str


class MultimodalDossierResponse(BaseModel):
    event_id: str
    event_title: str
    district: str
    severity: Literal["Critical", "High", "Moderate", "Low"]
    fusion_confidence_pct: float
    corroborated_streams: int
    total_streams: int = 5
    streams: List[EvidenceStreamCard]
    timeline: List[TimelineEntry]
    cascade_risk_24h: Dict[str, int]


class SitRepExportRequest(BaseModel):
    format: Literal["markdown", "json"] = "markdown"
    distribution_tier: Literal["tier1_statutory", "internal_command", "public_bulletin"] = "tier1_statutory"
    sign_off_officer: str = "Ashutosh Kanojia"


class SitRepExportResponse(BaseModel):
    sitrep_id: str
    event_id: str
    format: Literal["markdown", "json"]
    signed_by: str
    generated_at: str
    content: str


KNOWN_EVENTS = {
    "EV-2026-0814-FLD": ("Mandakini Extreme Cloudburst & Flash Flood Cascade", "Rudraprayag"),
    "EV-2026-0814-LSD": ("NH-58 / NH-107 Slope Reactivation & Debris Avalanche", "Chamoli / Rudraprayag"),
}


@router.get("/events/{event_id}/dossier", response_model=MultimodalDossierResponse, summary="5-stream multimodal fusion dossier for MEI-01")
def get_multimodal_dossier(event_id: str) -> MultimodalDossierResponse:
    """Target endpoint for 1-click drill-downs from HM-01 and SMI-01 into MEI-01."""
    key = event_id.upper()
    if key not in KNOWN_EVENTS:
        # Fallback gracefully to primary canonical Uttarakhand event for demo drill-downs
        key = "EV-2026-0814-FLD"
    title, district = KNOWN_EVENTS[key]
    return MultimodalDossierResponse(
        event_id=key,
        event_title=title,
        district=district,
        severity="Critical",
        fusion_confidence_pct=96.4,
        corroborated_streams=5,
        streams=[
            EvidenceStreamCard(
                stream_id="hydrology",
                title="Hydro-Met Sensors (IMD AWS + CWC)",
                lineage="LIVE-SENSOR",
                confidence_pct=98,
                summary="UK-RUD-04 peaked at 82.4 mm/hr; Mandakini stage crossed 628.2m (+2.2m above Danger).",
                key_metrics={"peak_rain": "82.4 mm/hr", "stage": "628.2 m", "discharge": "1,840 cumecs"},
            ),
            EvidenceStreamCard(
                stream_id="satellite",
                title="EOS-04 C-Band SAR & Sentinel-1",
                lineage="REMOTE-SENSED",
                confidence_pct=93,
                summary="Dual-Pol HH+HV backscatter drop (-4.2 dB) & InSAR coherence loss (-0.41) delineate active scarp.",
                key_metrics={"sensor": "ISRO EOS-04 36m", "delta_sigma0": "-4.2 dB", "area_sqkm": "4.8 km²"},
            ),
            EvidenceStreamCard(
                stream_id="social",
                title="Multilingual Citizen SOS & NLP",
                lineage="AI-ESTIMATED",
                confidence_pct=94,
                summary="142 clustered SOS posts across NH-58/NH-107; 48 verified distressed pilgrim/vehicle reports.",
                key_metrics={"verified_sos": "48", "clusters": "2 Critical", "languages": "HI / Garhwali"},
            ),
            EvidenceStreamCard(
                stream_id="sitrep",
                title="Official Field SITREPs & UAV Recon",
                lineage="OFFICIAL-GROUND-TRUTH",
                confidence_pct=99,
                summary="SDRF Team #4 confirmed 340m highway debris blockage and 420 pilgrims moved to relief camp.",
                key_metrics={"sitrep_ref": "SEOC-SITREP-#42", "evacuated": "420", "uav_sorties": "3"},
            ),
            EvidenceStreamCard(
                stream_id="infrastructure",
                title="Highway & Shelter Impact Layer",
                lineage="OFFICIAL-GROUND-TRUTH",
                confidence_pct=97,
                summary="NH-107 severed at KM-24; NH-58 single-lane at Byasi; 18 elevated relief shelters active.",
                key_metrics={"nh107": "BLOCKED (340m)", "shelters_open": "18", "beds_free": "450"},
            ),
        ],
        timeline=[
            TimelineEntry(offset="T-04h 00m", timestamp_iso="2026-10-24T14:30:00Z", stream="hydrology", title="IMD AWS UK-RUD-04 crosses 64.5 mm/hr cloudburst threshold", lineage="LIVE-SENSOR"),
            TimelineEntry(offset="T-02h 30m", timestamp_iso="2026-10-24T16:00:00Z", stream="satellite", title="EOS-04 SAR pass detects flooded valley floor & slope shear", lineage="REMOTE-SENSED"),
            TimelineEntry(offset="T-01h 45m", timestamp_iso="2026-10-24T16:45:00Z", stream="social", title="DBSCAN SOS cluster spikes on NH-107 Basukedar & NH-58 Byasi", lineage="AI-ESTIMATED"),
            TimelineEntry(offset="T-00h 30m", timestamp_iso="2026-10-24T18:00:00Z", stream="sitrep", title="SDRF confirms debris volume ~18,500 m³; BRO excavators mobilized", lineage="OFFICIAL-GROUND-TRUTH"),
        ],
        cascade_risk_24h={"secondary_landslide_pct": 89, "downstream_inundation_pct": 84, "bridge_scour_pct": 71},
    )


@router.get("/events/{event_id}/knowledge-graph", response_model=KnowledgeGraphResponse, summary="Cross-modality Knowledge Graph (nodes & edges)")
def get_event_knowledge_graph(event_id: str) -> KnowledgeGraphResponse:
    """Powers the MEI-01 Cross-Modality Knowledge Graph linking 6 entity classes."""
    return KnowledgeGraphResponse(
        event_id=event_id.upper(),
        nodes=[
            KnowledgeGraphNode(id="KG-CATCHMENT", entity_type="Catchment", label="Mandakini Basin", status="Red Alert"),
            KnowledgeGraphNode(id="KG-SENSOR", entity_type="Sensor", label="UK-RUD-04 (82.4 mm/hr)", status="Breach"),
            KnowledgeGraphNode(id="KG-SAR", entity_type="SAR_Polygon", label="EOS-04 Scarp (-4.2 dB)", status="Confirmed"),
            KnowledgeGraphNode(id="KG-EVENT", entity_type="Event", label="Basukedar Flash Flood & Slide", status="Active"),
            KnowledgeGraphNode(id="KG-SOCIAL", entity_type="Social_Cluster", label="NH-107 SOS Cluster (112 posts)", status="Verified"),
            KnowledgeGraphNode(id="KG-HIGHWAY", entity_type="Highway", label="NH-107 KM-24 Blockage", status="Closed"),
            KnowledgeGraphNode(id="KG-SHELTER", entity_type="Shelter", label="Ukhimath Relief Camp", status="450 Beds Open"),
        ],
        edges=[
            KnowledgeGraphEdge(source="KG-CATCHMENT", target="KG-SENSOR", relation="Drains runoff into gauge", epistemic_type="confirmed"),
            KnowledgeGraphEdge(source="KG-SENSOR", target="KG-EVENT", relation="Triggered threshold breach in", epistemic_type="confirmed"),
            KnowledgeGraphEdge(source="KG-SAR", target="KG-EVENT", relation="Delineated spatial scarp & flood polygon for", epistemic_type="inferred"),
            KnowledgeGraphEdge(source="KG-SOCIAL", target="KG-HIGHWAY", relation="Geolocated vehicle entrapment along", epistemic_type="reported"),
            KnowledgeGraphEdge(source="KG-HIGHWAY", target="KG-SHELTER", relation="Evacuated stranded passengers to", epistemic_type="confirmed"),
        ],
    )


@router.post("/events/{event_id}/sitrep/export", response_model=SitRepExportResponse, summary="Generate & sign JSON/Markdown SitRep (Authority LVL 5 / Researcher Read-Only)")
def export_sitrep(event_id: str, payload: SitRepExportRequest) -> SitRepExportResponse:
    """Generates a structured, sign-off-ready Situation Report from the 5-stream MEI-01 dossier."""
    eid = event_id.upper()
    if eid not in KNOWN_EVENTS and not eid.startswith("EV-"):
        raise HTTPException(status_code=404, detail=f"Event '{event_id}' not found")
    md = (
        f"# USDMA SEOC SITUATION REPORT — {eid}\n"
        f"- **Signed By:** {payload.sign_off_officer}\n"
        f"- **Tier:** {payload.distribution_tier}\n"
        f"- **Corroboration:** 5/5 Streams Verified (96.4% Confidence)\n"
        f"- **Key Telemetry:** UK-RUD-04 82.4 mm/hr | Mandakini 628.2m (+2.2m above Danger)\n"
        f"- **Action Status:** SDRF Team #4 deployed; 420 pilgrims sheltered; NH-107 clearance underway.\n"
    )
    return SitRepExportResponse(
        sitrep_id=f"SITREP-2026-{eid[-3:]}",
        event_id=eid,
        format=payload.format,
        signed_by=payload.sign_off_officer,
        generated_at="2026-10-24T18:40:00Z",
        content=md,
    )
