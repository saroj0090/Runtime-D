/* DooFlix-style DoodStream QuickJS scraper. */
(function (root) {
  "use strict";

  const UA = "Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
  const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  function absolute(value, base) { try { return new URL(String(value), base).href; } catch (_) { return ""; } }
  function baseOrigin(value) { try { const u = new URL(value); return u.origin; } catch (_) { return ""; } }
  function requestHeaders(referer) {
    const h = {"Accept":"*/*", "User-Agent":UA};
    if (referer) h["Referer"] = referer;
    return h;
  }
  function randomHash() {
    let out = "";
    for (let i = 0; i < 10; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    return out;
  }
  function quality(value) {
    const m = String(value || "").match(/\b(2160|1440|1080|720|576|480|360|240|144)p\b/i);
    return m ? m[1] + "p" : "Unknown";
  }
  function subtitles() { return []; }
  async function fetchText(url, referer) {
    const response = await fetch(url, {headers: requestHeaders(referer)});
    return {url: response.url || url, status: response.status, text: response.ok ? await response.text() : ""};
  }
  async function getStreams(input) {
    if (!input || !/^https?:/i.test(input)) return [];
    const embed = String(input).replace(/\/d\//, "/e/");
    const page = await fetchText(embed);
    if (!page.text) return [];
    const host = baseOrigin(page.url || embed);
    const match = page.text.match(/\/pass_md5\/[^'"\s<]+/i);
    if (!match || !host) return [];
    const passUrl = host + match[0];
    const tokenResponse = await fetchText(passUrl, page.url || embed);
    if (!tokenResponse.text) return [];
    const mediaUrl = tokenResponse.text.trim() + randomHash() + "?token=" + passUrl.substring(passUrl.lastIndexOf("/") + 1);
    const titleMatch = page.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const q = quality(titleMatch ? titleMatch[1] : page.text);
    return [{
      id: "doodstream:0:" + mediaUrl,
      title: "DoodStream " + q,
      name: "DoodStream",
      url: mediaUrl,
      quality: q,
      language: "Unknown",
      headers: {"Referer": host + "/", "User-Agent": UA},
      subtitles: subtitles()
    }];
  }
  function unsupported() { return []; }
  const api = {search:unsupported, movie:unsupported, tv:unsupported, episode:unsupported, getStreams:getStreams};
  if (typeof module !== "undefined") module.exports = api; else root.DoodStreamScraper = api;
})(this);
