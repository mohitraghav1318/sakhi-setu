// Asks Cloudinary for a resized, auto-format/quality copy of an image, so a
// phone on slow data downloads only what it shows. Anything that is not a
// Cloudinary delivery URL is returned unchanged.
const MARKER = "/upload/";

export function cldUrl(url, width) {
  if (typeof url !== "string" || !url) return url;
  let host;
  try {
    host = new URL(url).hostname;
  } catch {
    return url;
  }
  if (host !== "res.cloudinary.com" || !url.includes(MARKER)) return url;
  const w = Math.round(Number(width));
  if (!Number.isFinite(w) || w <= 0) return url;
  const index = url.indexOf(MARKER) + MARKER.length;
  return `${url.slice(0, index)}f_auto,q_auto,w_${w},c_limit/${url.slice(index)}`;
}
