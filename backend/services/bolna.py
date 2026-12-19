import os
from typing import Any, Dict, Optional

import httpx
from dotenv import load_dotenv

load_dotenv()

BOLNA_API_BASE = "https://api.bolna.ai"


def get_bolna_config() -> Dict[str, str]:
    return {
        "api_key": os.getenv("BOLNA_API_KEY", "").strip(),
        "inbound_agent_id": os.getenv("BOLNA_INBOUND_AGENT_ID", "").strip(),
        "outbound_agent_id": os.getenv("BOLNA_OUTBOUND_AGENT_ID", "").strip(),
    }


def _auth_headers(api_key: str) -> Dict[str, str]:
    return {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }


async def trigger_outbound_call(
    *,
    recipient_phone_number: str,
    user_data: Dict[str, Any],
    agent_id: Optional[str] = None,
) -> Dict[str, Any]:
    cfg = get_bolna_config()
    resolved_agent_id = (agent_id or cfg["outbound_agent_id"]).strip()
    if not cfg["api_key"] or not resolved_agent_id:
        return {
            "ok": False,
            "simulated": True,
            "error": "BOLNA_API_KEY or BOLNA_OUTBOUND_AGENT_ID is not configured.",
        }

    payload = {
        "agent_id": resolved_agent_id,
        "recipient_phone_number": recipient_phone_number,
        "user_data": user_data,
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{BOLNA_API_BASE}/call",
                headers=_auth_headers(cfg["api_key"]),
                json=payload,
            )
        data = response.json() if response.content else {}
        if response.is_success:
            return {"ok": True, "simulated": False, "data": data, "status_code": response.status_code}
        return {
            "ok": False,
            "simulated": False,
            "status_code": response.status_code,
            "error": data or response.text,
        }
    except Exception as exc:
        return {"ok": False, "simulated": False, "error": str(exc)}


async def create_web_call_session(
    *,
    user_data: Optional[Dict[str, Any]] = None,
    agent_id: Optional[str] = None,
) -> Dict[str, Any]:
    cfg = get_bolna_config()
    resolved_agent_id = (agent_id or cfg["inbound_agent_id"]).strip()
    if not cfg["api_key"] or not resolved_agent_id:
        return {
            "ok": False,
            "status_code": 400,
            "error": "BOLNA_API_KEY or BOLNA_INBOUND_AGENT_ID is not configured.",
        }

    payload: Dict[str, Any] = {"agent_id": resolved_agent_id}
    if user_data:
        payload["user_data"] = user_data

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{BOLNA_API_BASE}/web-call/session",
                headers=_auth_headers(cfg["api_key"]),
                json=payload,
            )
        data = response.json() if response.content else {}
        if response.is_success:
            return {"ok": True, "status_code": response.status_code, "data": data}
        return {
            "ok": False,
            "status_code": response.status_code,
            "error": data or response.text,
        }
    except Exception as exc:
        return {"ok": False, "status_code": 502, "error": str(exc)}


def _unwrap_value(val: Any) -> Any:
    if isinstance(val, dict) and "subjective" in val:
        return val["subjective"]
    return val


def flatten_extracted_data(extracted_data: Any) -> Dict[str, Any]:
    """Flatten Bolna extracted_data (handles both flat dicts and nested category dicts)."""
    flat: Dict[str, Any] = {}
    if not isinstance(extracted_data, dict):
        return flat

    for key, val in extracted_data.items():
        if isinstance(val, dict) and "subjective" not in val:
            for sub_key, sub_val in val.items():
                flat[sub_key] = _unwrap_value(sub_val)
                flat[sub_key.lower().replace(" ", "_")] = _unwrap_value(sub_val)
        else:
            unwrapped = _unwrap_value(val)
            flat[key] = unwrapped
            flat[key.lower().replace(" ", "_")] = unwrapped
    return flat


def extract_field(extracted_data: Any, *candidate_keys: str, default: Any = None) -> Any:
    flat = flatten_extracted_data(extracted_data)
    for key in candidate_keys:
        if key in flat and flat[key] not in (None, ""):
            return flat[key]
        norm_key = key.lower().replace(" ", "_")
        if norm_key in flat and flat[norm_key] not in (None, ""):
            return flat[norm_key]
    return default


def parse_boolean(value: Any) -> Optional[bool]:
    if isinstance(value, bool):
        return value
    if isinstance(value, str):
        lowered = value.strip().lower()
        if lowered in ("true", "yes", "fixed", "resolved", "1", "done"):
            return True
        if lowered in ("false", "no", "not fixed", "unresolved", "still leaking", "pending", "0"):
            return False
    return None
