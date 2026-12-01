// SimplyTheBest.jsx: the best sounds for the FM-1, by category. Hear each one (the same phrase on every sound, played
// in the browser from the very files the FM-1 gets), drag the ones you want into SLOOP's four user sample slots
// (USR1..USR4) while an FM-1 memory map fills up, then put them on your FM-1 over USB (Chrome / Edge, Web MIDI) and
// play them with FM-1 Big Screen. Every action has a button too: dragging is never the only way.
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchSlot, SlotSound, playPhrase, PHRASE_SECONDS } from "../lab/slotsound.js";
import { Link } from "react-router-dom";
import Contest from "../components/Contest.jsx";
import { connect, look, presetPlan, install, backup, checkBackup, restore } from "../lab/sloopslots.js";

const BASE = "simply-the-best/";
const SLOOP_BS = "https://pfkellogg.github.io/fm1-big-screen-builds/fw/sloop-2.8.5-bigscreen.fwsc";
const CAT_COLOR = { pianos: "#ffd21f", epianos: "#d79bff", tape: "#6edc96", winds: "#7cc4ff", more: "#ff9b6b" };

export default function SimplyTheBest() {
  const [cat, setCat] = useState(null);
  const [slots, setSlots] = useState(() => { try { const v = JSON.parse(localStorage.getItem("stbSlots")); return Array.isArray(v) && v.length === 4 ? v : [null, null, null, null]; } catch { return [null, null, null, null]; } });
  const [playing, setPlaying] = useState(null);
  const [over, setOver] = useState(null);            // a sound too big for the slots, shown pouring over the top
  const [dropHint, setDropHint] = useState(null);    // the slot under a dragged card
  const [say, setSay] = useState("");                // what just happened, for everyone (and screen readers)
  const ac = useRef(null), out = useRef(null), live = useRef(null), stopTimer = useRef(null);

  useEffect(() => { fetch(BASE + "catalog.json").then((r) => r.json()).then(setCat).catch(() => setSay("The sound list could not be loaded.")); }, []);
  useEffect(() => { localStorage.setItem("stbSlots", JSON.stringify(slots)); }, [slots]);

  const all = cat ? cat.categories.flatMap((c) => c.sounds.map((s) => ({ ...s, cat: c.id, catTitle: c.title }))) : [];
  const byId = (id) => all.find((s) => s.id === id) || (cat && cat.too_big.find((s) => s.id === id));
  const slotKb = cat ? cat.slot_kb : 80, total = cat ? cat.slots * cat.slot_kb : 320;
  const usedOf = () => [0, 1, 2, 3].reduce((a, k) => a + (slots[k] && byId(slots[k]) ? byId(slots[k]).kb : (nowIn(k) ? slotKb : 0)), 0);

  // ---- listening
  const stop = useCallback(() => {
    clearTimeout(stopTimer.current);
    if (live.current) { live.current.stopAll(); live.current = null; }
    setPlaying(null);
  }, []);
  const hear = async (s) => {
    if (playing === s.id) { stop(); return; }
    stop();
    if (!ac.current) { ac.current = new (window.AudioContext || window.webkitAudioContext)(); out.current = ac.current.createGain(); out.current.gain.value = 0.9; out.current.connect(ac.current.destination); }
    if (ac.current.state === "suspended") await ac.current.resume();
    setPlaying(s.id);
    try {
      const files = await fetchSlot(BASE + "sounds/" + s.id + "/");
      const snd = new SlotSound(ac.current, out.current, files, s.kind);
      live.current = snd;
      playPhrase(snd);
      stopTimer.current = setTimeout(() => { if (live.current === snd) { live.current = null; setPlaying(null); } }, PHRASE_SECONDS * 1000);
    } catch { setSay("That sound could not be loaded."); setPlaying(null); }
  };
  useEffect(() => stop, [stop]);

  // ---- slots
  const put = (id, at = null) => {
    const s = byId(id);
    if (!s) return;
    if (s.too_big) {                                  // more than all four slots: show it pouring over, then let go
      setOver(s.id);
      setSay(`${s.name} needs about ${s.kb} KB: more than all four slots together (${total} KB). It can't go in a slot.`);
      setTimeout(() => setOver(null), 4200);
      return;
    }
    setSlots((cur) => {
      const next = cur.map((x) => (x === id ? null : x));   // a sound sits in one slot only
      let k = at;
      if (k === null) k = next.indexOf(null);
      if (k < 0) { setSay("All four slots are full: drag a sound out (or press ✕) to make room."); return cur; }
      if (next[k]) setSay(`${byId(next[k]).name} came out of USR${k + 1}; ${s.name} is in it now.`);
      else setSay(`${s.name} is in USR${k + 1}.`);
      next[k] = id;
      return next;
    });
  };
  const remove = (k) => setSlots((cur) => { if (cur[k]) setSay(`${byId(cur[k]).name} came out of USR${k + 1}.`); const n = cur.slice(); n[k] = null; return n; });

  const onDragStart = (e, id, fromSlot = null) => {
    e.dataTransfer.setData("text/plain", JSON.stringify({ id, fromSlot }));
    e.dataTransfer.effectAllowed = "move";
  };
  const dropOnSlot = (e, k) => {
    e.preventDefault(); e.stopPropagation(); setDropHint(null);
    let d; try { d = JSON.parse(e.dataTransfer.getData("text/plain")); } catch { return; }
    if (d.fromSlot !== null && d.fromSlot !== undefined) {   // from one slot to another: swap them
      setSlots((cur) => { const n = cur.slice(); [n[k], n[d.fromSlot]] = [n[d.fromSlot], n[k]]; return n; });
    } else put(d.id, k);
  };
  // a sound dragged out of its slot and let go anywhere that isn't a slot (the drag ends with nothing taking it): out
  const endSlotDrag = (e, k) => { if (e.dataTransfer.dropEffect === "none") remove(k); };

  // ---- your FM-1: what's in its slots now, and what will replace it
  const [fm1, setFm1] = useState(null), [link, setLink] = useState(null), [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(""), [lastBackup, setLastBackup] = useState(null);
  const chosen = slots.map((id, k) => (id ? { k, s: byId(id) } : null)).filter(Boolean);
  const plan = fm1 ? presetPlan(fm1, chosen.map((c) => c.s.name)) : {};
  const nowIn = (k) => (fm1 && fm1.samples[k] && fm1.samples[k].zones ? fm1.samples[k].name : null);   // the FM-1's own, by name
  const known = (name) => name && all.find((x) => x.sample.trim() === name.trim().toUpperCase());
  const download = (bk) => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(bk)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = `fm1-sloop-backup-${bk.date.slice(0, 19).replace(/[:T]/g, "-")}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  const findFm1 = async () => {
    setBusy(true); setProgress("Looking for the FM-1…");
    try {
      const l = await connect(); const f = await look(l);
      setLink(l); setFm1(f);
      setProgress(f.sloop ? `Connected: ${f.version}. Its slots are shown above: drop a sound on one to replace it.`
        : `This FM-1 runs "${f.version}". The slots belong to SLOOP: install SLOOP with Big Screen first (the link below).`);
    } catch (err) { setProgress(err.message); }
    setBusy(false);
  };
  const putOnFm1 = async () => {
    setBusy(true);
    try {
      setProgress("Backing up your FM-1 first…");
      const bk = await backup(link, fm1.version, (f) => setProgress(`Backing up your FM-1 first… ${Math.round(f * 100)}%`));
      download(bk); setLastBackup(bk);
      for (let n = 0; n < chosen.length; n++) {
        const { k, s } = chosen[n];
        const pre = plan[s.name];
        if (pre === null || pre === undefined) throw new Error("All 32 user presets are used: free one on the FM-1 (SAVE > USER > ERASE), then try again. Your backup is saved.");
        const files = await fetchSlot(BASE + "sounds/" + s.id + "/");
        await install(link, files, s.name, k, pre, (f) => setProgress(`${n + 1} of ${chosen.length}: ${s.name} into USR${k + 1} · ${Math.round(f * 100)}%`));
      }
      const done = chosen.map(({ k, s }) => `${s.name} (USR${k + 1})`).join(", ");
      setFm1(await look(link)); setSlots([null, null, null, null]);
      setProgress(`Done: ${done}. Your backup was saved to your Downloads folder first. On the FM-1, SELECT or SAVE > PRESETS reaches the new sounds after the factory presets (U01…).`);
    } catch (err) { setProgress(err.message); }
    setBusy(false);
  };
  const [restoreFile, setRestoreFile] = useState(null), [restoreOk, setRestoreOk] = useState(false);
  const pickRestore = async (file) => {
    setRestoreOk(false);
    try {
      const bk = JSON.parse(await file.text());
      const objs = checkBackup(bk);
      const smp = objs.filter((o) => o.id >= 32 && o.id <= 35).map((o) => `USR${o.id - 31}: ${o.data.length ? String.fromCharCode(...o.data.slice(8, 16)).replace(/\0/g, "").trim() : "empty"}`);
      setRestoreFile({ bk, what: `${bk.firmware || "SLOOP"}, ${new Date(bk.date).toLocaleString()} · ${smp.join(" · ")}` });
    } catch (err) { setRestoreFile(null); setProgress(err.message); }
  };
  const doRestore = async (bk) => {
    setBusy(true);
    try {
      await restore(link, bk, (f) => setProgress(`Putting your backup back… ${Math.round(f * 100)}%`));
      setFm1(await look(link)); setRestoreOk(false);
      setProgress("Your FM-1 is back as it was in the backup: its slots, presets, projects and settings.");
    } catch (err) { setProgress(err.message); }
    setBusy(false);
  };

  const used = usedOf();
  const pct = Math.min(100, (used / total) * 100);
  const bigOne = over && byId(over);

  return (
    <div className="detail stb">
      <p className="kicker">M-VAVE FM-1 · SLOOP · free</p>
      <h1>Simply The Best</h1>
      <p className="lead">
        <b>The best sounds for your FM-1, ready to drop in.</b> Hear each one, drag the ones you love into the four
        slots (or press <b>＋ Add</b>), watch the FM-1's memory fill, then put them on your FM-1 with one click and play
        them big with FM-1 Big Screen.
      </p>

      <Contest id="pianos" />
      <p className="fmmy-more">🏆 More FMMY categories (Mellotron and every new one): <Link to="/fmmy">the FMMY Awards page</Link>.</p>

      {/* the four slots and the FM-1 memory map */}
      <section className="stb-board" aria-label="Your four slots">
        <div className="stb-conn">
          {fm1 ? <span>Your FM-1: <b>{fm1.version}</b></span> : <span>Connect your FM-1 to see what's in its slots now (Chrome or Edge, USB).</span>}
          <button className="btn ghost" disabled={busy} onClick={findFm1}>{fm1 ? "Read it again" : "Connect my FM-1"}</button>
        </div>
        <div className="stb-mem" aria-hidden="true">
          <div className="stb-mem-top"><b>FM-1 sample memory</b><span>{used} of {total} KB</span></div>
          <div className={"stb-chip" + (over ? " stb-chip-over" : "")}>
            {slots.map((id, k) => {
              const s = id && byId(id), own = !s && nowIn(k);
              return <div key={k} className={"stb-cell" + (own ? " own" : "")} style={{ "--c": s ? CAT_COLOR[s.cat] : own ? "#8a8aa0" : "transparent", "--f": s ? s.kb / slotKb : own ? 1 : 0 }}><span>USR{k + 1}</span></div>;
            })}
            {bigOne && <div className="stb-pour" style={{ "--over": (bigOne.kb - total) / total }}><b>{bigOne.name}</b> {bigOne.kb} KB<br />{bigOne.kb - total} KB too much</div>}
          </div>
          <div className="stb-memline"><span style={{ width: pct + "%" }} /></div>
        </div>

        <div className="stb-slots">
          {slots.map((id, k) => {
            const s = id && byId(id);
            return (
              <div key={k} className={"stb-slot" + (dropHint === k ? " hint" : "") + (s ? " full" : "")}
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDropHint(k); }}
                onDragLeave={() => setDropHint(null)} onDrop={(e) => dropOnSlot(e, k)}
                style={{ "--c": s ? CAT_COLOR[s.cat] : "var(--line)" }}>
                <div className="stb-slot-name">USR{k + 1}</div>
                {fm1 && (
                  <div className={"stb-now" + (s ? " out" : "")}>
                    On your FM-1: <b>{nowIn(k) ? (known(nowIn(k)) ? known(nowIn(k)).name : nowIn(k)) : "empty"}</b>
                    {s && nowIn(k) ? " → replaced by" : s ? " → gets" : ""}
                  </div>
                )}
                {s ? (
                  <div className="stb-in" draggable onDragStart={(e) => onDragStart(e, id, k)} onDragEnd={(e) => endSlotDrag(e, k)}
                    title="Drag it out to take it out of the slot">
                    <b>{s.name}</b><small>{s.catTitle} · {s.kb} KB</small>
                    <div className="row">
                      <button className="btn ghost" onClick={() => hear(s)}>{playing === s.id ? "■ Stop" : "▶ Hear"}</button>
                      <button className="btn ghost" aria-label={`Take ${s.name} out of USR${k + 1}`} onClick={() => remove(k)}>✕</button>
                    </div>
                  </div>
                ) : <div className="stb-empty">{fm1 && nowIn(k) ? "Drop a sound here to replace it" : "Drop a sound here"}</div>}
              </div>
            );
          })}
        </div>
        <p className="stb-say" role="status" aria-live="polite">{say}</p>
      </section>

      {/* the sounds, by category */}
      {!cat ? <p>Loading the sounds…</p> : (
        <>
          {cat.categories.map((c) => (
            <section key={c.id} className="stb-cat" style={{ "--c": CAT_COLOR[c.id] }}>
              <h2>{c.title}</h2>
              <div className="stb-grid">
                {c.sounds.map((s) => {
                  const at = slots.indexOf(s.id);
                  return (
                    <div key={s.id} className={"stb-card" + (at >= 0 ? " chosen" : "")} draggable onDragStart={(e) => onDragStart(e, s.id)}>
                      <b>{s.name}</b>
                      <p>{s.what}</p>
                      <div className="row">
                        <button className="btn" onClick={() => hear({ ...s, cat: c.id })}>{playing === s.id ? "■ Stop" : "▶ Hear"}</button>
                        {at >= 0 ? <span className="stb-at">in USR{at + 1}</span>
                          : <button className="btn ghost" onClick={() => put(s.id)}>＋ Add</button>}
                      </div>
                      <small className="stb-credit">{s.kb} KB · {s.credit}</small>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <section className="stb-cat" style={{ "--c": "#f05a5a" }}>
            <h2>Too big for a slot</h2>
            <div className="stb-grid">
              {cat.too_big.map((s) => (
                <div key={s.id} className="stb-card big" draggable onDragStart={(e) => onDragStart(e, s.id)}>
                  <b>{s.name}</b><p>{s.what}</p>
                  <div className="row">
                    <button className="btn ghost" onClick={() => put(s.id)}>＋ Try it in the slots</button>
                    {s.link && <a className="btn ghost" href={s.link}>Its Big Screen firmware</a>}
                  </div>
                  <small className="stb-credit">{s.kb} KB · {s.credit}</small>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* on the FM-1 */}
      <section className="stb-go">
        <h2>Put them on your FM-1</h2>
        <ol>
          <li>Your FM-1 needs <b>SLOOP</b> (2.4 or later). For the big screen, install <b>SLOOP with Big Screen</b>:{" "}
            <a href={SLOOP_BS}>sloop-2.8.5-bigscreen.fwsc</a> (or <a href="#/bigscreen-fws">all Big Screen firmware</a>).</li>
          <li>Plug the FM-1 into this computer with USB, open this page in <b>Chrome or Edge</b> and press <b>Connect my FM-1</b>:
            the slots show what's on it now.</li>
          <li>Drop the new sounds on the slots you want to change, then press the button below. It <b>saves a backup of your
            FM-1 first</b> (all four slots, your user presets, projects and settings, to your Downloads folder, in the format
            SLOOP's own editor uses), then puts the new sounds in. Only the slots you changed are written.</li>
        </ol>
        <div className="row">
          {!fm1 && <button className="btn" disabled={busy} onClick={findFm1}>Connect my FM-1</button>}
          {fm1 && fm1.sloop && <button className="btn" disabled={busy || !chosen.length} onClick={putOnFm1}>Back up my FM-1, then put them on it</button>}
        </div>
        {fm1 && fm1.sloop && chosen.length === 0 && <p>Drop at least one new sound on a slot first.</p>}
        <p className="status" role="status" aria-live="polite">{progress}</p>

        {fm1 && fm1.sloop && (
          <div className="stb-restore">
            <h3>Put a backup back</h3>
            <p>Undo: everything as it was in a backup file (the slots, presets, projects and settings). Stop the song first.</p>
            <div className="row">
              {lastBackup && <button className="btn ghost" disabled={busy} onClick={() => doRestore(lastBackup)}>Undo: restore the backup made just now</button>}
              <label className="btn ghost">Choose a backup file…
                <input type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files[0] && pickRestore(e.target.files[0])} />
              </label>
            </div>
            {restoreFile && (
              <>
                <p>{restoreFile.what}</p>
                <label className="stb-agree"><input type="checkbox" checked={restoreOk} onChange={(e) => setRestoreOk(e.target.checked)} />{" "}
                  Replace what's on my FM-1 now with this backup.</label>
                <button className="btn" disabled={busy || !restoreOk} onClick={() => doRestore(restoreFile.bk)}>Restore this backup</button>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
