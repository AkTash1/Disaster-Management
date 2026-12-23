"""
Auth & 6-Role RBAC Contract Endpoints (SRS v3.0).
Target Production Owner: Core Backend Team (Django Auth + JWT + DRF Permissions).
"""

from typing import Dict, List, Literal
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()

RoleId = Literal["authority", "analyst", "response", "researcher", "data-admin", "citizen"]


class RoleDefinition(BaseModel):
    role_id: RoleId = Field(..., examples=["authority"])
    role_title: str = Field(..., examples=["Disaster Management Authority"])
    authority_level: str = Field(..., examples=["LEVEL 5 · EXECUTIVE COMMAND"])
    clearance_level: int = Field(..., ge=1, le=5, examples=[5])
    sla_target: str = Field(..., examples=["Immediate (< 5 mins)"])
    default_view: str = Field(..., examples=["multimodal-intelligence"])
    allowed_views: List[str]
    allowed_actions: List[str]
    suppress_internal_alerts: bool = False


class UserSessionResponse(BaseModel):
    user_id: str = Field(..., examples=["usr-ak-001"])
    full_name: str = Field(..., examples=["Ashutosh Kanojia"])
    initials: str = Field(..., examples=["AK"])
    active_role: RoleDefinition
    jwt_contract_note: str = Field(
        default="In Django DRF production, role_id & clearance_level are verified via signed JWT Bearer claims."
    )


ROLES_CATALOG: Dict[str, RoleDefinition] = {
    "authority": RoleDefinition(
        role_id="authority",
        role_title="Disaster Management Authority",
        authority_level="LEVEL 5 · EXECUTIVE COMMAND",
        clearance_level=5,
        sla_target="Immediate (< 5 mins)",
        default_view="multimodal-intelligence",
        allowed_views=[
            "overview", "map-explorer", "events", "modality-events", "event-groups",
            "reports", "history", "preparedness", "ask", "my-area", "settings", "help",
            "role-command", "hazard-monitoring", "social-intelligence", "multimodal-intelligence",
        ],
        allowed_actions=[
            "evacuation.authorize", "alert.broadcast_cap", "forces.mobilize",
            "sitrep.sign_off", "social.verify", "social.dispatch", "rumor.counter_alert",
        ],
        suppress_internal_alerts=False,
    ),
    "analyst": RoleDefinition(
        role_id="analyst",
        role_title="Hazard Analyst",
        authority_level="LEVEL 4 · SCIENTIFIC CALIBRATION",
        clearance_level=4,
        sla_target="High (1h – 6h cycles)",
        default_view="hazard-monitoring",
        allowed_views=[
            "overview", "map-explorer", "modality-events", "history",
            "hazard-monitoring", "multimodal-intelligence", "help",
        ],
        allowed_actions=["hazard.validate_breach", "hazard.calibrate_threshold", "sar.verify_polygon"],
        suppress_internal_alerts=False,
    ),
    "response": RoleDefinition(
        role_id="response",
        role_title="Emergency Response Team",
        authority_level="LEVEL 4 · TACTICAL DISPATCH",
        clearance_level=4,
        sla_target="Critical (< 15 mins)",
        default_view="social-intelligence",
        allowed_views=[
            "overview", "map-explorer", "events", "preparedness",
            "social-intelligence", "multimodal-intelligence", "help",
        ],
        allowed_actions=["social.verify", "social.dispatch", "shelter.allocate"],
        suppress_internal_alerts=False,
    ),
    "researcher": RoleDefinition(
        role_id="researcher",
        role_title="Disaster Researcher",
        authority_level="LEVEL 3 · RESEARCH SANDBOX",
        clearance_level=3,
        sla_target="Deliberate (Post-event / Batch)",
        default_view="multimodal-intelligence",
        allowed_views=[
            "overview", "history", "reports", "ask",
            "hazard-monitoring", "multimodal-intelligence", "help",
        ],
        allowed_actions=["dataset.export", "sitrep.export_readonly", "model.benchmark"],
        suppress_internal_alerts=False,
    ),
    "data-admin": RoleDefinition(
        role_id="data-admin",
        role_title="Data Administrator",
        authority_level="LEVEL 5 · PIPELINE ADMIN",
        clearance_level=5,
        sla_target="Continuous (24/7 Monitoring)",
        default_view="role-command",
        allowed_views=[
            "overview", "modality-events", "role-command",
            "hazard-monitoring", "social-intelligence", "settings", "help",
        ],
        allowed_actions=["sensor.quarantine", "worker.restart", "index.rebuild", "queue.flush"],
        suppress_internal_alerts=False,
    ),
    "citizen": RoleDefinition(
        role_id="citizen",
        role_title="Common Citizen (Public)",
        authority_level="LEVEL 1 · PUBLIC CITIZEN",
        clearance_level=1,
        sla_target="High (Safety-Critical Advisories)",
        default_view="overview",
        allowed_views=[
            "overview", "events", "modality-events", "reports",
            "preparedness", "my-area", "ask", "help",
        ],
        allowed_actions=["sos.submit_public", "watchlist.manage"],
        suppress_internal_alerts=True,
    ),
}


@router.get("/auth/me", response_model=UserSessionResponse, summary="Get authenticated user & active RBAC clearance")
def get_current_session(
    x_active_role: RoleId = Header(default="authority", alias="X-Active-Role"),
) -> UserSessionResponse:
    """
    Returns the current operator profile, clearance level (LVL 1–5), allowed routes,
    and executable action permissions. In production Django DRF, derives role from JWT Bearer token.
    """
    return UserSessionResponse(
        user_id="usr-ak-001",
        full_name="Ashutosh Kanojia",
        initials="AK",
        active_role=ROLES_CATALOG[x_active_role],
    )


@router.get("/roles", response_model=List[RoleDefinition], summary="List all 6 SRS v3.0 stakeholder roles")
def list_roles() -> List[RoleDefinition]:
    """Returns the canonical 6-role RBAC matrix defined in SRS v3.0."""
    return list(ROLES_CATALOG.values())


@router.get("/roles/{role_id}/permissions", response_model=RoleDefinition, summary="Get RBAC route & action contract for a role")
def get_role_permissions(role_id: str) -> RoleDefinition:
    """Returns allowed frontend routes and API actions for a single role ID."""
    role = ROLES_CATALOG.get(role_id.lower())
    if not role:
        raise HTTPException(status_code=404, detail=f"Unknown role_id '{role_id}'. Expected one of: {list(ROLES_CATALOG.keys())}")
    return role
