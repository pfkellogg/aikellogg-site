// BeforeAfter.jsx: the FM-1's small screen next to the same screen in FM-1 Big Screen, on every course page. The picture is a
// real screen of a firmware (public/dashboard/screens), and the big one is made by the app's own Smooth (src/lab/bigscreen.js).
import { useEffect, useRef, useState } from "react";
import { SCALE, SIDE, draw, fromImageData, smooth } from "../lab/bigscreen.js";
import { rich, tx } from "./i18n.js";

// SHRUB and Serum 2 have no Big Screen build of their own: they show SLOOP's screen, and say so.
const PICTURE = { firmware: ["felucca", "Felucca"], s1vave: ["s1vave", "S1Vave"], infekt: ["infekt", "InfeKt"] };

export default function BeforeAfter({ course }) {
  const [id, name] = PICTURE[course.id] || ["sloop", "SLOOP"];
  const small = useRef(null), big = useRef(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      if (!small.current || !big.current) return;
      const c = document.createElement("canvas");
      c.width = c.height = SIDE;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, SIDE, SIDE);
      const px = fromImageData(ctx.getImageData(0, 0, SIDE, SIDE));
      draw(small.current, px, SIDE);
      draw(big.current, smooth(px), SIDE * SCALE);
    };
    img.onerror = () => setOk(false);
    img.src = `/dashboard/screens/${id}.png`;
  }, [id]);
  if (!ok) return null;
  return (
    <div className="ba">
      <figure>
        <figcaption><b>{tx("Before")}</b>{tx("The FM-1's own screen")}</figcaption>
        <canvas ref={small} className="ba-small" role="img" aria-label={tx("{0} on the FM-1's small screen", [name])} />
      </figure>
      <span className="ba-arrow" aria-hidden="true">→</span>
      <figure>
        <figcaption><b>{tx("After")}</b>{tx("The same screen in FM-1 Big Screen")}</figcaption>
        <canvas ref={big} className="ba-big" role="img" aria-label={tx("The same {0} screen, large, on a computer", [name])} />
      </figure>
      <p className="ba-note">{rich("A real screen from <0>{0}</0>. The sizes are an example: on your computer you make it as big as you like.", [name], [<b />])}</p>
    </div>
  );
}
