# Frontend API Architecture & Cross-Team Integration Contract (`v1.0`)

## 1. Purpose & API-First Integration Rules

This contract defines the **canonical REST API boundary** between the **Frontend (Next.js / React)** and all backend/data/ML teams so every team can develop independently and plug directly into the UI without payload mismatches.

### Global Conventions (Mandatory for All Teams)
| Rule | Standard |
| :--- | :--- |
| **Base Prefix** | `/api/v1` (all endpoints versioned; breaking changes increment to `/api/v2`) |
| **Naming Style** | Kebab-case plural URL paths (`/modality-events`, `/audit-logs`); `snake_case` JSON keys |
| **Timestamps** | ISO-8601 UTC (`2026-10-24T18:30:00Z`) |
| **Coordinates / CRS** | WGS-84 (`EPSG:4326`), decimal `lat` / `lon` or standard GeoJSON `[lon, lat]` |
| **Pagination** | Query params `?limit=25&offset=0` (`max limit=200`) |
| **Auth Header** | `Authorization: Bearer <JWT>` (prototype accepts `X-Active-Role` header for role simulation) |
| **Epistemic Lineage** | Every observation/metric carries `epistemic_status` (`Observed`, `Official`, `Reported`, `Analyzed`, `Forecast`, `Unverified`) or SRS `lineage` (`LIVE-SENSOR`, `REMOTE-SENSED`, `AI-ESTIMATED`, `OFFICIAL-GROUND-TRUTH`, `UNVERIFIED-CITIZEN`, `FACT-CHECKED`) |
| **Error Format** | Standard HTTP codes (`400`, `401`, `403`, `404`, `422`, `500`) with JSON `{"detail": "..."}` |

---

## 2. Cross-Team Ownership Map

| Team | Owned API Prefixes | Primary Backing Stores / Pipelines |
| :--- | :--- | :--- |
| **Core Backend Team (Django / DRF)** | `/api/v1/auth/*`, `/api/v1/roles/*`, `/api/v1/overview/*`, `/api/v1/events/*`, `/api/v1/reports/*`, `/api/v1/preparedness/*`, `/api/v1/my-area/*`, `/api/v1/command/*`, `/api/v1/tables/*` | PostgreSQL 17, Django Auth/JWT, DRF Permission Classes |
| **Data Ingestion & Hydro-Met ETL Team** | `/api/v1/hazards/*`, `/api/v1/modality-events/*`, `/api/v1/history/*`, `/api/v1/map/*` | Celery + Redis workers (IMD, MOSDAC, CWC, Bhuvan, USGS, NCS), TimescaleDB, PostGIS, MinIO |
| **Social Media & Crisis NLP Team** | `/api/v1/social/*` | Kafka/RabbitMQ streams, Multilingual NER (HI/Garhwali/Kumaoni), DBSCAN hotspot clustering, Rumor classifier |
| **Multimodal Fusion, SAR & AI/RAG Team** | `/api/v1/multimodal/*`, `/api/v1/event-groups/*`, `/api/v1/ask/*` | EOS-04 / Sentinel-1 SAR classifiers, Causal DAG / Knowledge Graph engine, Evidence-grounded Q&A |

---

## 3. Complete Endpoint Catalog & RBAC Matrix

> **Role Abbreviations:** `ALL` = All 6 Roles (`LVL 1–5`) · `AUTH` = Disaster Mgmt. Authority (`LVL 5`) · `ANA` = Hazard Analyst (`LVL 4`) · `RESP` = Emergency Response Team (`LVL 4`) · `RES` = Disaster Researcher (`LVL 3`) · `ADMIN` = Data Administrator (`LVL 5`) · `CIT` = Common Citizen (`LVL 1`)

