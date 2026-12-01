// Fmmy.jsx: the FMMY Awards (said "Fammy", rhymes with Grammy): every category on one page, a button for each
// (#/fmmy/pianos, #/fmmy/mellotrons). Each category is a contest file in public/simply-the-best/contest/<id>.json.
import { NavLink, useParams } from "react-router-dom";
import Contest from "../components/Contest.jsx";

export const CATEGORIES = [
  { id: "pianos", label: "🎹 Piano" },
  { id: "mellotrons", label: "🎞 Mellotron" },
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
