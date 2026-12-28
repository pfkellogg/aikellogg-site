// sales.js: FM-1 Academy sells nothing before catalog.json's sales_open (January 1, 2027, 00:00 Bogotá). Until then
// every buy button is a disabled "Opens January 1, 2027" and prices read "US $25 from January 1". (The Worker refuses
// Ko-fi course purchases before then too.) Free lessons and the free test stay open.
import CATALOG from "./catalog.json";
import { LANG, tx } from "./i18n.js";

export const SALES_OPEN = Date.parse(CATALOG.sales_open);
export const salesOpen = () => Date.now() >= SALES_OPEN;
const fmt = (o) => new Intl.DateTimeFormat(LANG === "en" ? "en-US" : LANG, { timeZone: "America/Bogota", ...o }).format(SALES_OPEN);
export const OPENS_DATE = fmt({ month: "long", day: "numeric", year: "numeric" });   // "January 1, 2027"
export const OPENS_DAY = fmt({ month: "long", day: "numeric" });                    // "January 1"
/** "US $25", or "US $25 from January 1" before sales open. */
export const priceText = (usd) => (salesOpen() ? `US $${usd}` : tx("US ${0} from {1}", [usd, OPENS_DAY]));
