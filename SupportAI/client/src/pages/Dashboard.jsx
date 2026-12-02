import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";

export default function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/tickets/stats").then((r) => setS(r.data)); }, []);
  if (!s) return <p className="muted">Loading…</p>;

  const items = [
    ["Open", s.open, "Waiting for a draft"],
    ["Drafted", s.drafted, "Waiting for your review"],
    ["Approved", s.approved, "Ready to send"],
    ["Closed", s.closed, "Done"],
  ];

  return (
    <>
      <h2>Overview</h2>
      <p className="muted">{s.total} tickets in total.</p>
      <div className="stats">
        {items.map(([label, n, note]) => (
          <div key={label} className="stat">
            <span className="n">{n}</span>
            <strong>{label}</strong>
            <span className="muted">{note}</span>
          </div>
        ))}
      </div>
      {s.drafted > 0 && <p><Link to="/tickets?status=AI_DRAFTED">Review {s.drafted} drafted {s.drafted === 1 ? "reply" : "replies"}</Link></p>}
      {s.total === 0 && <p>No tickets yet. <Link to="/knowledge">Upload your policies</Link>, then <Link to="/tickets">create a ticket</Link>.</p>}
    </>
  );
}
