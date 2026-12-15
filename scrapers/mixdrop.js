/* DooFlix-style MixDrop QuickJS scraper. */
(function (root) {
  "use strict";

  const UA = "Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
  function headers(referer) {
    const h = {"Accept":"*/*", "User-Agent":UA};
    if (referer) h["Referer"] = referer;
    return h;
  }
  function absolute(value, base) { try { return new URL(String(value), base).href; } catch (_) { return ""; } }
  function unpack(source) {
    const text = String(source || "");
    if (!/eval\s*\(function\(p,a,c,k,e,d\)/.test(text)) return text;
    const m = text.match(/eval\s*\(function\(p,a,c,k,e,d\)\s*\{[\s\S]*?\}\s*\(([\'\"](?:\\.|[^\'\"\\])*[\'\"]),(\d+),(\d+),([\'\"](?:\\.|[^\'\"\\])*[\'\"]\.split\('\\|'\)),(\d+),\{\}\)\)/);
    if (!m) return text;
    let payload, words;
    try { payload = Function("return " + m[1])(); words = Function("return " + m[4])(); } catch (_) { return text; }
    const base = Number(m[2]), count = Number(m[3]);
    const chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const key = n => { let s = ""; do { s = chars[n % base] + s; n = Math.floor(n / base); } while (n > 0); return s; };
    for (let i = count - 1; i >= 0; i--) if (words[i]) payload = payload.replace(new RegExp("\\b" + key(i) + "\\b", "g"), words[i]);
    return payload;
  }
  function quality() { return "Unknown"; }
  async function getStreams(input) {
    if (!input || !/^https?:/i.test(input)) return [];
    const pageUrl = String(input).replace(/\/f\//, "/e/");
    const response = await fetch(pageUrl, {headers: headers(input)});
    if (!response.ok) return [];
    const body = unpack(await response.text());
    const match = body.match(/wurl[\s\S]*?=[\s]*\\?["']([^"']+)\\?["'];?/i);
    if (!match) return [];
    const url = absolute(match[1].replace(/\\\//g, "/").replace(/\\$/, ""), response.url || pageUrl);
    if (!url) return [];
    return [{
      id: "mixdrop:0:" + url,
      title: "MixDrop",
      name: "MixDrop",
      url: url,
      quality: quality(),
      language: "Unknown",
      headers: headers(input),
      subtitles: []
    }];
  }
  function unsupported() { return []; }
  const api = {search:unsupported, movie:unsupported, tv:unsupported, episode:unsupported, getStreams:getStreams};
  if (typeof module !== "undefined") module.exports = api; else root.MixDropScraper = api;
})(this);