### 3.1 Auth & 6-Role RBAC (`SRS v3.0`) — *Owner: Core Backend*
| Method | Endpoint | Purpose | Allowed Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/auth/me` | Current user profile, active role (`LVL 1–5`), allowed routes & actions | `ALL` |
| `GET` | `/api/v1/roles` | Full canonical 6-role SRS v3.0 authority matrix | `ALL` |
| `GET` | `/api/v1/roles/{role_id}/permissions` | Route & executable action contract for a specific role | `ALL` |

### 3.2 Screen `HM-01`: Hazard Monitoring & Hydro-Met — *Owner: ETL + Hydro-Met ML*
| Method | Endpoint | Purpose | Allowed Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/hazards/summary` | 4 executive KPI cards (`active_stations`, `catchments_in_alert`, `peak_1h_rainfall_mm`, `rivers_above_danger`) | `AUTH`, `ANA`, `RES`, `ADMIN` |
| `GET` | `/api/v1/hazards/stations` | Filterable AWS/CWC telemetry stations (`?catchment=&district=&status=`) | `AUTH`, `ANA`, `RES`, `ADMIN` |
| `GET` | `/api/v1/hazards/stations/{station_id}/hydrograph` | Dual-axis Chart.js time series (`hourly_rain_mm`, `hourly_stage_m`, Warning/Danger marks) | `AUTH`, `ANA`, `RES`, `ADMIN` |
| `GET` | `/api/v1/hazards/catchments` | Catchment alert bboxes & predictive risk gauges (Flash Flood, Slope Saturation, GLOF %) | `AUTH`, `ANA`, `RES`, `ADMIN` |
| `PATCH` | `/api/v1/hazards/stations/{station_id}/thresholds` | Calibrate station warning/danger/cloudburst breach thresholds | `AUTH`, `ANA`, `ADMIN` |

### 3.3 Screen `SMI-01`: Social Media Intelligence — *Owner: Social NLP + Core Backend*
| Method | Endpoint | Purpose | Allowed Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/social/summary` | 4 executive KPIs (`posts_24h`, `verified_sos`, `road_closures_reported`, `quarantined_rumors`) | `AUTH`, `RESP`, `ADMIN` |
| `GET` | `/api/v1/social/posts` | 6-facet filtered bilingual SOS stream (`?cluster_id=&urgency=&language=&verification_status=&corridor=&keyword=`) | `AUTH`, `RESP`, `ADMIN` |
| `GET` | `/api/v1/social/hotspots` | DBSCAN pulsing distress clusters (`lat`, `lon`, `post_count`, `confidence_pct`, `linked_event_id`) | `AUTH`, `RESP`, `ADMIN` |
| `GET` | `/api/v1/social/rumors` | Quarantined viral misinformation & PIB fact-check verdicts | `AUTH`, `RESP`, `ADMIN` |
| `POST` | `/api/v1/social/posts/{post_id}/verify` | Tactical verification/escalation toggle for citizen SOS posts | `AUTH`, `RESP` |
| `POST` | `/api/v1/social/dispatch` | Dispatch SDRF/BRO/NDRF unit or CAP counter-rumor advisory | `AUTH`, `RESP` |

### 3.4 Screen `MEI-01`: Unified Multimodal Event Dossier — *Owner: Multimodal Fusion + SAR*
| Method | Endpoint | Purpose | Allowed Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/multimodal/events/{event_id}/dossier` | 5-stream corroborated evidence fusion (`hydrology`, `satellite`, `social`, `sitrep`, `infrastructure`), timeline & 24h cascade forecast | `AUTH`, `ANA`, `RESP`, `RES` |
| `GET` | `/api/v1/multimodal/events/{event_id}/knowledge-graph` | Cross-modality entity Knowledge Graph (`nodes` & epistemic `edges`) | `AUTH`, `ANA`, `RESP`, `RES` |
| `POST` | `/api/v1/multimodal/events/{event_id}/sitrep/export` | Generate signed JSON/Markdown Situation Report | `AUTH` (sign-off), `RES` (read-only) |

