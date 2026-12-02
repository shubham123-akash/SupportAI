import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorText } from "../api";
import Sources from "../components/Sources.jsx";

export default function TicketDetail() {
  const { id } = useParams();
  const [t, setT] = useState(null);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const apply = (ticket) => { setT(ticket); setReply(ticket.finalReply || ""); };
  useEffect(() => { api.get(`/tickets/${id}`).then((r) => apply(r.data)); }, [id]);

  const run = async (name, fn) => {
    setBusy(name);
    setError("");
    try { apply((await fn()).data); } catch (err) { setError(errorText(err)); } finally { setBusy(""); }
  };

  if (!t) return <p className="muted">Loading…</p>;
  const closed = t.status === "CLOSED";

  return (
    <>
      <p><Link to="/tickets">Back to tickets</Link></p>
      <div className="row between">
        <h2>{t.subject}</h2>
        <span className={`tag ${t.status}`}>{t.status.replace("AI_", "").toLowerCase()}</span>
      </div>
      <p className="muted">{t.customerName} · {t.customerEmail}</p>
      <blockquote className="question">{t.question}</blockquote>

      {!t.aiDraft && !closed && (
        <button className="primary" disabled={!!busy} onClick={() => run("draft", () => api.post(`/tickets/${id}/draft`))}>
          {busy === "draft" ? "Reading your documents…" : "Draft reply with AI"}
        </button>
      )}

      {t.aiDraft && (
        <div className={`draft ${t.grounded ? "" : "ungrounded"}`}>
          <h3>Reply</h3>
          {!t.grounded && <p className="warn">No relevant source was found. Write this reply yourself or upload the missing document.</p>}
          <textarea rows="9" value={reply} onChange={(e) => setReply(e.target.value)} disabled={closed} />
          <Sources sources={t.sources} />
          {!closed && (
            <div className="row">
              <button className="primary" disabled={!!busy || !reply.trim()} onClick={() => run("approve", () => api.patch(`/tickets/${id}/approve`, { finalReply: reply }))}>
                {busy === "approve" ? "Approving…" : t.status === "APPROVED" ? "Save changes" : "Approve reply"}
              </button>
              <button disabled={!!busy} onClick={() => run("draft", () => api.post(`/tickets/${id}/draft`))}>
                {busy === "draft" ? "Drafting…" : "Draft again"}
              </button>
              {t.status === "APPROVED" && (
                <button disabled={!!busy} onClick={() => run("close", () => api.patch(`/tickets/${id}/close`))}>Close ticket</button>
              )}
            </div>
          )}
        </div>
      )}
      {t.status === "APPROVED" && <p className="muted">Approved. Copy the reply and send it to {t.customerEmail}. Automatic sending is not included.</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}
