import { scenarioDetails } from "../components/DemoScenarioPanel";
import ReasonCodes from "../components/ReasonCodes";
import RiskBreakdown from "../components/RiskBreakdown";
import RiskScoreCard from "../components/RiskScoreCard";
import Timeline from "../components/Timeline";
import { useTelemetry } from "../sdk/TelemetryProvider";
import type { RiskState, TelemetryEvent, TimelineEvent } from "../types";
import { backendRiskToRiskState, formatBackendPolicy } from "../utils/riskMapping";

type RiskDashboardPageProps = {
  risk: RiskState;
};

function RiskDashboardPage({ risk }: RiskDashboardPageProps) {
  const {
    sessionId,
    events,
    activeScenario,
    latestRiskPreview,
    latestFeaturePreview,
    backendConnected,
    privacyWarnings,
    flushTelemetry,
    refreshRiskFromBackend,
  } = useTelemetry();
  const hasBackendRisk = backendConnected && latestRiskPreview;
  const displayRisk = hasBackendRisk ? backendRiskToRiskState(latestRiskPreview) : risk;
  const policyLabel = hasBackendRisk
    ? formatBackendPolicy(latestRiskPreview.policyAction)
    : displayRisk.policyAction;
  const actionTimeline = buildActionTimeline(events);
  const timelineEvents =
    actionTimeline.length > 0 ? [...displayRisk.timelineEvents, ...actionTimeline] : displayRisk.timelineEvents;

  return (
    <div className="page-stack">
      <section className="section-heading">
        <span className="eyebrow">Risk Operations</span>
        <h2>Live Session Risk Dashboard</h2>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <span className="eyebrow">Live Risk Explanation</span>
          <h2>{scenarioDetails[activeScenario].title}</h2>
        </div>
        <div className="status-stack">
          <span>Final risk score: {displayRisk.finalRiskScore}/100</span>
          <span>Policy action: {policyLabel}</span>
          <span>Backend status: {backendConnected ? "connected" : "offline / local fallback"}</span>
          <span>Telemetry summary: privacy-safe metadata only, no typed values stored</span>
        </div>
      </section>

      <section className="panel backend-panel">
        <div>
          <span className="eyebrow">Backend Integration</span>
          <h2>{backendConnected ? "Backend connected" : "Backend offline / local demo risk"}</h2>
          <code className="telemetry-session">{sessionId}</code>
          {hasBackendRisk && <p>{latestRiskPreview.explanation}</p>}
        </div>
        <div className="button-row">
          <button className="primary-button" type="button" onClick={() => void flushTelemetry()}>
            Flush Telemetry Now
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={() => void refreshRiskFromBackend()}
          >
            Refresh Risk From Backend
          </button>
        </div>
      </section>

      <section className="grid two">
        <RiskScoreCard
          risk={displayRisk}
          sourceLabel={hasBackendRisk ? "backend risk preview" : "local demo risk"}
          policyLabel={policyLabel}
        />
        <RiskBreakdown risk={displayRisk} />
      </section>

      <section className="grid two align-start">
        <ReasonCodes codes={displayRisk.reasonCodes} />
        <Timeline events={timelineEvents} />
      </section>

      <section className="panel checklist-card">
        <div className="panel-heading">
          <span className="eyebrow">Presenter Flow</span>
          <h2>Judge Demo Checklist</h2>
        </div>
        <ol>
          <li>Observe telemetry events.</li>
          <li>Trigger suspicious login.</li>
          <li>Add new beneficiary.</li>
          <li>Trigger high-risk transfer.</li>
          <li>Watch risk score and decision change.</li>
        </ol>
      </section>

      {privacyWarnings.length > 0 && (
        <section className="panel">
          <div className="panel-heading">
            <span className="eyebrow">Privacy Guardrails</span>
            <h2>Backend Warnings</h2>
          </div>
          <div className="warning-list">
            {privacyWarnings.map((warning) => (
              <span key={warning}>{warning.replace(/_/g, " ")}</span>
            ))}
          </div>
        </section>
      )}

      {latestFeaturePreview && (
        <section className="panel">
          <div className="panel-heading">
            <span className="eyebrow">Feature Extraction</span>
            <h2>Latest Backend Features</h2>
          </div>
          <div className="feature-grid">
            {Object.entries(latestFeaturePreview).map(([key, value]) => (
              <div className="feature-item" key={key}>
                <span>{key.replace(/_/g, " ")}</span>
                <strong>{String(value)}</strong>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function buildActionTimeline(events: TelemetryEvent[]): TimelineEvent[] {
  const labelMap: Record<string, string> = {
    custom: "Scenario selected",
    login_attempt: "Login attempted",
    login_success: "Login successful",
    beneficiary_add_attempt: "Beneficiary page opened",
    beneficiary_added: "New beneficiary added",
    transfer_attempt: "Transfer initiated",
    transfer_submitted: "High-risk transfer submitted",
    policy_action_displayed: "Policy action displayed",
    route_change: "Page transition",
  };

  return events
    .filter((event) => labelMap[event.eventType])
    .slice(-10)
    .map((event) => ({
      time: new Date(event.ts).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      label: labelMap[event.eventType],
      detail: event.extra?.scenario
        ? `Demo marker: ${String(event.extra.scenario).replace(/_/g, " ")}`
        : `Page: ${event.pageId}`,
      tone:
        event.eventType === "transfer_submitted" || event.extra?.high_risk_demo
          ? "danger"
          : event.eventType === "login_attempt" || event.eventType === "beneficiary_added"
            ? "watch"
            : "neutral",
    }));
}

export default RiskDashboardPage;
