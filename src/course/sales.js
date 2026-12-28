// sales.js: FM-1 Academy is open and every course is free until further notice (the user, 2026-12-28): catalog.json's
// "sales_open" is null, so nothing is sold. A date there would start sales on it (set SALES_OPEN in the Worker too).
import CATALOG from "./catalog.json";
import { LANG, tx } from "./i18n.js";

export const SALES_OPEN = CATALOG.sales_open ? Date.parse(CATALOG.sales_open) : Infinity;
export const salesOpen = () => Date.now() >= SALES_OPEN;
const fmt = (o) => (SALES_OPEN === Infinity ? "" : new Intl.DateTimeFormat(LANG === "en" ? "en-US" : LANG, { timeZone: "America/Bogota", ...o }).format(SALES_OPEN));
export const OPENS_DATE = fmt({ month: "long", day: "numeric", year: "numeric" });
export const OPENS_DAY = fmt({ month: "long", day: "numeric" });
/** "US $25" while courses are sold; "Free." while they are not. */
export const priceText = (usd) => (salesOpen() ? `US $${usd}` : SALES_OPEN === Infinity ? tx("Free.") : tx("US ${0} from {1}", [usd, OPENS_DAY]));
