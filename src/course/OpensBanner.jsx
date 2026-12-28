// OpensBanner.jsx: "FM-1 Academy is open. All courses are free until further notice." on #/academy, the home page and the
// free test, while nothing is sold (catalog.json sales_open).
import { Link } from "react-router-dom";
import CATALOG from "./catalog.json";
import { salesOpen } from "./sales.js";

export default function OpensBanner({ noLink = false }) {
  if (salesOpen()) return null;
  return (
    <p className="acad-opens">
      <span>{CATALOG.academy} is open. All courses are free until further notice.</span>{" "}
      {!noLink && <Link to="/academy/test">Try the free test →</Link>}
    </p>
  );
}
