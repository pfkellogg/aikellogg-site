"""classical_tunings.py: aikellogg.com/classical/tunings.html + tunings.pdf — the 7 tunings of Big Screen Classical
(cents from the firmware's TEMP_CENTS, fm1-classical/app/engine.c) and a link + QR code to the tunings chapter of every
language version of the video. Edit VIDEOS, run with a Python that has qrcode, then Chrome prints the PDF."""
import base64, io, subprocess
from pathlib import Path
import qrcode
OUT = Path(__file__).resolve().parent.parent / "public" / "classical"
# (language, its own name, video id, seconds where the tunings chapter starts, chapter title)
VIDEOS = [l.split("|") for l in (Path(__file__).parent / "classical_videos.txt").read_text().splitlines() if l.strip()]
NOTES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "G♯", "A", "B♭", "B"]
T = [("EQUAL", "Equal temperament", "Today's piano", "Every semitone the same size. Every key sounds the same: no key is sweeter or rougher than another.",
      [0] * 12),
     ("WERCKMEISTER III", "Werckmeister III", "Bach's day, 1691", "Andreas Werckmeister's well temperament. Every key can be played, but each has its own colour: C major is sweet and calm, keys with many sharps are restless.",
      [11.7, 1.9, 3.9, 5.8, 1.9, 9.7, 0.0, 7.8, 3.9, 0.0, 7.8, 3.9]),
     ("KIRNBERGER III", "Kirnberger III", "Bach's pupil, 1779", "Johann Kirnberger studied with Bach. A pure major third C–E, and the rest spread so that every key still works.",
      [10.3, 0.5, 3.5, 4.4, -3.4, 8.3, 0.5, 6.9, 2.5, 0.0, 6.4, -1.4]),
     ("VALLOTTI", "Vallotti", "Italy, 1750s", "Francesco Vallotti's gentle well temperament: six fifths narrowed a little, six left pure. Close to equal, with a soft key colour.",
      [5.9, 0.0, 2.0, 3.9, -2.0, 7.8, -2.0, 3.9, 2.0, 0.0, 5.9, -3.9]),
     ("MEANTONE", "Quarter-comma meantone", "Renaissance: pure thirds", "The major thirds are pure, so chords in near keys glow. The price: one fifth (G♯ to E♭) is far too wide. Musicians call it the wolf, because it howls.",
      [10.3, -13.7, 3.5, 27.4, -3.4, 13.7, -10.2, 6.9, -17.1, 0.0, 24.0, -6.8]),
     ("PYTHAGOREAN", "Pythagorean", "Medieval: pure fifths", "Built from pure fifths, as in the Middle Ages. Open fifths and melodies ring; major thirds are wide and bright.",
      [-5.9, 7.8, -2.0, -11.7, 2.0, -7.8, 5.9, -3.9, 9.8, 0.0, -9.8, 3.9]),
     ("JUST (C)", "Just intonation in C", "Pure chords in C", "Every chord in C major is perfectly pure, with no beating at all. Move to a far key and it falls apart.",
      [15.6, 27.3, 19.5, 31.2, 1.9, 13.6, 5.8, 17.6, 29.3, 0.0, 33.2, 3.9])]


def qr(url):
    b = io.BytesIO(); qrcode.make(url, box_size=6, border=1).save(b, "PNG")
    return "data:image/png;base64," + base64.b64encode(b.getvalue()).decode()


def cents(row):
    cells = "".join(f'<td class="{"p" if c > 0 else "m" if c < 0 else ""}">{c:+.1f}</td>' if c else "<td>0</td>" for c in row)
    return f"<table class='c'><tr>{''.join(f'<th>{n}</th>' for n in NOTES)}</tr><tr>{cells}</tr></table>"


