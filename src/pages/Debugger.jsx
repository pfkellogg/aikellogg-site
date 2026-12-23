// Debugger.jsx: FM-1 Debugger, Patrick Kellogg's paid tool ($25 US), made one at a time for the buyer's device.
// The order form goes to dl.aikellogg.com/fix (kind "debugger", device in `firmware`); Patrick Kellogg gets an email
// (Worker secrets RESEND_KEY + OWNER_EMAIL) and writes back with payment and the build. list_fixes.sh debugger lists them.
import { useState } from "react";

const API = "https://dl.aikellogg.com";
const DEVICES = [
  ["Mac", "computer"],
  ["Windows", "computer"],
  ["Linux", "computer"],
  ["Android tablet or phone", "Android"],
  ["Fire TV Stick", "Fire TV"],
  ["onn Google TV box", "onn TV stick"],
];

function OrderForm() {
  const [f, setF] = useState({ name: "", email: "", firmware: "", what: "", website: "" });
  const [state, setState] = useState(null); // null | "sending" | "sent" | error text
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function send(e) {
    e.preventDefault();
    if (!f.firmware) { setState("Please choose your device."); return; }
    setState("sending");
    try {
      const r = await fetch(`${API}/fix`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, kind: "debugger" }) });
      const j = await r.json().catch(() => ({}));
      setState(r.ok ? "sent" : j.error || "That didn't go through. Please try again.");
    } catch {
      setState("That didn't go through. Please try again.");
    }
  }
  if (state === "sent")
    return (
      <p className="fyf-sent" role="status">
        <b>Thank you!</b> We have your order for the FM-1 Debugger on <b>{f.firmware}</b>. Patrick Kellogg will write to
        you at {f.email} with how to pay ($25 US) and when your copy is ready.
      </p>
    );
  return (
    <form className="fyf-form" onSubmit={send}>
      <fieldset className="dbg-devices">
        <legend>1. Choose your device</legend>
        {DEVICES.map(([d, kind]) => (
          <label key={d} className={f.firmware === d ? "dbg-dev on" : "dbg-dev"}>
            <input type="radio" name="device" value={d} checked={f.firmware === d} onChange={set("firmware")} />
            <b>{d}</b> <span>{kind}</span>
          </label>
        ))}
      </fieldset>
      <label>2. Your name<input value={f.name} onChange={set("name")} required maxLength={100} autoComplete="name" /></label>
      <label>3. Your email (only to write back to you)<input type="email" value={f.email} onChange={set("email")} required maxLength={200} autoComplete="email" /></label>
      <label>Anything we should know (optional)<textarea value={f.what} onChange={set("what")} maxLength={2000} rows={3} placeholder="Which firmware you debug, your device's model…" /></label>
      <input className="fyf-hp" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} aria-hidden="true" />
      <div className="row">
        <button type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Order the FM-1 Debugger ($25 US)"}</button>
      </div>
      {state && state !== "sending" && <p className="status" role="alert">{state}</p>}
      <p className="status">Nothing is charged here. We write to you first, then you pay and get your copy.</p>
    </form>
  );
}

export default function Debugger() {
  return (
    <div className="detail shr">
      <p className="kicker">M-VAVE FM-1 · by Patrick Kellogg · $25 US · made to order</p>
      <h1>FM-1 Debugger</h1>
      <p className="lead">
        <b>Stop your FM-1 firmware on any MIDI message, see it, then let it go on.</b> Set a breakpoint, such as
        "note on, from the FM-1", and the FM-1 Debugger stops right there: you see the bytes, the note and where it came
        from. Press Continue and it plays on. It works with FM-1 Big Screen, and each copy is made for your device: a computer,
        an Android tablet, a Fire TV Stick or an onn TV stick.
      </p>
      <section className="contest">
        <h2>Order yours</h2>
        <p>
          Each copy is made one at a time, for your device. Choose it below and send the form: Patrick Kellogg writes back
          with how to pay and when it's ready.
        </p>
        <OrderForm />
      </section>
      <section>
        <h2>What it does</h2>
        <ul>
          <li><b>Breakpoints on MIDI:</b> stop on a kind of message (a note, a knob, a button) or on bytes that start with a pattern, from the FM-1 or to it.</li>
          <li><b>See every byte:</b> each message spelled out, so you know exactly what your firmware sent.</li>
          <li><b>Continue, Step or Skip:</b> let it play on, go one message at a time, or drop the stopped message.</li>
          <li><b>Works with the Big Screen:</b> the FM-1's screen, big, beside what the debugger shows.</li>
        </ul>
      </section>
      <p className="status">
        🎭 SUPPORT THE PATRICK KELLOGG FOUNDATION FOR THE PERFORMING ARTS IN COLOMBIA 🎭{" "}
        <a href="https://ko-fi.com/aikellogg">KO-FI: ko-fi.com/aikellogg</a>
      </p>
    </div>
  );
}
