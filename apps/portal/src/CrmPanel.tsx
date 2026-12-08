import { useCallback, useState } from "react";
import { api } from "./api";
import { usePoll } from "./usePoll";

type Client = { id: string; name: string; email: string };
type Crm = { connected: boolean; clients: Client[] };

const CRM_URL = import.meta.env.VITE_CRM_URL as string;
export const REDIRECT_URI = `${location.origin}/crm/callback`;

export default function CrmPanel() {
  const fetchCrm = useCallback(() => api<Crm>("/crm/connection"), []);
  const { data } = usePoll(fetchCrm, 5000);
  const connect = () => {
    const q = new URLSearchParams({ client_id: "portal-app", response_type: "code", redirect_uri: REDIRECT_URI, state: crypto.randomUUID() });
    sessionStorage.setItem("crm_state", q.get("state")!);
    location.href = `${CRM_URL}/authorize?${q}`;
  };
  return (
    <main>
      <h2>CRM</h2>
      {data?.connected ? (
        <>
          <p className="ok" role="status">Your CRM is connected</p>
          <h3>Clients ({data.clients.length})</h3>
          <ClientList />
        </>
      ) : (
        <button onClick={connect}>Connect your CRM</button>
      )}
    </main>
  );
}

function ClientList() {
  const [q, setQ] = useState("");
  const fetchClients = useCallback(() => api<Client[]>(`/crm/clients?q=${encodeURIComponent(q)}`), [q]);
  const { data } = usePoll(fetchClients, 5000);
  return (
    <>
      <label>Search clients <input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {data?.length === 0 && <p>No clients found.</p>}
      <ul aria-label="CRM clients">{data?.map((c) => <li key={c.id}>{c.name} ({c.email})</li>)}</ul>
    </>
  );
}