tun = "".join(f'''<section class="t"><h3><span class="lcd">{a}</span> {n}</h3><p class="era">{e}</p><p>{d}</p>{cents(c)}</section>''' for a, n, e, d, c in T)
vids = "".join(f'''<div class="v"><img src="{qr(f"https://youtu.be/{i}?t={s}")}" alt="QR code"><div><b dir="auto">{own}</b> <span class="lang">{lang}</span><br>
<a href="https://youtu.be/{i}?t={s}">youtu.be/{i}?t={s}</a><br><span class="ch" dir="auto">{ch}</span></div></div>''' for lang, own, i, s, ch in VIDEOS)
html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Big Screen Classical: the 7 tunings</title>
<meta name="description" content="The seven historical tunings of Big Screen Classical for the M-VAVE FM-1, with their cents, and the video in {len(VIDEOS)} languages.">
<link rel="icon" href="/favicon.svg">
<style>
body{{margin:0;background:#2a0f14;color:#f5ece0;font:18px/1.55 "Avenir Next",system-ui,sans-serif}}
.w{{max-width:900px;margin:0 auto;padding:2rem 1.2rem 4rem}} a{{color:#e9c676}}
h1{{font-family:Georgia,serif;color:#e9c676;font-size:2.4rem;margin:.2rem 0}} h2{{color:#e9c676;margin:2rem 0 .6rem}}
h3{{margin:0 0 .2rem;font-size:1.3rem}} .lcd{{font-family:Menlo,monospace;background:#120709;color:#e9c676;padding:.05rem .45rem;border-radius:5px;font-size:.9rem}}
.era{{color:#d8b98a;margin:0 0 .3rem;font-style:italic}} p{{margin:.3rem 0}}
.t{{background:#3a161c;border:1px solid #5b2a31;border-radius:12px;padding:1rem 1.2rem;margin:.9rem 0;break-inside:avoid}}
table.c{{border-collapse:collapse;margin-top:.5rem;width:100%;font-family:Menlo,monospace;font-size:.82rem}}
table.c th,table.c td{{border:1px solid #5b2a31;padding:.2rem;text-align:center}} table.c th{{color:#e9c676}}
td.p{{color:#9be0b0}} td.m{{color:#f2a0a0}}
.dl{{display:inline-block;background:#e9c676;color:#2a0f14;font-weight:700;font-size:1.4rem;padding:.6rem 1.4rem;border-radius:10px;text-decoration:none;margin:.6rem 0}}
.vs{{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:.8rem}}
.v{{display:flex;gap:.8rem;align-items:center;background:#3a161c;border-radius:12px;padding:.6rem;break-inside:avoid}} .v img{{width:96px;height:96px;background:#fff;border-radius:6px}}
.lang{{color:#d8b98a;font-size:.9rem}} .ch{{color:#d8b98a;font-size:.9rem}} .note{{color:#d8b98a;font-size:.95rem}}
@media print{{@page{{size:Letter;margin:12mm}} body{{background:#fff;color:#111;font-size:12pt}} a{{color:#111;text-decoration:none}}
 h1,h2,table.c th{{color:#7a1a26}} .t,.v{{background:#fff;border:1px solid #bbb}} .lcd{{background:#222}} .era,.lang,.ch,.note{{color:#444}} td.p{{color:#176b33}} td.m{{color:#a31b1b}} .dl,.home{{display:none}}
 .vs{{grid-template-columns:1fr 1fr}}}}
</style></head><body><div class="w">
<a class="home" href="./">← Big Screen Classical</a>
<h1>The 7 tunings of Big Screen Classical</h1>
<p>Bach did not play in equal temperament. On Big Screen Classical for the M-VAVE FM-1 you can hear why: turn <b>ALGORITHM</b> to choose one of seven historical tunings, and play the same chord in each.</p>
<a class="dl" href="tunings.pdf" download>⬇ Download the PDF</a>
<h2>Watch the tunings in your language</h2>
<p class="note">Each link starts the video at its tunings chapter (Step 4: Algorithm).</p>
<div class="vs">{vids}</div>
<h2>How to use them</h2>
<p><b>ALGORITHM</b> chooses the tuning; the screen shows its name at the top right. <b>Hold GLO for a second</b> to change the concert pitch: A = 440, 442, 443, 432, 430, Baroque 415 or Venetian 466.</p>
<p>The tables show how far each note is from equal temperament, in cents (a hundredth of a semitone), with A at 0. Green is higher, red is lower.</p>
<h2>The seven tunings</h2>{tun}
<h2>The wolf</h2>
<p>In meantone, play a chord in a near key, like C major: the thirds are pure and still. Then play G♯ and E♭ together: in this table that fifth is more than 40 cents too wide, and it howls. That is the wolf, and it is why musicians moved to well temperaments like Werckmeister's, and later to equal temperament.</p>
<p class="note">Big Screen Classical is free and open source (MIT): <a href="https://aikellogg.com/classical/">aikellogg.com/classical</a> · github.com/pfkellogg/fm1-classical. The tunings play on the FM-1's own sound; in BIG SCREEN sound the computer plays in equal temperament. Unofficial, by Patrick Kellogg, not made by M-VAVE. Support the Patrick Kellogg Foundation for the Performing Arts: ko-fi.com/aikellogg</p>
</div></body></html>'''
(OUT / "tunings.html").write_text(html)
subprocess.run(["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                "--virtual-time-budget=5000", f"--print-to-pdf={OUT / 'tunings.pdf'}", f"file://{OUT / 'tunings.html'}"], capture_output=True)
print("ok", OUT / "tunings.pdf")
