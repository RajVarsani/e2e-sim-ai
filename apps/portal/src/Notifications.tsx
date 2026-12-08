import { useCallback } from "react";
import { api } from "./api";
import { usePoll } from "./usePoll";

type Item = { status: string; read: boolean };

export default function Notifications() {
  const fetchInbox = useCallback(() => api<Item[]>("/inbox"), []);
  const { data } = usePoll(fetchInbox, 1000);
  const n = data?.filter((l) => l.status === "delivered" && !l.read).length ?? 0;
  return <span>Notifications ({n})</span>;
}
