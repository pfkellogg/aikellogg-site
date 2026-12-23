// OpensBanner.jsx: "FM-1 Academy opens January 1, 2027. Try the free test now →" on #/academy and the home page,
// until sales open (catalog.json sales_open). After that it shows nothing.
import { Link } from "react-router-dom";
import CATALOG from "./catalog.json";
import { salesOpen, OPENS_DATE } from "./sales.js";

export default function OpensBanner({ noLink = false }) {
  if (salesOpen()) return null;
  return (
    <p className="acad-opens">
      <span>{CATALOG.academy} opens {OPENS_DATE}.</span>{" "}
      {!noLink && <Link to="/academy/test">Try the free test now →</Link>}
    </p>
  );
}
