import { useState } from "react";
import { Bug, ChevronDown, ChevronUp, Radio, Trash2, Upload } from "lucide-react";
import { scenarioDetails } from "./DemoScenarioPanel";
import { useTelemetry } from "../sdk/TelemetryProvider";

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function TelemetryDebugPanel() {
  const {
    sessionId,
    events,
    isCapturing,
    eventCount,
    lastFlushAt,
    backendConnected,
    lastFlushStatus,
    lastIngestResponse,
    privacyWarnings,
    activeScenario,
    flushTelemetry,
    clearTelemetry,
  } = useTelemetry();
  const [isOpen, setIsOpen] = useState(false);
  const recentEvents = events.slice(-15).reverse();

  return (
    <aside className={`telemetry-panel ${isOpen ? "open" : ""}`}>
      <button
        className="telemetry-toggle"
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
      >
        <Bug size={17} />
        Telemetry
        {isOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
      </button>

      {isOpen && (
        <div className="telemetry-body">
          <div className="telemetry-meta">
            <span>
              <Radio size={14} />
              {isCapturing ? "capturing" : "stopped"}
            </span>
            <span>{eventCount} events</span>
          </div>
          <code className="telemetry-session">{sessionId}</code>

          <div className={`backend-status ${backendConnected ? "good" : "watch"}`}>
            {backendConnected ? "Backend connected" : "Backend offline / local demo mode"}
          </div>
          <p className="telemetry-flush">Scenario: {scenarioDetails[activeScenario].title}</p>

          <div className="telemetry-actions">
            <button type="button" onClick={() => void flushTelemetry()}>
              <Upload size={14} />
              Flush telemetry
            </button>
            <button type="button" onClick={clearTelemetry}>
              <Trash2 size={14} />
              Clear debug buffer
            </button>
          </div>

          {lastFlushAt > 0 && (
            <p className="telemetry-flush">Last flush: {formatTime(lastFlushAt)}</p>
          )}
          <p className="telemetry-flush">{lastFlushStatus}</p>

          {lastIngestResponse && (
            <div className="telemetry-ingest">
              <span>Accepted: {lastIngestResponse.acceptedEvents}</span>
              <span>Rejected: {lastIngestResponse.rejectedEvents}</span>
              <span>Backend total: {lastIngestResponse.totalSessionEvents}</span>
            </div>
          )}

          {privacyWarnings.length > 0 && (
            <div className="warning-list compact">
              {privacyWarnings.map((warning) => (
                <span key={warning}>{warning.replace(/_/g, " ")}</span>
              ))}
            </div>
          )}

          <div className="telemetry-events">
            {recentEvents.length === 0 ? (
              <p className="telemetry-empty">No events captured yet.</p>
            ) : (
              recentEvents.map((event) => (
                <article className="telemetry-event" key={event.id}>
                  <div>
                    <strong>{event.eventType}</strong>
                    <span>{formatTime(event.ts)}</span>
                  </div>
                  <p>
                    {event.pageId}
                    {event.fieldBucket ? ` · ${event.fieldBucket}` : ""}
                    {event.keyBucket ? ` · ${event.keyBucket}` : ""}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

export default TelemetryDebugPanel;
