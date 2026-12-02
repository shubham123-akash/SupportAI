import { useEffect, useRef, useState } from "react";
import api, { errorText } from "../api";
import Sources from "../components/Sources.jsx";

export default function Knowledge() {
  const [docs, setDocs] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState(null);
  const input = useRef();

  const load = () => api.get("/documents").then((r) => setDocs(r.data));
  useEffect(() => { load(); }, []);

  const upload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    setError("");
    try {
      await api.post("/documents/upload", fd);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setUploading(false);
      input.current.value = "";
      load();
    }
  };

  const remove = async (id) => {
    if (!confirm("Delete this document and its indexed text?")) return;
    await api.delete(`/documents/${id}`);
    load();
  };

  const ask = async (e) => {
    e.preventDefault();
    setAsking(true);
    setResult(null);
    setError("");
    try {
      setResult((await api.post("/knowledge/ask", { question: q })).data);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setAsking(false);
    }
  };

  return (
    <>
      <h2>Knowledge base</h2>
      <p className="muted">Upload policies, FAQs and help articles as PDFs. Drafts are written only from these files.</p>

      <div className="row">
        <input ref={input} type="file" accept="application/pdf" onChange={upload} hidden id="file" />
        <label htmlFor="file" className={`primary btn ${uploading ? "disabled" : ""}`}>
          {uploading ? "Indexing PDF…" : "Upload PDF"}
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      {docs.length === 0 ? (
        <p className="empty">No documents yet. Upload a PDF such as your refund policy to get started.</p>
      ) : (
        <table>
          <thead><tr><th>File</th><th>Status</th><th>Pages</th><th>Chunks</th><th></th></tr></thead>
          <tbody>
            {docs.map((d) => (
              <tr key={d._id}>
                <td>{d.fileName}</td>
                <td><span className={`tag ${d.status}`} title={d.error || ""}>{d.status.toLowerCase()}</span></td>
                <td>{d.pageCount ?? "–"}</td>
                <td>{d.chunkCount ?? "–"}</td>
                <td><button className="link danger" onClick={() => remove(d._id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h3>Test a question</h3>
      <form onSubmit={ask} className="row">
        <input className="grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Can I get a refund after 5 days?" required />
        <button className="primary" disabled={asking}>{asking ? "Searching…" : "Ask"}</button>
      </form>
      {result && (
        <div className={`draft ${result.grounded ? "" : "ungrounded"}`}>
          <p>{result.answer}</p>
          <Sources sources={result.sources} />
        </div>
      )}
    </>
  );
}
