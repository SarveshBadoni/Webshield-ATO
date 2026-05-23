import type { TelemetryEvent, TelemetryIngestResponse } from "../types";
import { postTelemetryWindow } from "../utils/api";

type SafeFieldBucket =
  | "customer_id"
  | "password"
  | "amount"
  | "beneficiary"
  | "ifsc"
  | "search"
  | "generic_input"
  | "unknown";

type SafeKeyBucket =
  | "alpha"
  | "digit"
  | "backspace"
  | "enter"
  | "tab"
  | "shift"
  | "control"
  | "symbol"
  | "other";

type TelemetryStartOptions = {
  sessionId: string;
  onEvent?: (event: TelemetryEvent) => void;
};

export type TelemetryFlushResult = {
  ok: boolean;
  sentEvents: number;
  pendingEvents: number;
  response?: TelemetryIngestResponse;
  error?: string;
};

const maxBufferEvents = 500;
const maxRecentEvents = 80;
const mousemoveThrottleMs = 100;

let telemetryBuffer: TelemetryEvent[] = [];
let recentEventsBuffer: TelemetryEvent[] = [];
let stopHandlers: Array<() => void> = [];
let activeSessionId = "";
let lastKeyEventAt = 0;
let lastMouseMoveAt = 0;
let lastPasteAt = 0;
let lastScrollY = 0;

const safeFieldBuckets = new Set<SafeFieldBucket>([
  "customer_id",
  "password",
  "amount",
  "beneficiary",
  "ifsc",
  "search",
  "generic_input",
  "unknown",
]);

export function createSessionId() {
  const randomPart =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
  return `wsato_${Date.now()}_${randomPart}`;
}

export function sanitizePath(path: string) {
  const pathOnly = path.split("?")[0].split("#")[0] || "/";
  return pathOnly.replace(/\/+/g, "/");
}

export function getPageIdFromPath(pathname: string) {
  const path = sanitizePath(pathname);
  if (path === "/") return "login";
  if (path.startsWith("/dashboard")) return "dashboard";
  if (path.startsWith("/beneficiaries")) return "beneficiary_management";
  if (path.startsWith("/transfer")) return "transfer";
  if (path.startsWith("/confirmation")) return "transfer_confirmation";
  if (path.startsWith("/risk")) return "risk_dashboard";
  return "unknown";
}

export function getFieldBucket(target: EventTarget | null): SafeFieldBucket {
  if (!(target instanceof HTMLElement)) return "unknown";

  const declaredBucket = target.dataset.fieldBucket;
  if (declaredBucket && safeFieldBuckets.has(declaredBucket as SafeFieldBucket)) {
    return declaredBucket as SafeFieldBucket;
  }

  const input = target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  const descriptor = [
    input.getAttribute("name"),
    input.getAttribute("id"),
    input.getAttribute("type"),
    input.getAttribute("autocomplete"),
    input.getAttribute("aria-label"),
    input.getAttribute("placeholder"),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (target instanceof HTMLInputElement && target.type === "password") return "password";
  if (descriptor.includes("customer")) return "customer_id";
  if (descriptor.includes("amount")) return "amount";
  if (descriptor.includes("beneficiary") || descriptor.includes("payee")) return "beneficiary";
  if (descriptor.includes("ifsc")) return "ifsc";
  if (descriptor.includes("search")) return "search";
  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLTextAreaElement
  ) {
    return "generic_input";
  }

  return "unknown";
}

export function getKeyBucket(key: string): SafeKeyBucket {
  if (key === "Backspace") return "backspace";
  if (key === "Enter") return "enter";
  if (key === "Tab") return "tab";
  if (key === "Shift") return "shift";
  if (key === "Control" || key === "Meta" || key === "Alt") return "control";
  if (/^[a-z]$/i.test(key)) return "alpha";
  if (/^\d$/.test(key)) return "digit";
  if (key.length === 1) return "symbol";
  return "other";
}

