import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { Letter, LetterValues, Recipient, Template } from "./types";

// test hook: ?forceFail=1 on the admin URL makes renders fail (API needs TEST_MODE=1)
const failQuery = () => (new URLSearchParams(location.search).get("forceFail") === "1" ? "?forceFail=1" : "");

export function useLetters() {
  const [letters, setLetters] = useState<Letter[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [notice, setNotice] = useState("");

  const load = useCallback(() => api<Letter[]>("/letters").then(setLetters).catch((e) => setError(e.message)), []);
  const loadTemplates = useCallback(() => api<Template[]>("/templates").then(setTemplates).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); loadTemplates(); api<Recipient[]>("/users").then(setRecipients); }, [load, loadTemplates]);
  useEffect(() => { const t = setInterval(load, 1000); return () => clearInterval(t); }, [load]);

  /** Returns true when the save went through. */
  async function save(editingId: number | null, body: LetterValues) {
    try {
      if (editingId !== null) await api(`/letters/${editingId}`, { method: "PUT", body });
      else await api("/letters", { method: "POST", body });
      setError("");
      await load();
      return true;
    } catch (err) { setError((err as Error).message); return false; }
  }
  async function saveTemplate(title: string, body: string) {
    try {
      await api("/templates", { method: "POST", body: { name: title, title, body } });
      setError("");
      await loadTemplates();
      setNotice("Template saved");
    } catch (err) { setNotice(""); setError((err as Error).message); }
  }
  async function publish(l: Letter) {
    try { await api(`/letters/${l.id}/publish${failQuery()}`, { method: "POST" }); await load(); } catch (err) { setError((err as Error).message); }
  }
  async function duplicate(l: Letter) {
    try {
      await api("/letters", { method: "POST", body: { title: `Copy of ${l.title}`, body: l.body, recipientId: l.recipientId } });
      await load();
    } catch (err) { setError((err as Error).message); }
  }
  const toggle = (id: number, on: boolean) => setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  async function publishSelected() {
    const ids = selected;
    const q = failQuery();
    try {
      await Promise.all(ids.map((id) => api(`/letters/${id}/publish${q}`, { method: "POST" })));
      setSelected([]);
      setNotice(`Published ${ids.length} letters`);
      await load();
    } catch (err) { setError((err as Error).message); }
  }
  /** Returns true when the letter was deleted. */
  async function remove(l: Letter) {
    try {
      await api(`/letters/${l.id}`, { method: "DELETE" });
      setSelected((s) => s.filter((x) => x !== l.id));
      await load();
      return true;
    } catch (err) { setError((err as Error).message); return false; }
  }

  return { letters, recipients, templates, error, notice, selected, save, saveTemplate, publish, duplicate, toggle, publishSelected, remove };
}