### 3.5 Screen `RAC-01`: Command Hub & Pipeline Ops — *Owner: Core Backend + DevOps*
| Method | Endpoint | Purpose | Allowed Roles |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/command/decisions` | Role-scoped executable decision cards (`?role_id=`) | `AUTH`, `ADMIN` |
| `POST` | `/api/v1/command/decisions/{decision_id}/execute` | Execute decision protocol & append immutable audit log (returns `403` on clearance mismatch) | `AUTH`, `ADMIN` |
| `GET` | `/api/v1/command/audit-logs` | Chronological signed Decision Audit Log | `AUTH`, `ADMIN` |
| `GET` | `/api/v1/command/pipeline-health` | Live status of PostgreSQL 17/PostGIS, MinIO, Kafka/RabbitMQ, Celery/Redis workers | `AUTH`, `ADMIN` |

### 3.6 Core EOC Views (`1–10` + Schema Inspector) — *Already Implemented in FastAPI*
| Domain / View | Endpoints | Owner Team | Allowed Roles |
| :--- | :--- | :--- | :--- |
| **Overview (Public)** | `GET /overview/summary`, `/overview/alerts`, `/overview/news`, `/overview/charts`, `/overview/regions`, `/overview/recent-events`, `/overview/data-sources` | Core Backend | `ALL` *(internal alerts stripped for `CIT`)* |
| **Map Explorer** | `GET /map/summary`, `/map/layers`, `/map/feed`, `/map/geojson`, `/map/timeline` | ETL / PostGIS | `AUTH`, `ANA`, `RESP` |
| **Unified Events** | `GET /events`, `GET /events/{event_id}`, `GET /events/{event_id}/sub-tabs/{tab}` | Core Backend | `ALL` |
| **Modality Events** | `GET /modality-events`, `GET /modality-events/{modality_event_id}` | ETL + ML | `ALL` |
| **Causal Episodes** | `GET /event-groups`, `GET /event-groups/{id}` | Fusion Team | `AUTH` |
| **Reports & Evidence** | `GET /reports`, `GET /reports/{id}` | Core Backend | `AUTH`, `RES`, `CIT` |
| **History & Trends** | `GET /history/summary`, `/history/trends`, `/history/seasonal`, `/history/regional-distribution`, `/history/landslides`, `/history/compare` | ETL / TimescaleDB | `AUTH`, `ANA`, `RES` |
| **Preparedness** | `GET /preparedness/summary`, `/preparedness/shelters`, `/preparedness/directory` | Core Backend | `AUTH`, `RESP`, `CIT` |
| **Ask (Cited Q&A)** | `GET /ask/suggested`, `POST /ask/query` | AI / RAG Team | `AUTH`, `RES`, `CIT` |
| **My Area & Settings** | `GET/POST /my-area/watchlist`, `DELETE /my-area/watchlist/{district_code}`, `GET/PUT /my-area/settings` | Core Backend | `AUTH`, `ADMIN`, `CIT` |
| **Schema Inspector** | `GET /tables`, `GET /tables/{table_name}` | Core Backend | `AUTH`, `ADMIN`, `RES` |
| **Health** | `GET /health` | DevOps | Public |

---

## 4. Key Payload Examples (For Backend & ML Teams)

### A. `GET /api/v1/hazards/stations/UK-RUD-04/hydrograph` (`HM-01` Dual-Axis Chart)
```json
{
  "station_id": "UK-RUD-04",
  "station_name": "Basukedar / Kedarnath AWS+CWC",
  "catchment": "Mandakini",
  "warning_level_m": 624.5,
  "danger_level_m": 626.0,
  "rainfall_trigger_mm_hr": 64.5,
  "lineage_rainfall": "LIVE-SENSOR",
  "lineage_stage": "LIVE-SENSOR",
  "hourly_labels": ["12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
  "hourly_rain_mm": [14.2, 22.8, 38.5, 56.0, 74.1, 82.4, 68.0, 51.3],
  "hourly_stage_m": [622.4, 623.1, 624.0, 624.9, 625.8, 626.9, 627.8, 628.2]
}
```

### B. `POST /api/v1/social/dispatch` (`SMI-01` Tactical Dispatch)
```json
// Request
{
  "post_id": "SOC-2026-001",
  "cluster_id": "CLU-NH58-BYASI",
  "unit_type": "SDRF",
  "corridor": "NH-58",
  "priority": "IMMEDIATE",
  "notes": "3 pilgrim buses trapped near KM 31; clear boulder debris"
}

// Response (200 OK)
{
  "dispatch_id": "DSP-2026-SDRF-04",
  "status": "DISPATCHED",
  "unit_type": "SDRF",
  "cluster_id": "CLU-NH58-BYASI",
  "corridor": "NH-58",
  "authorized_by": "Ashutosh Kanojia (LVL 4+)",
  "timestamp_iso": "2026-10-24T18:35:00Z"
}
```

### C. `GET /api/v1/multimodal/events/EV-2026-0814-FLD/knowledge-graph` (`MEI-01`)
```json
{
  "event_id": "EV-2026-0814-FLD",
  "nodes": [
    { "id": "KG-CATCHMENT", "entity_type": "Catchment", "label": "Mandakini Basin", "status": "Red Alert" },
    { "id": "KG-SENSOR", "entity_type": "Sensor", "label": "UK-RUD-04 (82.4 mm/hr)", "status": "Breach" },
    { "id": "KG-SAR", "entity_type": "SAR_Polygon", "label": "EOS-04 Scarp (-4.2 dB)", "status": "Confirmed" }
  ],
  "edges": [
    { "source": "KG-CATCHMENT", "target": "KG-SENSOR", "relation": "Drains runoff into gauge", "epistemic_type": "confirmed" },
    { "source": "KG-SAR", "target": "KG-EVENT", "relation": "Delineated spatial scarp & flood polygon for", "epistemic_type": "inferred" }
  ]
}
```
