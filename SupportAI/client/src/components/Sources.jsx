export default function Sources({ sources }) {
  if (!sources?.length) return null;
  return (
    <ul className="sources">
      {sources.map((s) => (
        <li key={s.citation}>
          <span className="cite">[{s.citation}]</span>
          <div>
            <strong>{s.fileName}</strong>, page {s.page}
            <blockquote>{s.snippet}…</blockquote>
          </div>
        </li>
      ))}
    </ul>
  );
}
