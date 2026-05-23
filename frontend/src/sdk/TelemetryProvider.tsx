import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router-dom";
import type {
  BackendRiskResponse,
  DemoScenario,
  FeaturePreview,
  TelemetryEvent,
  TelemetryIngestResponse,
} from "../types";
import { deleteTelemetrySession, fetchSessionFeatures, fetchSessionRisk } from "../utils/api";
import {
  clearTelemetryBuffer,
  createSessionId,
  createTelemetryEvent,
  flushTelemetry as flushTelemetryBuffer,
  getPageIdFromPath,
  getTelemetryBuffer,
  recordTelemetryEvent,
  sanitizePath,
  startTelemetry,
  stopTelemetry,
} from "./telemetry";

type CustomTelemetryExtra = Record<string, string | number | boolean | null>;

type TelemetryContextValue = {
  sessionId: string;
  events: TelemetryEvent[];
  isCapturing: boolean;
  eventCount: number;
  lastFlushAt: number;
  latestRiskPreview: BackendRiskResponse | null;
  latestFeaturePreview: FeaturePreview | null;
  backendConnected: boolean;
  lastFlushStatus: string;
  privacyWarnings: string[];
  lastIngestResponse: TelemetryIngestResponse | null;
  activeScenario: DemoScenario;
  setActiveScenario: (scenario: DemoScenario) => void;
  flushTelemetry: () => Promise<void>;
  clearTelemetry: () => void;
  resetTelemetrySession: () => Promise<void>;
  addCustomEvent: (eventType: string, extra?: CustomTelemetryExtra) => void;
  refreshRiskFromBackend: () => Promise<void>;
};

const TelemetryContext = createContext<TelemetryContextValue | null>(null);
const scenarioKey = "webshield-ato-demo-scenario";

const readStoredScenario = (): DemoScenario => {
  const stored = localStorage.getItem(scenarioKey);
  if (
    stored === "genuine_user" ||
    stored === "stolen_credentials" ||
    stored === "post_login_fraud"
  ) {
    return stored;
  }
  return "genuine_user";
};

