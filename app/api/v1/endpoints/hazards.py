"""
Screen HM-01: Hazard Monitoring & Hydro-Meteorological Analysis Endpoints (SRS v3.0).
Target Production Owners:
  - Data Pipeline / ETL Team (IMD, CWC, MOSDAC ingestion -> TimescaleDB / PostGIS)
  - Hydro-Met ML / Modeling Team (Flash flood, slope saturation, GLOF predictive risk)
"""

from typing import List, Literal, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

router = APIRouter()

LineageTag = Literal["LIVE-SENSOR", "HISTORICAL", "FORECAST", "AI-ESTIMATED", "REMOTE-SENSED", "SIMULATED"]


class HazardKpiCard(BaseModel):
    id: str
    title: str
    value: str
    subtext: str
    lineage: LineageTag
    severity: Literal["critical", "high", "warning", "normal"]


class HazardSummaryResponse(BaseModel):
    state: str = "Uttarakhand"
    last_updated: str
    active_stations: int
    total_stations: int
    catchments_in_alert: int
    peak_1h_rainfall_mm: float
    rivers_above_danger: int
    kpis: List[HazardKpiCard]


class TelemetryStation(BaseModel):
    station_id: str = Field(..., examples=["UK-RUD-04"])
    name: str = Field(..., examples=["Basukedar / Kedarnath AWS+CWC"])
    catchment: str = Field(..., examples=["Mandakini"])
    district: str = Field(..., examples=["Rudraprayag"])
    source_agency: Literal["IMD AWS", "CWC FFS", "ISRO MOSDAC", "GSI"]
    lat: float
    lon: float
    status: Literal["critical", "warning", "normal", "quarantined"]
    lineage: LineageTag
    rainfall_1h_mm: float
    river_level_m: float
    warning_level_m: float
    danger_level_m: float
    discharge_cumecs: float
    linked_event_id: Optional[str] = "EV-2026-0814-FLD"


class HydrographResponse(BaseModel):
    station_id: str
    station_name: str
    catchment: str
    warning_level_m: float
    danger_level_m: float
    rainfall_trigger_mm_hr: float = 64.5
    lineage_rainfall: LineageTag = "LIVE-SENSOR"
    lineage_stage: LineageTag = "LIVE-SENSOR"
    hourly_labels: List[str]
    hourly_rain_mm: List[float]
    hourly_stage_m: List[float]


class CatchmentAlert(BaseModel):
    catchment_id: str
    name: str
    district: str
    alert_level: Literal["Red", "Orange", "Yellow", "Green"]
    flash_flood_prob_pct: int = Field(..., ge=0, le=100)
    slope_saturation_pct: int = Field(..., ge=0, le=100)
    glof_risk_pct: int = Field(..., ge=0, le=100)
    lineage: LineageTag = "AI-ESTIMATED"
    linked_event_id: str
    polygon_bbox: List[float] = Field(..., description="[min_lon, min_lat, max_lon, max_lat]")


class ThresholdCalibrationRequest(BaseModel):
    warning_level_m: float = Field(..., gt=0)
    danger_level_m: float = Field(..., gt=0)
    rainfall_trigger_mm_hr: float = Field(default=64.5, gt=0)
    calibration_note: str = Field(..., min_length=5)


class ThresholdCalibrationResponse(BaseModel):
    station_id: str
    status: str = "CALIBRATED"
    warning_level_m: float
    danger_level_m: float
    rainfall_trigger_mm_hr: float
    calibrated_by: str = "Ashutosh Kanojia (LVL 4+)"
    calibration_note: str


STATIONS_DB: List[TelemetryStation] = [
    TelemetryStation(
        station_id="UK-RUD-04",
        name="Basukedar / Kedarnath AWS+CWC",
        catchment="Mandakini",
        district="Rudraprayag",
        source_agency="IMD AWS",
        lat=30.4412,
        lon=79.0218,
        status="critical",
        lineage="LIVE-SENSOR",
        rainfall_1h_mm=82.4,
        river_level_m=628.2,
        warning_level_m=624.5,
        danger_level_m=626.0,
        discharge_cumecs=1840.0,
        linked_event_id="EV-2026-0814-FLD",
    ),
    TelemetryStation(
        station_id="UK-CHA-02",
        name="Joshimath / Vishnuprayag CWC Gauge",
        catchment="Alaknanda",
        district="Chamoli",
        source_agency="CWC FFS",
        lat=30.5561,
        lon=79.5644,
        status="critical",
        lineage="LIVE-SENSOR",
        rainfall_1h_mm=67.8,
        river_level_m=1392.4,
        warning_level_m=1389.0,
        danger_level_m=1391.2,
        discharge_cumecs=2410.0,
        linked_event_id="EV-2026-0814-LSD",
    ),
    TelemetryStation(
        station_id="UK-UTT-09",
        name="Bhatwari Bhagirathi Gauge",
        catchment="Bhagirathi",
        district="Uttarkashi",
        source_agency="CWC FFS",
        lat=30.8185,
        lon=78.6181,
        status="warning",
        lineage="LIVE-SENSOR",
        rainfall_1h_mm=44.2,
        river_level_m=1142.8,
        warning_level_m=1142.0,
        danger_level_m=1145.5,
        discharge_cumecs=1120.0,
        linked_event_id="EV-2026-0814-FLD",
    ),
]


