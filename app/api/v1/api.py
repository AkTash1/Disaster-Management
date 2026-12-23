"""
Master API v1 Router aggregating all domain sub-routers.
"""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    tables,
    overview,
    map_explorer,
    events,
    modality_events,
    event_groups,
    reports,
    history,
    preparedness,
    ask,
    my_area,
    auth_rbac,
    hazards,
    social,
    multimodal,
    command,
)

api_router = APIRouter()

# Core Schema & Views 1–10
api_router.include_router(tables.router, prefix="/tables", tags=["Tables & Schema Inspection"])
api_router.include_router(overview.router, prefix="/overview", tags=["View 1: Overview"])
api_router.include_router(map_explorer.router, prefix="/map", tags=["View 2: Map Explorer"])
api_router.include_router(events.router, prefix="/events", tags=["View 3: Unified Events"])
api_router.include_router(modality_events.router, prefix="/modality-events", tags=["View 4: Modality Events"])
api_router.include_router(event_groups.router, prefix="/event-groups", tags=["View 5: Event Groups / Episodes"])
api_router.include_router(reports.router, prefix="/reports", tags=["View 6: Reports & Evidence"])
api_router.include_router(history.router, prefix="/history", tags=["View 7: History & Trends"])
api_router.include_router(preparedness.router, prefix="/preparedness", tags=["View 8: Preparedness & Response"])
api_router.include_router(ask.router, prefix="/ask", tags=["View 9: Ask (Evidence-Grounded Q&A)"])
api_router.include_router(my_area.router, prefix="/my-area", tags=["View 10: My Area & Settings"])

# SRS v3.0 Auth, RBAC & Specialized Intelligence Dashboards (HM-01, SMI-01, MEI-01, RAC-01)
api_router.include_router(auth_rbac.router, prefix="", tags=["Auth & 6-Role RBAC (SRS v3.0)"])
api_router.include_router(hazards.router, prefix="/hazards", tags=["HM-01: Hazard Monitoring & Hydro-Met"])
api_router.include_router(social.router, prefix="/social", tags=["SMI-01: Social Media Intelligence"])
api_router.include_router(multimodal.router, prefix="/multimodal", tags=["MEI-01: Multimodal Event Dossier"])
api_router.include_router(command.router, prefix="/command", tags=["RAC-01: Command Hub & Audit Log"])
