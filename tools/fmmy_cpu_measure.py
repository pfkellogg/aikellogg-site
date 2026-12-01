"""Processor cost of each FMMY piano: in Joakim Eriksson's FM-1 emulator (FM1_STRICT: each instruction takes its measured
cycles, as on the FM-1's chip), the firmware holds a 6-note chord (C3 E3 G3 C4 E4 G4, sent over USB as the contest's notes
are) and the clock is lowered until the sound breaks up (3 or more audio halves not refilled in time: the whole firmware,
its screen included, has to keep up while the chord plays). Its cost = the lowest clock that still keeps up / the FM-1's 240 MHz.
    measure.py [id ...]   -> cpu.json"""
import concurrent.futures, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path
EMU = Path.home() / 'claude-apps/ref/fm1-emu/target/release/fm1-live'
OUT = Path.home() / 'claude-apps/fm1-big-screen-factory/out'
BK = Path.home() / 'claude-apps/fm1_sounds/backups/m-flasher/fm1-20261201-130415-SLOOP-before-piano-tour.bin'
SX = lambda *b: 'F07D464C' + ''.join(f'{x:02X}' for x in b) + 'F7'
SLOOP = dict(fw=OUT / 'sloop-2.8.5-bigscreen.fwsc', flash=BK)
P = {
    'aikgrand': dict(SLOOP, setup=[SX(0x1B, 0), SX(20, 0)]),
    'sloop-grand': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 4, 0)]),
    'sloop-felt': dict(SLOOP, setup=[SX(0x1B, 0), SX(20, 7)]),
    'sloop-fmgrand': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 1, 21)]),
    'erik37': dict(fw=OUT / 'erik37-1.3-bigscreen.fwsc'),
    'grainpiano': dict(fw=OUT / 'grainpiano-1.5-bigscreen.fwsc'),
    'clairpiano': dict(fw=OUT / 'clairpiano-1.0.1-bigscreen.fwsc'),
    'melodee': dict(fw=OUT / 'melodee-1.6.1-bigscreen-squeezed.fwsc'),
    'frodhes': dict(fw=OUT / 'frodhes-0.9.11-bigscreen.fwsc'),
}
# the Mellotrons (FMMY Mellotron 2026): SLOOP's slot sounds set as sloop_mels.py sets them (MEL FLUT is in USR1 of the
# backup; the strings and choir slots are the same engine and size), FMEL-1's tapes by its TRACK knob (remote knob 6)
import json as _j
_fl = _j.loads((Path.home() / 'claude-apps/aikellogg-site/public/simply-the-best/sounds/flute/sound.json').read_text())
_v = list(_fl['values']); _v[_fl['set_id']] = 8
v14 = lambda x: [(x + 8192) & 127, ((x + 8192) >> 7) & 127]
FMEL = OUT / 'fmel-1.3-bigscreen.fwsc'
P.update({
    'aik-flute-slot': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 4, 5)] + [SX(3, 0, k, *v14(v)) for k, v in enumerate(_v)]),
    'sloop-lofi-flute': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 4, 5)]),
    'fmel-flute': dict(fw=FMEL),
    'fmel-choir': dict(fw=FMEL, setup=['F07D46530406' + '01F7']),
    'fmel-cello': dict(fw=FMEL, setup=['F07D46530406' + '02F7']),
})
# Winds & Brass (FMMY 2026): SLOOP's own, and FMEL-1's SAX (tape E: knob 6, 4 clicks); the AIK winds are the SAMPLE
# engine in a slot like the Mellotron slots (aik-flute-slot)
P.update({
    'syn-brass': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 0, 11)]),
    'brass-sect': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 9, 3)]),
    'cz-brass': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 2, 4)]),
    'horn-stab': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 4, 3)]),
    'pan-flute': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 0, 16)]),
    'sloop-harmonica': dict(SLOOP, setup=[SX(0x1B, 0), SX(8, 5, 4)]),
    'fmel-sax': dict(fw=FMEL, setup=['F07D46530406' + '04F7']),
})
CHORD = [48, 52, 55, 60, 64, 67]
MS = 6000

def run(p, mhz, chord, ms=None):
    with tempfile.TemporaryDirectory() as tmp:
        sends = [f'{2500 + 40 * i}:{h}' for i, h in enumerate(p.get('setup', []))]
        if chord:
            sends += [f'3500:90{n:02X}64' for n in CHORD]
        args = [str(EMU), '--fwsc', str(p['fw']), '--mhz', str(mhz), '--usb', '--shot', str(ms or MS)]
        if p.get('flash'):
            shutil.copy(p['flash'], f'{tmp}/f.bin'); args += ['--flash', f'{tmp}/f.bin']
        env = dict(os.environ, FM1_STRICT='1', FM1_NO_PLAY='1', FM1_USB_SEND=';'.join(sends) or '0:FE', FM1_USB_WAV=f'{tmp}/u.raw')
        try:
            r = subprocess.run(args, env=env, capture_output=True, text=True, timeout=900, cwd=tmp)
        except subprocess.TimeoutExpired:
            return None, 0
        m = re.search(r'starved: (\d+)', r.stdout)
        import array
        a = array.array('h', open(f'{tmp}/u.raw', 'rb').read() if os.path.exists(f'{tmp}/u.raw') else b'')
        w = a[int(3.6 * 44100) * 2:int(4.6 * 44100) * 2]          # the chord's first second
        return (int(m[1]) if m else None), (max(map(abs, w)) if w else 0)

def held(p, mhz):
    """Breakups while the chord holds: the run to 6.5 s minus the run to 4.0 s (the note-on burst, the first half second
    after the keys go down at 3.5 s, is left out: that is the firmware starting notes, not the sound's own cost)."""
    a, _ = run(p, mhz, True, 4000); b, _ = run(p, mhz, True, 6500)
    return None if a is None or b is None else b - a

def cost_held(pid):
    p = P[pid]; lo, hi = 10, 240
    s, peak = run(p, 240, True)
    if s is None or peak < 50:
        return pid, dict(error=f'240 MHz: starved {s}, peak {peak}')
    while hi - lo > 3:
        mid = (lo + hi) // 2
        h = held(p, mid)
        hi, lo = (mid, lo) if h is not None and h < 3 else (hi, mid)
    return pid, dict(held_mhz=hi, held_pct=round(100 * hi / 240))

def cost(pid):
    p = P[pid]; lo, hi = 20, 240                     # hi keeps up (checked), lo is the floor tried
    s, peak = run(p, 240, True); q = 0
    if s is None or peak < 50:
        return pid, dict(error=f'240 MHz: starved {s}, peak {peak}')
    if s - (q or 0) >= 3:
        return pid, dict(mhz=240, pct=100, note=f'breaks up even at 240 MHz ({s} starved)')
    while hi - lo > 5:
        mid = (lo + hi) // 2
        s, _ = run(p, mid, True)
        ok = s is not None and s < 3
        hi, lo = (mid, lo) if ok else (hi, mid)
    return pid, dict(mhz=hi, pct=round(100 * hi / 240))

ids = sys.argv[1:] or list(P)
res = {}
with concurrent.futures.ThreadPoolExecutor(4) as ex:
    for pid, r in ex.map(cost_held if os.environ.get('HELD') else cost, ids):
        print(pid, r, flush=True); res[pid] = r
f = Path(__file__).with_name('cpu.json'); old = json.loads(f.read_text()) if f.exists() else {}
for k, v in res.items(): old.setdefault(k, {}).update(v); f.write_text(json.dumps(old, indent=1))