@router.get("/summary", response_model=HazardSummaryResponse, summary="HM-01 executive telemetry KPIs")
def get_hazard_summary(
    catchment: Optional[str] = Query(default=None, description="Filter by river basin, e.g. Mandakini, Alaknanda"),
    window: Literal["6h", "24h", "72h"] = Query(default="24h"),
) -> HazardSummaryResponse:
    """Returns the 4 HM-01 executive KPI cards with explicit SRS v3.0 data lineage tags."""
    return HazardSummaryResponse(
        last_updated="2026-10-24T18:30:00Z",
        active_stations=142,
        total_stations=146,
        catchments_in_alert=4,
        peak_1h_rainfall_mm=82.4,
        rivers_above_danger=3,
        kpis=[
            HazardKpiCard(
                id="active_telemetry_stations",
                title="Active Telemetry Stations",
                value="142",
                subtext="98.6% Uptime · 142/146 reporting live",
                lineage="LIVE-SENSOR",
                severity="normal",
            ),
            HazardKpiCard(
                id="catchments_in_alert",
                title="Catchments in Alert",
                value="4",
                subtext="Mandakini & Alaknanda Red · 4 active basin warnings",
                lineage="FORECAST",
                severity="high",
            ),
            HazardKpiCard(
                id="peak_1h_rainfall",
                title="Peak 1h Rainfall",
                value="82.4 mm/hr",
                subtext="Station UK-RUD-04 · Exceeds 64.5 mm/hr Cloudburst Mark",
                lineage="LIVE-SENSOR",
                severity="critical",
            ),
            HazardKpiCard(
                id="rivers_above_danger",
                title="Rivers Above Danger Mark",
                value="3 Gauges",
                subtext="Basukedar, Joshimath & Rudraprayag · AI 90m Surge +1.8m",
                lineage="AI-ESTIMATED",
                severity="critical",
            ),
        ],
    )


@router.get("/stations", response_model=List[TelemetryStation], summary="List hydro-met AWS/CWC telemetry stations")
def list_hazard_stations(
    catchment: Optional[str] = Query(default=None),
    district: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
) -> List[TelemetryStation]:
    """Lists active IMD AWS and CWC river stations for the HM-01 Leaflet map and filter bar."""
    results = STATIONS_DB
    if catchment:
        results = [s for s in results if s.catchment.lower() == catchment.lower()]
    if district:
        results = [s for s in results if s.district.lower() == district.lower()]
    if status:
        results = [s for s in results if s.status.lower() == status.lower()]
    return results


@router.get(
    "/stations/{station_id}/hydrograph",
    response_model=HydrographResponse,
    summary="Dual-axis rainfall & river stage hydrograph time series",
)
def get_station_hydrograph(
    station_id: str,
    window: Literal["6h", "24h", "72h"] = Query(default="24h"),
) -> HydrographResponse:
    """Powers the HM-01 Chart.js dual-axis hydrograph (`yRain` mm/hr bars vs. `yStage` m line + Warning/Danger overlays)."""
    station = next((s for s in STATIONS_DB if s.station_id.lower() == station_id.lower()), None)
    if not station:
        raise HTTPException(status_code=404, detail=f"Station '{station_id}' not found")
    return HydrographResponse(
        station_id=station.station_id,
        station_name=station.name,
        catchment=station.catchment,
        warning_level_m=station.warning_level_m,
        danger_level_m=station.danger_level_m,
        hourly_labels=["12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
        hourly_rain_mm=[14.2, 22.8, 38.5, 56.0, 74.1, 82.4, 68.0, 51.3],
        hourly_stage_m=[
            station.warning_level_m - 2.1,
            station.warning_level_m - 1.4,
            station.warning_level_m - 0.5,
            station.warning_level_m + 0.4,
            station.danger_level_m - 0.2,
            station.danger_level_m + 0.9,
            station.danger_level_m + 1.8,
            station.danger_level_m + 2.2,
        ],
    )


@router.get("/catchments", response_model=List[CatchmentAlert], summary="Catchment polygons & predictive runoff risk gauges")
def list_catchment_alerts() -> List[CatchmentAlert]:
    """Returns catchment risk indices (Flash Flood, Slope Saturation, GLOF) and bounding boxes for HM-01."""
    return [
        CatchmentAlert(
            catchment_id="CAT-MANDAKINI",
            name="Mandakini River Basin",
            district="Rudraprayag",
            alert_level="Red",
            flash_flood_prob_pct=92,
            slope_saturation_pct=88,
            glof_risk_pct=34,
            linked_event_id="EV-2026-0814-FLD",
            polygon_bbox=[78.85, 30.28, 79.22, 30.76],
        ),
        CatchmentAlert(
            catchment_id="CAT-ALAKNANDA",
            name="Upper Alaknanda Basin",
            district="Chamoli",
            alert_level="Red",
            flash_flood_prob_pct=85,
            slope_saturation_pct=81,
            glof_risk_pct=41,
            linked_event_id="EV-2026-0814-LSD",
            polygon_bbox=[79.20, 30.25, 79.75, 30.82],
        ),
    ]


@router.patch(
    "/stations/{station_id}/thresholds",
    response_model=ThresholdCalibrationResponse,
    summary="Calibrate station warning/danger thresholds (Analyst LVL 4+ / Admin LVL 5)",
)
def calibrate_station_thresholds(
    station_id: str,
    payload: ThresholdCalibrationRequest,
) -> ThresholdCalibrationResponse:
    """Allows Hazard Analysts (LVL 4) and Authorities/Admins (LVL 5) to update station breach thresholds."""
    station = next((s for s in STATIONS_DB if s.station_id.lower() == station_id.lower()), None)
    if not station:
        raise HTTPException(status_code=404, detail=f"Station '{station_id}' not found")
    station.warning_level_m = payload.warning_level_m
    station.danger_level_m = payload.danger_level_m
    return ThresholdCalibrationResponse(
        station_id=station.station_id,
        warning_level_m=payload.warning_level_m,
        danger_level_m=payload.danger_level_m,
        rainfall_trigger_mm_hr=payload.rainfall_trigger_mm_hr,
        calibration_note=payload.calibration_note,
    )
