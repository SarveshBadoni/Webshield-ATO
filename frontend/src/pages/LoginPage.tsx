import { FormEvent, useState } from "react";
import { Activity, LockKeyhole, MousePointer2, ShieldCheck, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import DemoScenarioPanel from "../components/DemoScenarioPanel";
import { useTelemetry } from "../sdk/TelemetryProvider";
import type { RiskState, SessionState } from "../types";
import { setNormalLoginRisk, setSuspiciousLoginRisk } from "../utils/mockRisk";

type LoginPageProps = {
  onResetDemo: () => void;
  setRisk: (risk: RiskState) => void;
  setSession: (session: SessionState) => void;
};

function LoginPage({ onResetDemo, setRisk, setSession }: LoginPageProps) {
  const navigate = useNavigate();
  const { activeScenario, addCustomEvent, setActiveScenario } = useTelemetry();
  const [customerId, setCustomerId] = useState("CUST-10482");
  const [password, setPassword] = useState("");
  const isSuspiciousScenario = activeScenario === "stolen_credentials";

  const startSession = (mode: "normal" | "suspicious") => {
    const scenario = mode === "suspicious" ? "stolen_credentials" : activeScenario;
    if (mode === "suspicious") {
      setActiveScenario("stolen_credentials");
    }
    addCustomEvent("login_attempt", {
      login_mode: mode,
      suspicious_demo: mode === "suspicious",
      scenario,
      password_paste_simulated: mode === "suspicious",
      new_device_simulated: mode === "suspicious",
      failed_attempts_simulated: mode === "suspicious" ? 3 : 0,
    });
    const risk = mode === "normal" ? setNormalLoginRisk() : setSuspiciousLoginRisk();
    setRisk(risk);
    setSession({
      customerId,
      holderName: "Aarav Mehta",
      accountBalance: 842350.75,
      loginMode: mode,
      loggedInAt: new Date().toISOString(),
    });
    addCustomEvent("login_success", {
      login_mode: mode,
      policy_action: risk.policyAction,
      scenario,
    });
    setPassword("");
    navigate("/dashboard");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startSession("normal");
  };

  return (
    <main className="login-screen">
      <section className="login-hero">
        <div className="security-badge">
          <ShieldCheck size={18} />
          WebShield-ATO Protected
        </div>
        <h1>Valid credentials are not enough.</h1>
        <p>
          This mock internet-banking flow continuously evaluates behavior,
          context, navigation, and payment risk after login.
        </p>
        <DemoScenarioPanel compact onResetDemo={onResetDemo} setRisk={setRisk} />
      </section>

      <section className="login-card" aria-label="Internet banking login">
        <div className="login-card-heading">
          <div className="brand-mark">
            <LockKeyhole size={24} />
          </div>
          <div>
            <span className="eyebrow">Secure Access</span>
            <h2>Internet Banking Login</h2>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="insight-panel">
            <span className="eyebrow">What WebShield sees</span>
            <div className="insight-grid">
              <span><Activity size={16} /> Keystroke rhythm</span>
              <span><TriangleAlert size={16} /> Paste/autofill indicator</span>
              <span><MousePointer2 size={16} /> Mouse movement</span>
              <span><ShieldCheck size={16} /> Device/context signal</span>
            </div>
            {isSuspiciousScenario && (
              <p>Attacker has valid credentials, but session behavior is abnormal.</p>
            )}
          </div>

          <label>
            Customer ID
            <input
              data-field-bucket="customer_id"
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              placeholder="CUST-10482"
              autoComplete="username"
            />
          </label>

          <label>
            Password
            <input
              data-field-bucket="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              placeholder="Enter demo password"
              autoComplete="current-password"
            />
          </label>

          <div className="button-row">
            <button className="primary-button" type="submit">
              <ShieldCheck size={18} />
              Normal Login
            </button>
            <button
              className="danger-button"
              type="button"
              onClick={() => startSession("suspicious")}
            >
              <TriangleAlert size={18} />
              Suspicious Login Demo
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

export default LoginPage;
