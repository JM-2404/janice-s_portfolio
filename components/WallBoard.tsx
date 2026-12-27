"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pin, Send, RefreshCw, Lock } from "lucide-react";

type NoteColor = "yellow" | "mint" | "pink" | "blue" | "peach";
type WallNote = { id: string; text: string; color: NoteColor; createdAt: string };
type Mode = "wall" | "private";

const colors: { name: NoteColor; label: string }[] = [
  { name: "yellow", label: "Sunshine" }, { name: "mint", label: "Mint" },
  { name: "pink", label: "Blush" }, { name: "blue", label: "Blue" },
  { name: "peach", label: "Peach" },
];
const colorClasses: Record<NoteColor, string> = {
  yellow: "bg-[#ffe994] text-[#24251d]", mint: "bg-[#c9edce] text-[#24251d]",
  pink: "bg-[#f6c9dc] text-[#24251d]", blue: "bg-[#c8def6] text-[#24251d]",
  peach: "bg-[#f5d0a8] text-[#24251d]",
};
function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en", { day: "numeric", month: "short" }).format(new Date(value));
}

export default function WallBoard() {
  const [mode, setMode] = useState<Mode>("wall");
  const [notes, setNotes] = useState<WallNote[]>([]);
  const [text, setText] = useState("");
  const [color, setColor] = useState<NoteColor>("yellow");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [contactStatus, setContactStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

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
    setSending(true); setMessage("");
    try {
      const response = await fetch("/api/wall-notes", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, color }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your note could not be pinned.");
      setNotes((current) => [data.note, ...current].slice(0, 40));
      setText(""); setMessage("Your note is on the wall. Thank you for adding to the conversation.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Your note could not be pinned.");
    } finally { setSending(false); }
  }

  async function sendPrivateMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (contactStatus === "sending") return;
    setContactStatus("sending");
    const form = event.currentTarget;
    try {
      const response = await fetch("https://formspree.io/f/mdeegkan", {
        method: "POST", body: new FormData(form), headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Message could not be sent");
      setContactStatus("sent"); form.reset();
    } catch { setContactStatus("error"); }
  }

  return <section id="wall" className="wall-section relative overflow-hidden">
    <div className="wall-heading">\n      <div className="wall-section-index mono">09 / 10 · COMMUNITY & CONTACT</div>
      <span className="mono wall-kicker">YOUR VOICE, AMPLIFIED</span>
      <h2 className="wall-main-title">Share your <em>thoughts.</em></h2>
      <p>No names, no logins. Stick a note on the wall for everyone to see, or send a private message directly to me.</p>
      <div className="wall-tabs" role="tablist" aria-label="Choose how to get in touch">
        <button type="button" role="tab" aria-selected={mode === "wall"} className={mode === "wall" ? "active" : ""} onClick={() => setMode("wall")}><Pin size={15}/> Post on the wall</button>
        <button type="button" role="tab" aria-selected={mode === "private"} className={mode === "private" ? "active" : ""} onClick={() => setMode("private")}><Lock size={14}/> Send privately</button>
      </div>
    </div>

    {mode === "wall" ? <div className="wall-intro">
      <div className="wall-compose">
        <span className="mono text-[#76683d] flex items-center gap-2"><Pin size={13}/> PUBLIC · ANONYMOUS</span>
        <h3 className="display text-3xl md:text-4xl leading-[1] mt-5 text-[#20251e]">Leave a little<br/><span className="wall-script">something here.</span></h3>
        <p className="text-sm leading-6 text-[#625d4e] mt-4">A thought, a kind word or a little encouragement.</p>
        <form onSubmit={pinNote} className="mt-5">
          <label htmlFor="wall-note" className="sr-only">Write your anonymous note</label>
          <textarea id="wall-note" value={text} onChange={(event) => setText(event.target.value.slice(0, 120))} maxLength={120} rows={3} placeholder="Write a short note…" className="wall-textarea" />
          <div className="flex items-center justify-between gap-3 mt-3">
            <div className="flex gap-2" aria-label="Choose note colour">
              {colors.map((item) => <button key={item.name} type="button" aria-label={item.label} aria-pressed={color === item.name} onClick={() => setColor(item.name)} className={`wall-color wall-color-${item.name} ${color === item.name ? "is-selected" : ""}`}/>)}
            </div>
            <span className="mono text-[#766f5d] text-xs">{text.length}/120</span>
          </div>
          <button type="submit" disabled={!text.trim() || sending} className="wall-submit mt-5">{sending ? "PINNING…" : "STICK IT ON THE WALL"} <Send size={15}/></button>
        </form>
        <p className="text-xs leading-5 text-[#766f5d] mt-4">Anonymous: no name is attached. Please be kind; notes may be removed.</p>
        {message && <p role="status" aria-live="polite" className="text-xs leading-5 mt-3 text-[#625d4e]">{message}</p>}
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
    </div> : <div className="wall-private-wrap">
      <div className="wall-private-card">
        <span className="mono wall-private-label"><Lock size={15}/> PRIVATE &amp; PERSONAL</span>
        <h3>Something you’d rather not post publicly? Tell me here.</h3>
        <p className="wall-private-copy">This message goes directly to my inbox and will not appear on the community wall.</p>
        <form onSubmit={sendPrivateMessage} className="wall-private-form">
          <label htmlFor="private-name">Your Name</label>
          <input id="private-name" name="name" required placeholder="Your Name"/>
          <label htmlFor="private-email">Email</label>
          <input id="private-email" name="email" type="email" required placeholder="you@example.com"/>
          <label htmlFor="private-service">Service Required</label>
          <select id="private-service" name="service" required defaultValue="">
            <option value="" disabled>Choose a Service</option>
            <option>Photography</option><option>Graphic Design</option><option>Brand Identity</option><option>Creative Direction</option><option>Content Creation</option><option>Creative Technology</option><option>Technology Project</option><option>Website Development</option><option>Spoken Word Performance</option><option>MC / Event Hosting</option><option>Writing Collaboration</option><option>Mentorship &amp; Collaboration</option><option>Other</option>
          </select>
          <label htmlFor="private-message">Message</label>
          <textarea id="private-message" name="message" required rows={5} placeholder="Tell me about your project, event, collaboration or idea."/>
          <button type="submit" disabled={contactStatus === "sending"}>{contactStatus === "sending" ? "SENDING…" : "SEND MESSAGE"} <Send size={15}/></button>
          {contactStatus === "sent" && <p role="status">Message sent. Thank you for reaching out.</p>}
          {contactStatus === "error" && <p role="alert">Your message could not be sent just now. Please try again or email me directly.</p>}
        </form>
      </div>
      <div className="wall-private-aside"><span className="mono">LET’S MAKE SOMETHING MEANINGFUL</span><p>Whether it’s a creative project, a collaboration, an event or simply an idea, I’d love to hear from you.</p></div>
    </div>}
  </section>;
}
