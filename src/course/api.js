// api.js: where the course server is (the site's Cloudflare Worker, like Ratings). To test against a local
// `npx wrangler dev --port 8789`: VITE_COURSE_API=http://localhost:8789 npx vite   (the default stays production)
export const COURSE_API = import.meta.env.VITE_COURSE_API || "https://dl.aikellogg.com";

export async function coursePost(path, body) {
  const r = await fetch(`${COURSE_API}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  return { ...j, ok: r.ok, status: r.status };
}

export async function courseGet(path) {
  const r = await fetch(`${COURSE_API}${path}`);
  const j = await r.json().catch(() => ({}));
  return { ...j, ok: r.ok, status: r.status };
}
