import {
  Activity,
  Banknote,
  Gauge,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import DemoScenarioPanel from "./DemoScenarioPanel";
import { useTelemetry } from "../sdk/TelemetryProvider";
import type { RiskState, SessionState } from "../types";
import { actionTone } from "../utils/mockRisk";
import { scenarioDetails } from "./DemoScenarioPanel";

type LayoutProps = {
  onResetDemo: () => void;
  risk: RiskState;
  setRisk: (risk: RiskState) => void;
  session: SessionState | null;
};

function Layout({ onResetDemo, risk, setRisk, session }: LayoutProps) {
  const navigate = useNavigate();
  const { activeScenario, eventCount, isCapturing } = useTelemetry();

  const signOut = () => {
    localStorage.removeItem("webshield-ato-session");
    navigate("/", { replace: true });
    window.location.reload();
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <ShieldCheck size={24} />
          </div>
          <div>
            <strong>WebShield-ATO</strong>
            <span>Banking Shield</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="Primary">
          <NavLink to="/dashboard">
            <LayoutDashboard size={18} />
            Dashboard
          </NavLink>
          <NavLink to="/beneficiaries">
            <UserPlus size={18} />
            Beneficiaries
          </NavLink>
          <NavLink to="/transfer">
            <Banknote size={18} />
            Transfer
          </NavLink>
          <NavLink to="/risk">
            <Activity size={18} />
            Risk Dashboard
          </NavLink>
        </nav>

        <div className={`sidebar-risk ${actionTone(risk.policyAction)}`}>
          <Gauge size={18} />
          <div>
            <span>Session Risk</span>
            <strong>{risk.finalRiskScore}/100</strong>
          </div>
        </div>

        <DemoScenarioPanel compact onResetDemo={onResetDemo} setRisk={setRisk} />
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="eyebrow">Internet Banking Demo</span>
            <h1>Continuous Account-Takeover Shield</h1>
          </div>
          <div className="topbar-actions">
            <div className={`policy-pill ${actionTone(risk.policyAction)}`}>
              {risk.policyAction}
            </div>
            <div className="telemetry-chip">
              {isCapturing ? "Telemetry live" : "Telemetry stopped"} · {eventCount}
            </div>
            <div className="user-chip">{scenarioDetails[activeScenario].title}</div>
            <div className="user-chip">{session?.holderName ?? "Demo User"}</div>
            <button className="icon-button" onClick={signOut} title="Sign out">
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
