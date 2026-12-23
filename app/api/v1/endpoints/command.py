"""
Screen RAC-01: Role Authority, Decision Execution & Pipeline Command Hub Endpoints (SRS v3.0).
Target Production Owners:
  - Core Backend Team (Django DRF Decision Audit Log + RBAC Enforcement)
  - DevOps / Data Admin Team (Celery/Redis, Kafka, MinIO, PostgreSQL/PostGIS health telemetry)
"""

from datetime import datetime, timezone
from typing import List, Literal, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

router = APIRouter()


class DecisionCard(BaseModel):
    decision_id: str = Field(..., examples=["DEC-AUTH-01"])
    role_id: Literal["authority", "analyst", "response", "researcher", "data-admin", "citizen"]
    title: str
    category: str
    urgency: str
    target_view: str
    event_id: str
    telemetry_snapshot: str
    param_label: str
    param_options: List[str]
    expected_outcome: str


class ExecuteDecisionRequest(BaseModel):
    role_id: Literal["authority", "analyst", "response", "researcher", "data-admin", "citizen"]
    selected_param: str = Field(..., min_length=3)
    notes: Optional[str] = None


class AuditLogEntry(BaseModel):
    log_id: str
    timestamp_iso: str
    role_id: str
    decision_id: str
    decision_title: str
    selected_param: str
    status: Literal["EXECUTED", "REJECTED"] = "EXECUTED"
    signature: str = "A. Kanojia"


class PipelineServiceHealth(BaseModel):
    service: str
    layer: Literal["Ingestion", "Storage", "Streaming", "Workers", "Database"]
    status: Literal["healthy", "degraded", "quarantined"]
    latency_ms: int
    details: str


DECISIONS_CATALOG: List[DecisionCard] = [
    DecisionCard(
        decision_id="DEC-AUTH-01",
        role_id="authority",
        title="Authorize Mandatory Evacuation for 14 Mandakini Villages",
        category="Executive Evacuation Order",
        urgency="IMMEDIATE · < 5 MINS",
        target_view="multimodal-intelligence",
        event_id="EV-2026-0814-FLD",
        telemetry_snapshot="AWS UK-RUD-04: 82.4 mm/hr · Mandakini Stage: 627.8m (+1.4m above Danger)",
        param_label="Evacuation Zone & Transport Protocol",
        param_options=[
            "Zone A+B (14 Villages · 12,840 Residents · 42 UTC Buses + SDRF Escort)",
            "Zone A Immediate Bank Only (8 Villages · 7,200 Residents)",
        ],
        expected_outcome="Triggers CAP Cell Broadcast + activates 18 elevated relief shelters.",
    ),
    DecisionCard(
        decision_id="DEC-ADMIN-01",
        role_id="data-admin",
        title="Quarantine Drifting Sensor Node UK-UTT-09 & Restart MQTT Worker",
        category="Pipeline Integrity Control",
        urgency="HIGH · 24/7 OPS",
        target_view="hazard-monitoring",
        event_id="EV-2026-0814-FLD",
        telemetry_snapshot="Node UK-UTT-09 emitted out-of-range spike (-503.5 mm/hr); quarantined from fusion.",
        param_label="Quarantine & Worker Recovery Mode",
        param_options=[
            "Quarantine Node + Restart Celery/MQTT Ingestion Worker",
            "Quarantine Node + Replay Last 6h Silver Parquet Buffer",
        ],
        expected_outcome="Isolates anomalous gauge readings before TimescaleDB/PostGIS load.",
    ),
]

AUDIT_LOGS_DB: List[AuditLogEntry] = [
    AuditLogEntry(
        log_id="LOG-2026-4102",
        timestamp_iso="2026-10-24T18:04:00Z",
        role_id="authority",
        decision_id="DEC-AUTH-02",
        decision_title="Declare Red Alert in Rudraprayag & Chamoli",
        selected_param="Red Alert: Rudraprayag + Chamoli (Hold Yatra at Srinagar & Gauchar)",
        status="EXECUTED",
        signature="A. Kanojia",
    )
]


@router.get("/decisions", response_model=List[DecisionCard], summary="List executable decision cards by role")
def list_decisions(
    role_id: Optional[str] = Query(default=None, description="Filter decisions for a specific SRS v3.0 role"),
) -> List[DecisionCard]:
    """Returns role-scoped actionable decision cards for RAC-01."""
    if role_id:
        return [d for d in DECISIONS_CATALOG if d.role_id == role_id.lower()]
    return DECISIONS_CATALOG


@router.post("/decisions/{decision_id}/execute", response_model=AuditLogEntry, summary="Execute an RBAC-governed decision & append audit log")
def execute_decision(decision_id: str, payload: ExecuteDecisionRequest) -> AuditLogEntry:
    """Executes a decision card and writes an immutable timestamped entry to the Decision Audit Log."""
    card = next((d for d in DECISIONS_CATALOG if d.decision_id.lower() == decision_id.lower()), None)
    if not card:
        raise HTTPException(status_code=404, detail=f"Decision '{decision_id}' not found")
    if card.role_id != payload.role_id and payload.role_id != "authority":
        raise HTTPException(
            status_code=403,
            detail=f"Role '{payload.role_id}' is not authorized to execute '{card.decision_id}' (requires '{card.role_id}' or 'authority').",
        )
    entry = AuditLogEntry(
        log_id=f"LOG-2026-{4103 + len(AUDIT_LOGS_DB)}",
        timestamp_iso=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        role_id=payload.role_id,
        decision_id=card.decision_id,
        decision_title=card.title,
        selected_param=payload.selected_param,
        status="EXECUTED",
        signature="A. Kanojia",
    )
    AUDIT_LOGS_DB.insert(0, entry)
    return entry


@router.get("/audit-logs", response_model=List[AuditLogEntry], summary="Retrieve signed decision audit trail")
def list_audit_logs(limit: int = Query(default=50, ge=1, le=500)) -> List[AuditLogEntry]:
    """Returns chronological immutable executive & tactical decision audit records."""
    return AUDIT_LOGS_DB[:limit]


@router.get("/pipeline-health", response_model=List[PipelineServiceHealth], summary="Production pipeline infrastructure telemetry (Data Admin LVL 5)")
def get_pipeline_health() -> List[PipelineServiceHealth]:
    """Contract for Data Administrator (LVL 5) monitoring Django, PostgreSQL 17/PostGIS/TimescaleDB, MinIO, Celery/Redis & Kafka."""
    return [
        PipelineServiceHealth(service="PostgreSQL 17 + PostGIS + TimescaleDB", layer="Database", status="healthy", latency_ms=11, details="38 tables online · R-Tree spatial index active"),
        PipelineServiceHealth(service="MinIO Object Storage (Bronze/Silver)", layer="Storage", status="healthy", latency_ms=19, details="IMD NetCDF-4, MOSDAC HDF5 & EOS-04 SAR buckets synced"),
        PipelineServiceHealth(service="Apache Kafka / RabbitMQ Brokers", layer="Streaming", status="healthy", latency_ms=8, details="6 hazard topics active · consumer lag < 120ms"),
        PipelineServiceHealth(service="Celery + Redis Ingestion Workers", layer="Workers", status="healthy", latency_ms=14, details="5 Indian portal workers scheduled · 1 node quarantined (UK-UTT-09)"),
    ]
