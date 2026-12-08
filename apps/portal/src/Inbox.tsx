import { useCallback, useState } from "react";
import { api } from "./api";
import { Link } from "./router";
import { usePoll } from "./usePoll";

type Item = { id: number; title: string; status: string; read: boolean; content: string | null };

export default function Inbox() {
  const fetchInbox = useCallback(() => api<Item[]>("/inbox"), []);
  const { data } = usePoll(fetchInbox, 1000);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows = data?.filter((l) => l.title.toLowerCase().includes(q));
  return (
    <main>
      <h2>My letters</h2>
      <label>Search letters <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <table>
        <thead><tr><th>Letter</th><th>Status</th></tr></thead>
        <tbody>
          {rows?.map((l) => (
            <tr key={l.id}>
              <td>{l.status === "delivered" ? <Link to={`/letters/${l.id}`}>{l.title}</Link> : l.title}{l.status === "delivered" && !l.read && <> <span className="badge">New</span></>}</td>
              <td><span className={`status status-${l.status}`}>{l.status}</span></td>
            </tr>
          ))}
          {data?.length === 0 && <tr><td colSpan={2}>You have no letters yet.</td></tr>}
          {data && data.length > 0 && rows?.length === 0 && <tr><td colSpan={2}>No letters match your search.</td></tr>}
        </tbody>
      </table>
    </main>
  );
}