export function createTelemetryEvent(
  event: Omit<TelemetryEvent, "id" | "sessionId" | "ts"> & {
    id?: string;
    sessionId?: string;
    ts?: number;
  },
): TelemetryEvent {
  return {
    id: event.id ?? `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    sessionId: event.sessionId ?? activeSessionId,
    ts: event.ts ?? Date.now(),
    ...event,
  };
}

function normalizePointer(event: MouseEvent) {
  const width = Math.max(window.innerWidth || 1, 1);
  const height = Math.max(window.innerHeight || 1, 1);
  return {
    xNorm: Number(Math.min(Math.max(event.clientX / width, 0), 1).toFixed(4)),
    yNorm: Number(Math.min(Math.max(event.clientY / height, 0), 1).toFixed(4)),
  };
}

function pushTelemetry(event: TelemetryEvent, onEvent?: (event: TelemetryEvent) => void) {
  telemetryBuffer = [...telemetryBuffer, event].slice(-maxBufferEvents);
  recentEventsBuffer = [...recentEventsBuffer, event].slice(-maxRecentEvents);
  onEvent?.(event);
}

export function recordTelemetryEvent(
  event: TelemetryEvent,
  onEvent?: (event: TelemetryEvent) => void,
) {
  pushTelemetry(event, onEvent);
}

export function startTelemetry({ sessionId, onEvent }: TelemetryStartOptions) {
  stopTelemetry();
  activeSessionId = sessionId;
  lastScrollY = window.scrollY;

  const addSafeEvent = (
    event: Omit<TelemetryEvent, "id" | "sessionId" | "ts"> & {
      ts?: number;
    },
  ) => pushTelemetry(createTelemetryEvent(event), onEvent);

  const keyboardHandler = (event: KeyboardEvent) => {
    const ts = Date.now();
    const deltaTMs = lastKeyEventAt > 0 ? ts - lastKeyEventAt : undefined;
    lastKeyEventAt = ts;

    addSafeEvent({
      ts,
      eventType: event.type,
      pageId: getPageIdFromPath(window.location.pathname),
      fieldBucket: getFieldBucket(event.target),
      keyBucket: getKeyBucket(event.key),
      deltaTMs,
      pasteFlag: ts - lastPasteAt < 1000,
    });
  };

  const pasteHandler = (event: ClipboardEvent) => {
    lastPasteAt = Date.now();
    addSafeEvent({
      ts: lastPasteAt,
      eventType: "paste",
      pageId: getPageIdFromPath(window.location.pathname),
      fieldBucket: getFieldBucket(event.target),
      pasteFlag: true,
    });
  };

  const pointerHandler = (event: MouseEvent) => {
    const ts = Date.now();
    if (event.type === "mousemove" && ts - lastMouseMoveAt < mousemoveThrottleMs) return;
    if (event.type === "mousemove") lastMouseMoveAt = ts;

    addSafeEvent({
      ts,
      eventType: event.type,
      pageId: getPageIdFromPath(window.location.pathname),
      fieldBucket: getFieldBucket(event.target),
      ...normalizePointer(event),
    });
  };

  const scrollHandler = () => {
    const currentScrollY = window.scrollY;
    const scrollDeltaY = Number((currentScrollY - lastScrollY).toFixed(2));
    lastScrollY = currentScrollY;
    addSafeEvent({
      eventType: "scroll",
      pageId: getPageIdFromPath(window.location.pathname),
      scrollDeltaY,
    });
  };

  const focusHandler = (event: FocusEvent) => {
    addSafeEvent({
      eventType: event.type,
      pageId: getPageIdFromPath(window.location.pathname),
      fieldBucket: getFieldBucket(event.target),
      autofillFlag: false,
    });
  };

  const visibilityHandler = () => {
    addSafeEvent({
      eventType: "visibilitychange",
      pageId: getPageIdFromPath(window.location.pathname),
      visibilityState: document.visibilityState,
    });
  };

  window.addEventListener("keydown", keyboardHandler, true);
  window.addEventListener("keyup", keyboardHandler, true);
  window.addEventListener("paste", pasteHandler, true);
  window.addEventListener("mousemove", pointerHandler, true);
  window.addEventListener("mousedown", pointerHandler, true);
  window.addEventListener("mouseup", pointerHandler, true);
  window.addEventListener("click", pointerHandler, true);
  window.addEventListener("scroll", scrollHandler, { passive: true });
  window.addEventListener("focus", focusHandler, true);
  window.addEventListener("blur", focusHandler, true);
  document.addEventListener("visibilitychange", visibilityHandler);

  stopHandlers = [
    () => window.removeEventListener("keydown", keyboardHandler, true),
    () => window.removeEventListener("keyup", keyboardHandler, true),
    () => window.removeEventListener("paste", pasteHandler, true),
    () => window.removeEventListener("mousemove", pointerHandler, true),
    () => window.removeEventListener("mousedown", pointerHandler, true),
    () => window.removeEventListener("mouseup", pointerHandler, true),
    () => window.removeEventListener("click", pointerHandler, true),
    () => window.removeEventListener("scroll", scrollHandler),
    () => window.removeEventListener("focus", focusHandler, true),
    () => window.removeEventListener("blur", focusHandler, true),
    () => document.removeEventListener("visibilitychange", visibilityHandler),
  ];

  return stopTelemetry;
}

export function stopTelemetry() {
  stopHandlers.forEach((handler) => handler());
  stopHandlers = [];
}

export function getTelemetryBuffer() {
  return {
    events: telemetryBuffer,
    recentEvents: recentEventsBuffer,
  };
}

export function clearTelemetryBuffer() {
  telemetryBuffer = [];
  recentEventsBuffer = [];
}

export async function sendTelemetryWindow(sessionId: string, events: TelemetryEvent[]) {
  if (events.length === 0) {
    return {
      ok: true,
      sentEvents: 0,
      pendingEvents: telemetryBuffer.length,
    } satisfies TelemetryFlushResult;
  }

  const result = await postTelemetryWindow(sessionId, events);
  if (!result.ok) {
    console.warn(`[WebShield-ATO] telemetry flush failed: ${result.error}`);
    return {
      ok: false,
      sentEvents: 0,
      pendingEvents: telemetryBuffer.length,
      error: result.error,
    } satisfies TelemetryFlushResult;
  }

  return {
    ok: true,
    sentEvents: events.length,
    pendingEvents: telemetryBuffer.length,
    response: result.data,
  } satisfies TelemetryFlushResult;
}

export async function flushTelemetry(sessionId = activeSessionId): Promise<TelemetryFlushResult> {
  const events = [...telemetryBuffer];
  if (events.length === 0) {
    return {
      ok: true,
      sentEvents: 0,
      pendingEvents: telemetryBuffer.length,
    };
  }

  const result = await sendTelemetryWindow(sessionId, events);
  if (result.ok) {
    const sentIds = new Set(events.map((event) => event.id));
    telemetryBuffer = telemetryBuffer.filter((event) => !sentIds.has(event.id));
    return {
      ...result,
      pendingEvents: telemetryBuffer.length,
    };
  }

  return {
    ...result,
    pendingEvents: telemetryBuffer.length,
  };
}
