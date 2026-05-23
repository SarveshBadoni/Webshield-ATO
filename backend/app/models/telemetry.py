from typing import Any, Dict, List, Optional, Union

from pydantic import BaseModel, Field, create_model

from app.models.risk import RiskResponse


ALLOWED_EVENT_TYPES = set(
    [
        "keydown",
        "keyup",
        "paste",
        "mousemove",
        "mousedown",
        "mouseup",
        "click",
        "scroll",
        "focus",
        "blur",
        "visibilitychange",
        "route_change",
        "custom",
        "login_attempt",
        "login_success",
        "beneficiary_add_attempt",
        "beneficiary_added",
        "transfer_attempt",
        "transfer_submitted",
        "policy_action_displayed",
    ]
)

ALLOWED_FIELD_BUCKETS = set(
    [
        "customer_id",
        "password",
        "amount",
        "beneficiary",
        "ifsc",
        "search",
        "generic_input",
        "unknown",
    ]
)

ALLOWED_KEY_BUCKETS = set(
    [
        "alpha",
        "digit",
        "backspace",
        "enter",
        "tab",
        "shift",
        "control",
        "symbol",
        "other",
    ]
)

SENSITIVE_EXTRA_KEYS = set(
    [
        "rawpassword",
        "password",
        "otp",
        "rawtext",
        "typedtext",
        "accountnumber",
        "fullaccountnumber",
        "screenx",
        "screeny",
        "clientx",
        "clienty",
        "rawx",
        "rawy",
    ]
)


class StrictTelemetryModel(BaseModel):
    class Config:
        extra = "forbid"


ExtraValue = Union[str, int, float, bool, None]

TelemetryEvent = create_model(
    "TelemetryEvent",
    __base__=StrictTelemetryModel,
    id=(str, ...),
    sessionId=(str, ...),
    ts=(Union[int, float], ...),
    eventType=(str, ...),
    pageId=(str, ...),
    fieldBucket=(Optional[str], None),
    keyBucket=(Optional[str], None),
    deltaTMs=(Optional[float], None),
    xNorm=(Optional[float], None),
    yNorm=(Optional[float], None),
    scrollDeltaY=(Optional[float], None),
    pasteFlag=(Optional[bool], None),
    autofillFlag=(Optional[bool], None),
    visibilityState=(Optional[str], None),
    routeFrom=(Optional[str], None),
    routeTo=(Optional[str], None),
    extra=(Optional[Dict[str, ExtraValue]], None),
)

TelemetryWindowRequest = create_model(
    "TelemetryWindowRequest",
    __base__=StrictTelemetryModel,
    sessionId=(str, ...),
    events=(List[TelemetryEvent], Field(default_factory=list)),
    clientTs=(Optional[float], None),
)

TelemetryIngestResponse = create_model(
    "TelemetryIngestResponse",
    __base__=StrictTelemetryModel,
    status=(str, ...),
    sessionId=(str, ...),
    acceptedEvents=(int, ...),
    rejectedEvents=(int, ...),
    totalSessionEvents=(int, ...),
    privacyWarnings=(List[str], Field(default_factory=list)),
    riskPreview=(Optional[RiskResponse], None),
)


def has_sensitive_extra_key(extra):
    if not extra:
        return False
    for key in extra.keys():
        normalized_key = str(key).replace("_", "").replace("-", "").lower()
        if normalized_key in SENSITIVE_EXTRA_KEYS:
            return True
    return False


def is_simple_extra(extra):
    if extra is None:
        return True
    for value in extra.values():
        if value is not None and not isinstance(value, (str, int, float, bool)):
            return False
    return True


def event_to_dict(event):
    if hasattr(event, "model_dump"):
        return event.model_dump()
    return event.dict()
