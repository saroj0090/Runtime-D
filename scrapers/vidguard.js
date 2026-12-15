/* DooFlix-style VidGuard QuickJS scraper. */
(function (root) {
  "use strict";

  const UA = "Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
  const MAIN = "https://vidguard.to";

  function originOf(value) { try { return new URL(value).origin; } catch (_) { return MAIN; } }
  function absolute(value, base) {
    if (!value) return "";
    try { return new URL(String(value).replace(/&amp;/g, "&"), base).href; } catch (_) { return ""; }
  }
  function headers(referer) {
    const ref = referer || MAIN + "/";
    return {
      "Accept": "*/*",
      "Connection": "keep-alive",
      "Sec-Fetch-Dest": "iframe",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "cross-site",
      "Referer": ref,
      "Origin": originOf(ref),
      "User-Agent": UA
    };
  }
  function quality(value) {
    const m = String(value || "").match(/(?:^|[^0-9])(2160|1440|1080|720|576|480|360|240|144)p?(?:[^0-9]|$)/i);
    return m ? m[1] + "p" : "Unknown";
  }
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
  function tracks(html, base, h) {
    const out = [], re = /<track\b([^>]+)>/gi; let m;
    while ((m = re.exec(String(html || "")))) {
      const attrs = {};
      m[1].replace(/([\w-]+)\s*=\s*["']([^"']*)["']/g, (_, k, v) => { attrs[k.toLowerCase()] = v; return _; });
      const url = absolute(attrs.src || attrs.file, base);
      if (url) out.push({id: "vidguard-subtitle-" + out.length, language: attrs.srclang || attrs.label || "Unknown", url: url, mimeType: attrs.type || "text/vtt", headers: h});
    }
    return out;
  }
  function parse(html, base, referer) {
    const body = unpack(html), h = headers(referer || base), found = [];
    const add = value => {
      const url = absolute(value, base);
      if (!url || !/^https?:/i.test(url) || !/(?:\.m3u8(?:\?|$)|\.mp4(?:\?|$)|master\.txt(?:\?|$)|playlist(?:\.m3u8)?)/i.test(url)) return;
      if (!found.some(x => x.url === url)) found.push({url: url, quality: quality(body + " " + url)});
    };
    let m;
    const fields = /(?:file|src|source|hls|file_url|fileUrl)\s*[:=]\s*["']([^"']+)["']/gi;
    while ((m = fields.exec(body))) add(m[1]);
    const direct = /https?:\\?\/\\?\/[^"'\s\\]+\.(?:m3u8|mp4)(?:\?[^"'\s\\]*)?/gi;
    while ((m = direct.exec(body))) add(m[0].replace(/\\\//g, "/"));
    const iframe = body.match(/<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
    return {iframe: iframe ? absolute(iframe[1], base) : "", found: found, subtitles: tracks(body, base, h)};
  }
  async function fetchText(url, referer) {
    const response = await fetch(url, {headers: headers(referer || url)});
    return {url: response.url || url, text: response.ok ? await response.text() : "", status: response.status};
  }
  async function getStreams(url) {
    if (!url || !/^https?:/i.test(url)) return [];
    const page = await fetchText(url, url);
    let parsed = parse(page.text, page.url || url, url);
    if (parsed.iframe) {
      const frame = await fetchText(parsed.iframe, page.url || url);
      const nested = parse(frame.text, frame.url || parsed.iframe, parsed.iframe);
      parsed.found = parsed.found.concat(nested.found);
      parsed.subtitles = parsed.subtitles.concat(nested.subtitles);
    }
    return parsed.found.map((entry, index) => ({
      id: "vidguard:" + index + ":" + entry.url,
      title: "VidGuard " + entry.quality,
      name: "VidGuard",
      url: entry.url,
      quality: entry.quality,
      language: "Unknown",
      headers: headers(parsed.iframe || page.url || url),
      subtitles: parsed.subtitles
    }));
  }
  function unsupported() { return []; }
  const api = {search: unsupported, movie: unsupported, tv: unsupported, episode: unsupported, getStreams: getStreams};
  if (typeof module !== "undefined") module.exports = api; else root.VidGuardScraper = api;
})(this);
