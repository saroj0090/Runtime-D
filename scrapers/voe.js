/* DooFlix-style Voe QuickJS scraper. */
(function (root) {
  "use strict";

  const UA = "Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
  const MAIN = "https://voe.sx";
  function headers(referer, origin) {
    const h = {"Accept":"*/*", "User-Agent":UA};
    if (referer) h["Referer"] = referer;
    if (origin) h["Origin"] = origin;
    return h;
  }
  function absolute(value, base) { try { return new URL(String(value), base).href; } catch (_) { return ""; } }
  function rot13(input) { return String(input).replace(/[A-Za-z]/g, c => String.fromCharCode(c <= "Z" ? (c.charCodeAt(0)-65+13)%26+65 : (c.charCodeAt(0)-97+13)%26+97)); }
  function b64(input) {
    const text = String(input || "").replace(/\s/g, "");
    if (typeof atob === "function") { try { return atob(text); } catch (_) {} }
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let out = "", bits = 0, value = 0;
    for (let i = 0; i < text.length; i++) { const n = alphabet.indexOf(text[i]); if (n < 0) continue; value = (value << 6) | n; bits += 6; if (bits >= 8) { bits -= 8; out += String.fromCharCode((value >> bits) & 255); } }
    return out;
  }
  function decryptF7(encoded) {
    try {
      let value = rot13(encoded);
      ["@$", "^^", "~@", "%?", "*~", "!!", "#&"].forEach(p => { value = value.split(p).join("_"); });
      value = value.replace(/_/g, "");
      value = b64(value);
      value = Array.from(value).map(c => String.fromCharCode(c.charCodeAt(0) - 3)).join("");
      value = value.split("").reverse().join("");
      return JSON.parse(b64(value));
    } catch (_) { return null; }
  }
  function extractEncoded(html) {
    const m = String(html || "").match(/<script[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!m) return "";
    const body = m[1].trim();
    try { const parsed = JSON.parse(body); if (Array.isArray(parsed) && parsed[0]) return String(parsed[0]); } catch (_) {}
    return body.replace(/^\s*\[\s*["']/, "").replace(/["']\s*\]\s*$/, "");
  }
  async function getStreams(input) {
    if (!input || !/^https?:/i.test(input)) return [];
    const first = await fetch(input, {headers: headers(input)});
    if (!first.ok) return [];
    let pageUrl = first.url || input;
    let html = await first.text();
    const redirect = html.match(/window\.location\.href\s*=\s*['"]([^'"]+)['"]/i);
    if (redirect) {
      const next = await fetch(absolute(redirect[1], pageUrl), {headers: headers(input)});
      if (!next.ok) return [];
      pageUrl = next.url || absolute(redirect[1], pageUrl);
      html = await next.text();
    }
    const decoded = decryptF7(extractEncoded(html));
    if (!decoded) return [];
    const result = [];
    const m3u8 = decoded.source ? absolute(decoded.source, pageUrl) : "";
    const mp4 = decoded.direct_access_url ? absolute(decoded.direct_access_url, pageUrl) : "";
    if (m3u8) result.push({id:"voe:hls:"+m3u8,title:"Voe",name:"Voe",url:m3u8,quality:"Unknown",language:"Unknown",headers:headers("", MAIN+"/"),subtitles:[]});
    if (mp4) result.push({id:"voe:mp4:"+mp4,title:"Voe MP4",name:"Voe MP4",url:mp4,quality:"Unknown",language:"Unknown",headers:headers(input),subtitles:[]});
    return result;
  }
  function unsupported() { return []; }
  const api = {search:unsupported,movie:unsupported,tv:unsupported,episode:unsupported,getStreams:getStreams};
  if (typeof module !== "undefined") module.exports = api; else root.VoeScraper = api;
})(this);
