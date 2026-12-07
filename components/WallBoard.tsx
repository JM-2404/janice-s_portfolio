"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pin, Send, RefreshCw } from "lucide-react";

type NoteColor = "yellow" | "mint" | "pink" | "blue" | "peach";
type WallNote = { id: string; text: string; color: NoteColor; createdAt: string };

const colors: { name: NoteColor; label: string }[] = [
  { name: "yellow", label: "Sunshine" },
  { name: "mint", label: "Mint" },
  { name: "pink", label: "Blush" },
  { name: "blue", label: "Blue" },
  { name: "peach", label: "Peach" },
];

const colorClasses: Record<NoteColor, string> = {
  yellow: "bg-[#ffe994] text-[#24251d]",
  mint: "bg-[#c9edce] text-[#24251d]",
  pink: "bg-[#f6c9dc] text-[#24251d]",
  blue: "bg-[#c8def6] text-[#24251d]",
  peach: "bg-[#f5d0a8] text-[#24251d]",
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short" }).format(new Date(value));
}

export default function WallBoard() {
  const [notes, setNotes] = useState<WallNote[]>([]);
  const [text, setText] = useState("");
  const [color, setColor] = useState<NoteColor>("yellow");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  const loadNotes = useCallback(async () => {
    try {
      const response = await fetch("/api/wall-notes", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The wall is unavailable.");
      setNotes(Array.isArray(data.notes) ? data.notes : []);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The wall is unavailable.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadNotes(); }, [loadNotes]);

  async function pinNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setMessage("");
    try {
      const response = await fetch("/api/wall-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, color }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your note could not be pinned.");
      setNotes((current) => [data.note, ...current].slice(0, 40));
      setText("");
      setMessage("Your note is on the wall. Thank you for adding to the conversation.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Your note could not be pinned.");
    } finally { setSending(false); }
  }

  return <section id="wall" className="wall-section relative overflow-hidden">
    <div className="wall-intro">
      <div className="wall-compose">
        <span className="mono text-[#76683d] flex items-center gap-2"><Pin size={13}/> A LITTLE SPACE FOR YOUR VOICE</span>
        <h2 className="display text-4xl md:text-6xl leading-[.98] mt-6 text-[#20251e]">Leave a little<br/><span className="wall-script">something here.</span></h2>
        <p className="text-sm leading-6 text-[#625d4e] mt-5">A thought, a kind word, an idea, or something you want to put out into the world. Leave an anonymous note on the wall.</p>
        <form onSubmit={pinNote} className="mt-7">
          <label htmlFor="wall-note" className="sr-only">Write your anonymous note</label>
          <textarea id="wall-note" value={text} onChange={(event) => setText(event.target.value.slice(0, 280))} maxLength={280} rows={4} placeholder="Write your note…" className="wall-textarea" />
          <div className="flex items-center justify-between gap-3 mt-4">
            <div className="flex gap-2" aria-label="Choose note colour">
              {colors.map((item) => <button key={item.name} type="button" aria-label={item.label} aria-pressed={color === item.name} onClick={() => setColor(item.name)} className={`wall-color wall-color-${item.name} ${color === item.name ? "is-selected" : ""}`}/>)}
            </div>
            <span className="mono text-[#766f5d]">{text.length}/280</span>
          </div>
          <button type="submit" disabled={!text.trim() || sending} className="wall-submit mt-6">{sending ? "PINNING…" : "STICK IT ON THE WALL"} <Send size={15}/></button>
        </form>
        <p className="text-xs leading-5 text-[#766f5d] mt-5">Anonymous: no name is attached. Please be kind; notes may be removed. Keep personal or sensitive information off the wall.</p>
        {message && <p role="status" aria-live="polite" className="text-xs leading-5 mt-4 text-[#625d4e]">{message}</p>}
      </div>
      <div className="wall-board-wrap">
        <div className="wall-board-heading"><span className="mono">THE COMMUNITY WALL</span><button type="button" onClick={() => { setLoading(true); void loadNotes(); }} className="wall-refresh" aria-label="Refresh wall"><RefreshCw size={14}/> REFRESH</button></div>
        <div className="wall-board">
          {loading ? <p className="wall-empty">Gathering the notes…</p> : notes.length ? notes.map((note, index) => <article key={note.id} className={`wall-note ${colorClasses[note.color] || colorClasses.yellow}`} style={{ ["--note-tilt" as string]: `${[-1.5, 1, -0.5, 1.4, -1][index % 5]}deg` }}>
            <span className="wall-pin" aria-hidden="true"/>
            <p className="wall-note-text">{note.text}</p>
            <time className="wall-note-date" dateTime={note.createdAt}>{dateLabel(note.createdAt)}</time>
          </article>) : <p className="wall-empty">{message ? "The wall is taking a little break. Please come back soon." : "The wall is quiet. Be the first to leave a note."}</p>}
        </div>
        <p className="mono text-white/45 text-[9px] mt-5">A SHARED SPACE · KEEP IT THOUGHTFUL</p>
      </div>
    </div>
  </section>;
}
