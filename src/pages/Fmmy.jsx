// Fmmy.jsx: the FMMY Awards (said "Fammy", rhymes with Grammy): every category on one page, a button for each
// (#/fmmy/pianos, #/fmmy/mellotrons). Each category is a contest file in public/simply-the-best/contest/<id>.json.
import { NavLink, useParams } from "react-router-dom";
import Contest from "../components/Contest.jsx";

export const CATEGORIES = [
  { id: "pianos", label: "🎹 Piano" },
  { id: "mellotrons", label: "🎞 Mellotron" },
  { id: "winds", label: "🎺 Winds & Brass" },
  { id: "taj", label: "🕌 Taj Mahal" },
];

export default function Fmmy() {
  const { cat } = useParams();
  const cur = CATEGORIES.find((c) => c.id === cat) || CATEGORIES[0];
  return (
    <div className="detail fmmy-page">
      <p className="kicker">M-VAVE FM-1 · vote · enter your own sound</p>
      <h1>🏆 The FMMY Awards</h1>
      <p className="lead">Say "Fammy", like Grammy. The best sound on the M-VAVE FM-1, in every category. The rule: the best sound
        with the least resources. The leaner, the better. It pays to squeeze.</p>
      <p>Two costs count: <b>memory</b> (the KB of samples a sound takes) and <b>processor</b> (how much of the FM-1's 240 MHz
        chip the firmware needs while a 6-note chord holds, measured in Joakim Eriksson's FM-1 emulator, which times every
        instruction as the chip does: we lower the clock until the held chord breaks up, in steps of about 3 MHz, so 2% apart is
        a tie). A synthesized sound takes no memory but pays in processor time; a sampled one is the other way round. A sound
        the computer or tablet plays (the FM-1 Big Screen app) costs the FM-1 neither. One honest limit: the figure is the
        whole firmware's, its screen and USB included. Inside SLOOP every sound shows the same figure, because SLOOP's own
        running needs about a quarter of the chip and the sound adds less than we can measure; it compares firmwares, not
        the sounds within one.</p>
      <nav className="fmmy-cats" aria-label="FMMY categories">
        {CATEGORIES.map((c) => (
          <NavLink key={c.id} to={"/fmmy/" + c.id} className={() => "btn" + (c.id === cur.id ? "" : " ghost")}
            aria-current={c.id === cur.id ? "page" : undefined}>{c.label}</NavLink>
        ))}
      </nav>
      <Contest key={cur.id} id={cur.id} />
    </div>
  );
}
