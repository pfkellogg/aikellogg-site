// Shrink.jsx: FM-1 Squeeze, the tool that makes an FM-1 firmware fit its memory (public repo pfkellogg/fm1-squeeze).
// "Squeeze my firmware": a builder sends their repository; it goes to dl.aikellogg.com/fix (kind "shrink", the same
// Worker and table as Fix your firmware), and we run FM-1 Squeeze on it here and email back the patch and a test build.
import { useState } from "react";

const API = "https://dl.aikellogg.com";
const REPO = "https://github.com/pfkellogg/fm1-squeeze";
const RAW = "https://raw.githubusercontent.com/pfkellogg/fm1-squeeze/main/fm1squeeze.py";

const SUITCASE = [
  ["Code (flash)", 560, "KB", "your program, its tables and fonts"],
  ["RAM", 96, "KB", "everything the program changes as it runs"],
  ["Pool", 336, "KB", "big buffers: delay lines, sample memory, screens"],
];

function Bar({ label, used, total, over }) {
  const f = Math.min(1, used / total);
  return (
    <div className="shr-bar">
      <div className="shr-bar-top"><b>{label}</b><span>{over ? `over by ${over.toLocaleString()} B` : `${(100 * f).toFixed(1)}% full`}</span></div>
      <div className="shr-track"><div className={over ? "shr-fill over" : "shr-fill"} style={{ width: `${over ? 100 : f * 100}%` }} /></div>
    </div>
  );
}

function ShrinkForm() {
  const [f, setF] = useState({ name: "", email: "", firmware: "", repo: "", what: "", website: "" });
  const [state, setState] = useState(null); // null | "sending" | "sent" | error text
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function send(e) {
    e.preventDefault();
    setState("sending");
    try {
      const r = await fetch(`${API}/fix`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, kind: "shrink" }) });
      const j = await r.json().catch(() => ({}));
      setState(r.ok ? "sent" : j.error || "That didn't go through. Please try again.");
    } catch {
      setState("That didn't go through. Please try again.");
    }
  }
  if (state === "sent")
    return (
      <p className="fyf-sent" role="status">
        <b>Thank you!</b> We have it. We'll run FM-1 Squeeze on {f.firmware || "your firmware"} and write back to {f.email} with
        the report, the changes as a patch, and a test build to try, or what's in the way if it can't fit yet.
      </p>
    );
  return (
    <form className="fyf-form" onSubmit={send}>
      <label>Your name<input value={f.name} onChange={set("name")} required maxLength={100} autoComplete="name" /></label>
      <label>Your email (only to write back to you)<input type="email" value={f.email} onChange={set("email")} required maxLength={200} autoComplete="email" /></label>
      <label>The firmware's name<input value={f.firmware} onChange={set("firmware")} required maxLength={100} placeholder="PERF-1, CHOPPAH, my synth…" /></label>
      <label>Its source code (the repository)<input type="url" value={f.repo} onChange={set("repo")} required maxLength={300} placeholder="https://github.com/you/your-firmware" /></label>
      <label>What doesn't fit, and which branch or tag (optional)<textarea value={f.what} onChange={set("what")} maxLength={2000} rows={4} placeholder="region 'XIP' overflowed by 1800 bytes when I add a second delay… (branch: dev)" /></label>
      <input className="fyf-hp" tabIndex={-1} autoComplete="off" value={f.website} onChange={set("website")} aria-hidden="true" />
      <div className="row">
        <button type="submit" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Squeeze my firmware"}</button>
      </div>
      {state && state !== "sending" && <p className="status" role="alert">{state}</p>}
      <p className="status">
        We need the source code (GitHub, GitLab or Codeberg), not the .fwsc file: squeezing means building it again.
        Free. Your firmware stays yours: you choose whether to take the changes.
      </p>
    </form>
  );
}

