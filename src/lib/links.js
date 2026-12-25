// ---------- Links til billede/video ----------
export function normalizeUrl(v) {
  v = (v || "").trim();
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = "https://" + v;
  return v.slice(0, 600);
}

export function parseYouTube(url) {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export const isImageUrl = (u) => /\.(jpe?g|png|gif|webp|avif)(\?.*)?$/i.test(u);