export function TelemetryProvider({ children }: PropsWithChildren) {
  const location = useLocation();
  const [sessionId] = useState(() => createSessionId());
  const [events, setEvents] = useState<TelemetryEvent[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [eventCount, setEventCount] = useState(0);
  const [lastFlushAt, setLastFlushAt] = useState(0);
  const [latestRiskPreview, setLatestRiskPreview] = useState<BackendRiskResponse | null>(null);
  const [latestFeaturePreview, setLatestFeaturePreview] = useState<FeaturePreview | null>(null);
  const [backendConnected, setBackendConnected] = useState(false);
  const [lastFlushStatus, setLastFlushStatus] = useState("No telemetry flushed yet");
  const [privacyWarnings, setPrivacyWarnings] = useState<string[]>([]);
  const [lastIngestResponse, setLastIngestResponse] = useState<TelemetryIngestResponse | null>(null);
  const [activeScenario, setActiveScenarioState] = useState<DemoScenario>(readStoredScenario);
  const previousPathRef = useRef(sanitizePath(location.pathname));
  const flushInFlightRef = useRef(false);

  const recordEvent = useCallback((event: TelemetryEvent) => {
    setEvents((current) => [...current, event].slice(-80));
    setEventCount((count) => count + 1);
  }, []);

  const addCustomEvent = useCallback(
    (eventType: string, extra?: CustomTelemetryExtra) => {
      const event = createTelemetryEvent({
        sessionId,
        eventType,
        pageId: getPageIdFromPath(window.location.pathname),
        extra,
      });
      recordTelemetryEvent(event, recordEvent);
    },
    [recordEvent, sessionId],
  );

  const setActiveScenario = useCallback(
    (scenario: DemoScenario) => {
      setActiveScenarioState(scenario);
      localStorage.setItem(scenarioKey, scenario);
      const event = createTelemetryEvent({
        sessionId,
        eventType: "custom",
        pageId: getPageIdFromPath(window.location.pathname),
        extra: {
          scenario,
          demo_marker: true,
        },
      });
      recordTelemetryEvent(event, recordEvent);
    },
    [recordEvent, sessionId],
  );

  const refreshRiskFromBackend = useCallback(async () => {
    const [riskResult, featureResult] = await Promise.all([
      fetchSessionRisk(sessionId),
      fetchSessionFeatures(sessionId),
    ]);

    if (riskResult.ok) {
      setLatestRiskPreview(riskResult.data);
      setBackendConnected(true);
      setLastFlushStatus("Backend risk refreshed");
    } else {
      setBackendConnected(false);
      setLastFlushStatus(`Backend offline / using local demo state: ${riskResult.error}`);
    }

    if (featureResult.ok) {
      setLatestFeaturePreview(featureResult.data);
    }
  }, [sessionId]);

  const flushTelemetry = useCallback(async () => {
    if (flushInFlightRef.current) return;
    const pendingEvents = getTelemetryBuffer().events.length;
    if (pendingEvents === 0) {
      setLastFlushStatus("No pending telemetry to flush");
      return;
    }

    flushInFlightRef.current = true;
    const result = await flushTelemetryBuffer(sessionId);
    flushInFlightRef.current = false;
    setLastFlushAt(Date.now());

    if (result.ok) {
      setBackendConnected(true);
      if (result.response) {
        setLastIngestResponse(result.response);
        setPrivacyWarnings(result.response.privacyWarnings);
        if (result.response.riskPreview) {
          setLatestRiskPreview(result.response.riskPreview);
        }
        setLastFlushStatus(
          `Flushed ${result.response.acceptedEvents} accepted / ${result.response.rejectedEvents} rejected`,
        );
      } else {
        setLastFlushStatus(`Flushed ${result.sentEvents} telemetry events`);
      }
      return;
    }

    setBackendConnected(false);
    setLastFlushStatus(`Backend offline / using local demo state: ${result.error}`);
  }, [sessionId]);

  const clearTelemetry = useCallback(() => {
    clearTelemetryBuffer();
    setEvents([]);
    setEventCount(0);
    setLastFlushAt(0);
    setLastIngestResponse(null);
    setLatestRiskPreview(null);
    setLatestFeaturePreview(null);
    setPrivacyWarnings([]);
    setLastFlushStatus("Debug buffer cleared");
  }, []);

  const resetTelemetrySession = useCallback(async () => {
    clearTelemetryBuffer();
    setEvents([]);
    setEventCount(0);
    setLastFlushAt(0);
    setLatestRiskPreview(null);
    setLatestFeaturePreview(null);
    setLastIngestResponse(null);
    setPrivacyWarnings([]);
    setActiveScenarioState("genuine_user");
    localStorage.removeItem(scenarioKey);

    const result = await deleteTelemetrySession(sessionId);
    if (result.ok) {
      setBackendConnected(true);
      setLastFlushStatus(
        result.data.status === "cleared"
          ? "Demo reset complete; backend session cleared"
          : "Demo reset complete; backend session was already clean",
      );
      return;
    }

    setBackendConnected(false);
    setLastFlushStatus(`Demo reset complete; backend offline: ${result.error}`);
  }, [sessionId]);

  useEffect(() => {
    const stop = startTelemetry({
      sessionId,
      onEvent: recordEvent,
    });
    setIsCapturing(true);
    setEvents(getTelemetryBuffer().recentEvents);

    return () => {
      stop();
      stopTelemetry();
      setIsCapturing(false);
    };
  }, [recordEvent, sessionId]);

  useEffect(() => {
    const previousPath = previousPathRef.current;
    const nextPath = sanitizePath(location.pathname);
    if (previousPath === nextPath) return;

    const routeEvent = createTelemetryEvent({
      sessionId,
      eventType: "route_change",
      pageId: getPageIdFromPath(nextPath),
      routeFrom: getPageIdFromPath(previousPath),
      routeTo: getPageIdFromPath(nextPath),
    });

    recordTelemetryEvent(routeEvent, recordEvent);
    previousPathRef.current = nextPath;
  }, [location.pathname, recordEvent, sessionId]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (getTelemetryBuffer().events.length > 0) {
        void flushTelemetry();
      }
    }, 2000);

    return () => window.clearInterval(intervalId);
  }, [flushTelemetry]);

  const value = useMemo<TelemetryContextValue>(
    () => ({
      sessionId,
      events,
      isCapturing,
      eventCount,
      lastFlushAt,
      latestRiskPreview,
      latestFeaturePreview,
      backendConnected,
      lastFlushStatus,
      privacyWarnings,
      lastIngestResponse,
      activeScenario,
      setActiveScenario,
      flushTelemetry,
      clearTelemetry,
      resetTelemetrySession,
      addCustomEvent,
      refreshRiskFromBackend,
    }),
    [
      addCustomEvent,
      clearTelemetry,
      eventCount,
      events,
      flushTelemetry,
      resetTelemetrySession,
      isCapturing,
      lastFlushAt,
      latestFeaturePreview,
      latestRiskPreview,
      backendConnected,
      lastFlushStatus,
      privacyWarnings,
      lastIngestResponse,
      activeScenario,
      setActiveScenario,
      refreshRiskFromBackend,
      sessionId,
    ],
  );

  return <TelemetryContext.Provider value={value}>{children}</TelemetryContext.Provider>;
}

export function useTelemetry() {
  const context = useContext(TelemetryContext);
  if (!context) {
    throw new Error("useTelemetry must be used within TelemetryProvider");
  }
  return context;
}
