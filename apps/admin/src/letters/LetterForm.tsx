import { useRef, useState, type FormEvent } from "react";
import type { Letter, LetterValues, Recipient, Template } from "./types";

type Props = {
  editing: Letter | null;
  templates: Template[];
  recipients: Recipient[];
  error: string;
  notice: string;
  onSave: (values: LetterValues) => Promise<boolean>;
  onSaveTemplate: (title: string, body: string) => void;
  onCancel: () => void;
};

export default function LetterForm({ editing, templates, recipients, error, notice, onSave, onSaveTemplate, onCancel }: Props) {
  const [templateId, setTemplateId] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await onSave({ title: f.get("title") as string, body: f.get("body") as string, recipientId: Number(f.get("recipient")) });
    if (ok) form.reset();
  }
  function pickTemplate(id: string) {
    setTemplateId(id);
    const t = templates.find((x) => String(x.id) === id);
    const form = formRef.current;
    if (!t || !form) return;
    (form.elements.namedItem("title") as HTMLInputElement).value = t.title;
    (form.elements.namedItem("body") as HTMLTextAreaElement).value = t.body;
  }
  function saveTemplate() {
    const f = new FormData(formRef.current!);
    onSaveTemplate(String(f.get("title") ?? ""), String(f.get("body") ?? ""));
  }

  return (
    <>
      <h2>{editing ? `Edit letter #${editing.id}` : "Compose letter"}</h2>
      <label>Template
        <select value={templateId} onChange={(e) => pickTemplate(e.target.value)}>
          <option value="">Start from scratch</option>
          {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <form ref={formRef} key={editing?.id ?? "new"} onSubmit={submit} aria-label={editing ? "Edit letter" : "Compose letter"}>
        <label>Title <input name="title" required defaultValue={editing?.title} /></label>
        <label>Body <textarea name="body" rows={4} required defaultValue={editing?.body} /></label>
        <label>Recipient
          <select name="recipient" required defaultValue={editing?.recipientId ?? ""}>
            <option value="" disabled>Select a recipient</option>
            {recipients.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.email})</option>)}
          </select>
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="ok" role="status">{notice}</p>}
        <div>
          <button type="submit">{editing ? "Save changes" : "Save draft"}</button>{" "}
          <button type="button" className="secondary" onClick={saveTemplate}>Save as template</button>{" "}
          {editing && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}
        </div>
      </form>
    </>
  );
}
