import { useState } from "react";
import Login from "./Login";
import LetterForm from "./letters/LetterForm";
import LettersTable from "./letters/LettersTable";
import type { Letter } from "./letters/types";
import { useLetters } from "./letters/useLetters";
import { useSession } from "./useSession";

export default function App() {
  const { user, setUser, loading, logout } = useSession();
  if (loading) return <main><p>Loading...</p></main>;
  if (!user) return <Login roles={["admin", "editor"]} onLogin={setUser} />;
  return (
    <>
      <header>
        <h1>Letter Studio</h1>
        <span>{user.name} ({user.role}) <button className="secondary" onClick={logout}>Sign out</button></span>
      </header>
      <Letters canSend={user.role === "admin"} />
    </>
  );
}

function Letters({ canSend }: { canSend: boolean }) {
  const l = useLetters();
  const [editing, setEditing] = useState<Letter | null>(null);

  async function save(values: Parameters<typeof l.save>[1]) {
    const ok = await l.save(editing?.id ?? null, values);
    if (ok) setEditing(null);
    return ok;
  }
  async function remove(letter: Letter) {
    const ok = await l.remove(letter);
    if (ok && editing?.id === letter.id) setEditing(null);
    return ok;
  }

  return (
    <main>
      <LetterForm
        editing={editing}
        templates={l.templates}
        recipients={l.recipients}
        error={l.error}
        notice={l.notice}
        onSave={save}
        onSaveTemplate={l.saveTemplate}
        onCancel={() => setEditing(null)}
      />
      <LettersTable
        canSend={canSend}
        letters={l.letters}
        recipients={l.recipients}
        selected={l.selected}
        onToggle={l.toggle}
        onPublishSelected={l.publishSelected}
        onEdit={setEditing}
        onDuplicate={l.duplicate}
        onPublish={l.publish}
        onRemove={remove}
      />
    </main>
  );
}
