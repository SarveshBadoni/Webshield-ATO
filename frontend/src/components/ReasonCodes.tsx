type ReasonCodesProps = {
  codes: string[];
};

function ReasonCodes({ codes }: ReasonCodesProps) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <span className="eyebrow">Explainability</span>
        <h2>Reason Codes</h2>
      </div>
      <div className="reason-list">
        {codes.map((code) => (
          <span className="reason-code" key={code}>
            {code.replace(/_/g, " ")}
          </span>
        ))}
      </div>
    </section>
  );
}

export default ReasonCodes;
