import { useState } from "react";
import type { Letter, Recipient } from "./types";

const STATUSES = ["draft", "rendering", "delivered", "failed"];

type Props = {
  canSend: boolean;
  letters: Letter[];
  recipients: Recipient[];
  selected: number[];
  onToggle: (id: number, on: boolean) => void;
  onPublishSelected: () => void;
  onEdit: (l: Letter) => void;
  onDuplicate: (l: Letter) => void;
  onPublish: (l: Letter) => void;
  onRemove: (l: Letter) => Promise<boolean>;
};

export default function LettersTable({ canSend, letters, recipients, selected, onToggle, onPublishSelected, onEdit, onDuplicate, onPublish, onRemove }: Props) {
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const visible = status ? letters.filter((l) => l.status === status) : letters;

  async function remove(l: Letter) {
    if (await onRemove(l)) setConfirmingId(null);
  }

  return (
    <>
      <h2>Letters</h2>
      {canSend && <button onClick={onPublishSelected} disabled={selected.length === 0}>Publish selected</button>}
      <label>Status
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
        </select>
      </label>
      <table>
        <thead><tr><th></th><th>Title</th><th>Recipient</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          {visible.map((l) => (
            <tr key={l.id}>
              <td>{canSend && !l.published && <input type="checkbox" aria-label={`Select ${l.title}`} checked={selected.includes(l.id)} onChange={(e) => onToggle(l.id, e.target.checked)} />}</td>
              <td>{l.title}</td>
              <td>{recipients.find((r) => r.id === l.recipientId)?.name ?? l.recipientId}</td>
              <td><span className={`status status-${l.status}`}>{l.status}</span></td>
              <td>
                {confirmingId === l.id ? (
                  <>
                    <span>Delete this letter?</span>{" "}
                    <button onClick={() => remove(l)}>Confirm delete</button>{" "}
                    <button className="secondary" onClick={() => setConfirmingId(null)}>Keep</button>
                  </>
                ) : (
                  <>
                    {!l.published && <><button className="secondary" onClick={() => onEdit(l)}>Edit</button>{" "}</>}
                    {l.published && <><button className="secondary" onClick={() => onDuplicate(l)}>Duplicate</button>{" "}</>}
                    {canSend && (!l.published || l.status === "failed") && <button onClick={() => onPublish(l)}>{l.status === "failed" ? "Resend" : "Send"}</button>}{" "}
                    {canSend && <button className="secondary" onClick={() => setConfirmingId(l.id)}>Delete</button>}
                  </>
                )}
              </td>
            </tr>
          ))}
          {visible.length === 0 && <tr><td colSpan={5}>{status ? "No letters with this status." : "Nothing here yet. Compose your first letter above."}</td></tr>}
        </tbody>
      </table>
    </>
  );
}
