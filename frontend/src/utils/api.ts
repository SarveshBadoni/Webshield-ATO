import type {
  BackendRiskResponse,
  FeaturePreview,
  TelemetryEvent,
  TelemetryIngestResponse,
} from "../types";

type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
export const API_BASE_URL = configuredBaseUrl.replace(/\/$/, "");

async function safeJsonRequest<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });

    if (!response.ok) {
      return { ok: false, error: `Backend returned ${response.status}` };
    }

    return { ok: true, data: (await response.json()) as T };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Backend request failed",
    };
  }
}

export function postTelemetryWindow(sessionId: string, events: TelemetryEvent[]) {
  return safeJsonRequest<TelemetryIngestResponse>("/api/telemetry/window", {
    method: "POST",
    body: JSON.stringify({
      sessionId,
      events,
      clientTs: Date.now(),
    }),
  });
}

export function fetchSessionRisk(sessionId: string) {
  return safeJsonRequest<BackendRiskResponse>(
    `/api/risk/session/${encodeURIComponent(sessionId)}`,
  );
}

export function fetchSessionFeatures(sessionId: string) {
  return safeJsonRequest<FeaturePreview>(
    `/api/risk/features/${encodeURIComponent(sessionId)}`,
  );
}

export function deleteTelemetrySession(sessionId: string) {
  return safeJsonRequest<{ status: string; sessionId: string }>(
    `/api/telemetry/session/${encodeURIComponent(sessionId)}`,
    {
      method: "DELETE",
    },
  );
}
