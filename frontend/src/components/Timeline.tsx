import type { TimelineEvent } from "../types";

type TimelineProps = {
  events: TimelineEvent[];
};

function Timeline({ events }: TimelineProps) {
  return (
    <section className="panel">
      <div className="panel-heading">
        <span className="eyebrow">Session Timeline</span>
        <h2>Risk Events</h2>
      </div>
      <div className="timeline">
        {events.map((item, index) => (
          <article className={`timeline-item ${item.tone}`} key={`${item.time}-${index}`}>
            <span>{item.time}</span>
            <div>
              <strong>{item.label}</strong>
              <p>{item.detail}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default Timeline;