export default function Shrink() {
  return (
    <div className="detail shr">
      <p className="kicker">M-VAVE FM-1 · for firmware authors · free and open source (MIT)</p>
      <h1>FM-1 Squeeze</h1>
      <p className="lead">
        <b>Make your FM-1 firmware fit.</b> The FM-1 is a small suitcase. Add a sound, a feature or a Big Screen and the
        build stops: <code>region 'XIP' overflowed by 2132 bytes</code>. FM-1 Squeeze measures every compartment, then
        packs your firmware smaller, one safe step at a time, until it fits. It's the only tool we know of made for this.
      </p>
      <div className="row">
        <a className="btn" href={REPO}>Get FM-1 Squeeze on GitHub</a>
        <a className="btn ghost" href={RAW} download>Download fm1squeeze.py</a>
        <a className="btn ghost" href="https://youtu.be/WIYJnvlhR9w">Watch the video (2:55)</a>
        <a className="btn ghost" href="https://youtu.be/FVoRWq0BM4E">How-to video: two ways (2:39)</a>
      </div>

      <section className="contest">
        <h2>Squeeze my firmware: we run it for you</h2>
        <p>
          No toolchain at hand? Send us where your firmware's source is. We run FM-1 Squeeze on it and email you the
          report, the changes as a patch, and a test build (.fwsc) to try on your FM-1.
        </p>
        <ShrinkForm />
      </section>

      <section>
        <h2>The suitcase</h2>
        <ul>
          {SUITCASE.map(([n, s, u, w]) => <li key={n}><b>{n}: about {s} {u}</b>, {w}</li>)}
        </ul>
        <p>
          Of the FM-1 firmwares we tried to make Big Screen, about 30 didn't fit: some by tens of kilobytes, one by
          8 bytes. Felucca-style firmwares and Charles Vestal's fm1-base apps pack differently, but hit the same walls.
        </p>
      </section>

      <section className="contest">
        <h2>Example: PERF-1 1.1.0 + Big Screen (Felucca family)</h2>
        <p>Before:</p>
        <Bar label="Code (flash)" used={575572} total={573440} over={2132} />
        <p>After one step, code compiled for size (the sound engine untouched):</p>
        <Bar label="Code (flash)" used={552276} total={573440} />
        <Bar label="RAM" used={98200} total={98304} />
        <Bar label="Pool" used={339660} total={344064} />
        <p>From 2,132 bytes too big to 21 KB to spare. PERF-1 is by deamonSLINKY.</p>
      </section>

      <section className="contest">
        <h2>Example: CHOPPAH 1.6 + Big Screen (fm1-base family)</h2>
        <p>It fits, and the report shows where the room went:</p>
        <Bar label="Code (flash)" used={572488} total={647100} />
        <Bar label="RAM" used={94828} total={98304} />
        <Bar label="Pool" used={322672} total={344064} />
        <p>
          Biggest in code: <b>CH_BANK, the break samples: 368 KB</b>, nearly two thirds of the code space. Biggest in
          the pool: <b>pcm_a, 213 KB</b> of sample memory. Your sounds are what fill the suitcase, so that's where to
          look first. CHOPPAH is by profikid.
        </p>
      </section>

      <section>
        <h2>How it packs</h2>
        <ol>
          <li><b>Weigh.</b> It builds your firmware with your own build, shows how full each part is, and lists what's biggest in it.</li>
          <li><b>Fold small.</b> Code compiled for size (<code>-Oz</code>) wherever it was <code>-Os</code>. Your sound engine's <code>-O2</code> code is never touched.</li>
          <li><b>Leave the developer's tools at home.</b> USB serial console, debug stats, crash history: the player never sees them.</li>
          <li><b>Only if you say so</b> (<code>--deep</code>): features, such as multitrack USB recording or Bluetooth extras.</li>
          <li><b>Rebuild after every step</b>, stop at the first build that fits, and give you the edits as a patch.</li>
        </ol>
        <p>
          It never lowers your firmware's own safety checks. If nothing fits, your files are put back as they were. When
          RAM is short but the pool has room, it tells you which big arrays could move there.
        </p>
      </section>

      <section>
        <h2>Use it</h2>
        <p>Run it where your firmware already builds. Python 3, nothing to install.</p>
        <pre><code>{`python3 fm1squeeze.py report  my-firmware      # how full is it?
python3 fm1squeeze.py squeeze my-firmware      # make it fit
python3 fm1squeeze.py squeeze my-firmware --deep
python3 fm1squeeze.py squeeze . --build "sh build_ble.sh"`}</code></pre>
        <p>
          Works on Felucca-style firmwares (<code>tools/build.py</code> + <code>firmware/app.ld</code>) and fm1-base
          apps (<code>fm1.toml</code>), Big Screen or not. Questions or a firmware it can't help yet: open an issue on{" "}
          <a href={REPO}>GitHub</a>.
        </p>
      </section>
    </div>
  );
}
