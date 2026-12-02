import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { errorText } from "../api";

const STATUSES = ["OPEN", "AI_DRAFTED", "APPROVED", "CLOSED"];
const label = (s) => s.replace("AI_", "").toLowerCase();
const blank = { customerName: "", customerEmail: "", subject: "", question: "" };

export default function Tickets() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "";
  const [tickets, setTickets] = useState([]);
  const [form, setForm] = useState(blank);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");

  const load = () => api.get("/tickets", { params: status ? { status } : {} }).then((r) => setTickets(r.data));
  useEffect(() => { load(); }, [status]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/tickets", form);
      setForm(blank);
      setShowForm(false);
      load();
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <>
      <div className="row between">
        <h2>Tickets</h2>
        <button className="primary" onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "New ticket"}</button>
      </div>

      {showForm && (
        <form className="card form" onSubmit={create}>
          <label>Customer name<input value={form.customerName} onChange={set("customerName")} required /></label>
          <label>Customer email<input type="email" value={form.customerEmail} onChange={set("customerEmail")} required /></label>
          <label>Subject<input value={form.subject} onChange={set("subject")} required /></label>
          <label>Customer's question<textarea rows="4" value={form.question} onChange={set("question")} required /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary">Create ticket</button>
        </form>
      )}

      <div className="filters">
        <button className={!status ? "on" : ""} onClick={() => setParams({})}>All</button>
        {STATUSES.map((s) => (
          <button key={s} className={status === s ? "on" : ""} onClick={() => setParams({ status: s })}>{label(s)}</button>
        ))}
      </div>

      {tickets.length === 0 ? (
        <p className="empty">No tickets here. Create one with the customer's question and SupportAI will draft a reply.</p>
      ) : (
        <table>
          <thead><tr><th>Subject</th><th>Customer</th><th>Status</th><th>Created</th></tr></thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t._id}>
                <td><Link to={`/tickets/${t._id}`}>{t.subject}</Link></td>
                <td>{t.customerName}</td>
                <td><span className={`tag ${t.status}`}>{label(t.status)}</span></td>
                <td>{new Date(t.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
