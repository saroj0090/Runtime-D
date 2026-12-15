/* DooFlix-style FileMoon scraper.  It is intentionally host-agnostic: the
 * caller supplies a FileMoon page URL and this module returns stream objects. */
(function (root) {
  "use strict";

  const UA = "Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
  const HOST = /(^|\.)filemoon\.(to|in|sx)$/i;

  function originOf(value) {
    try { const u = new URL(value); return u.origin; } catch (_) { return ""; }
  }
  function absolute(value, base) {
    if (!value) return "";
    try { return new URL(String(value).replace(/&amp;/g, "&"), base).href; } catch (_) { return ""; }
  }
  function headers(referer, language) {
    const out = {
      "Referer": referer,
      "User-Agent": UA,
      "Sec-Fetch-Dest": "iframe",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "cross-site"
    };
    if (language) out["Accept-Language"] = language;
    const origin = originOf(referer);
    if (origin) out["Origin"] = origin;
    return out;
  }
  function quality(value) {
    const m = String(value || "").match(/(?:^|[^0-9])(2160|1440|1080|720|576|480|360|240|144)p?(?:[^0-9]|$)/i);
    return m ? m[1] + "p" : "Unknown";
  }
  function addUrl(list, value, base, context) {
    const url = absolute(value, base);
    if (!url || !/^https?:/i.test(url)) return;
    if (!/(?:\.m3u8(?:\?|$)|\.mp4(?:\?|$)|master\.txt(?:\?|$)|playlist(?:\.m3u8)?)/i.test(url)) return;
    if (!list.some(x => x.url === url)) list.push({url:url, quality:quality((context || "") + " " + url)});
  }
  function tracks(html, base, defaultHeaders) {
    const result = [];
    const re = /<track\b([^>]+)>/gi;
    let m;
    while ((m = re.exec(String(html || "")))) {
      const attrs = {};
      m[1].replace(/([\w-]+)\s*=\s*["']([^"']*)["']/g, (_, k, v) => { attrs[k.toLowerCase()] = v; return _; });
      const url = absolute(attrs.src, base);
      if (url) result.push({id: "filemoon-subtitle-" + result.length, language: attrs.srclang || attrs.label || "Unknown", url:url, mimeType: attrs.type || "text/vtt", headers:defaultHeaders});
    }
    return result;
  }
  function unpackPacked(source) {
    const text = String(source || "");
    if (!/eval\s*\(function\(p,a,c,k,e,d\)/.test(text)) return text;
    const match = text.match(/eval\s*\(function\(p,a,c,k,e,d\)\s*\{[\s\S]*?\}\s*\((['"](?:\\.|[^'"\\])*['"]),(\d+),(\d+),(['"](?:\\.|[^'"\\])*['"]\.split\('\|'\)),(\d+),\{\}\)\)/);
    if (!match) return text;
    let payload, base, count, words;
    try { payload = JSON.parse(match[1].replace(/\\'/g, "'")); } catch (_) { try { payload = Function("return " + match[1])(); } catch (e) { return text; } }
    base = Number(match[2]); count = Number(match[3]);
    try { words = Function("return " + match[4])(); } catch (_) { return text; }
    const encode = function (n) {
      const chars = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
      let out = ""; do { out = chars[n % base] + out; n = Math.floor(n / base); } while (n > 0); return out;
    };
    for (let i = count - 1; i >= 0; i--) if (words[i]) payload = payload.replace(new RegExp("\\b" + encode(i) + "\\b", "g"), words[i]);
    return payload;
  }
  function parse(html, base, referer) {
    const sourceHeaders = headers(referer);
    const body = unpackPacked(html);
    const found = [];
    const iframe = body.match(/<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
    const urls = /(?:file|src|source|hls|file_url|fileUrl)\s*[:=]\s*["']([^"']+)["']/gi;
    let m;
    while ((m = urls.exec(body))) addUrl(found, m[1], base, body);
    const direct = /https?:\\?\/\\?\/[^"'\s\\]+\.(?:m3u8|mp4)(?:\?[^"'\s\\]*)?/gi;
    while ((m = direct.exec(body))) addUrl(found, m[0].replace(/\\\//g, "/"), base, body);
    return {iframe: iframe ? absolute(iframe[1], base) : "", found:found, subtitles:tracks(body, base, sourceHeaders)};
  }
  async function fetchText(url, referer, language) {
    const response = await fetch(url, {headers:headers(referer || url, language)});
    if (!response.ok) return {url:response.url || url, text:"", status:response.status};
    return {url:response.url || url, text:await response.text(), status:response.status};
  }
  async function getStreams(url) {
    if (!url || !/^https?:/i.test(url)) return [];
    let page = await fetchText(url, url);
    let parsed = parse(page.text, page.url || url, url);
    if (parsed.iframe) {
      const iframe = await fetchText(parsed.iframe, url, "en-US,en;q=0.5");
      const nested = parse(iframe.text, iframe.url || parsed.iframe, parsed.iframe);
      parsed.found = parsed.found.concat(nested.found);
      parsed.subtitles = parsed.subtitles.concat(nested.subtitles);
    }
    return parsed.found.map((entry, index) => ({
      id: "filemoon:" + index + ":" + entry.url,
      title: "FileMoon " + entry.quality,
      name: "FileMoon",
      url: entry.url,
      quality: entry.quality,
      language: "Unknown",
      headers: headers(parsed.iframe || page.url || url, "en-US,en;q=0.5"),
      subtitles: parsed.subtitles
    }));
  }
  function unsupported() { return []; }
  const api = {search:unsupported, movie:unsupported, tv:unsupported, episode:unsupported, getStreams:getStreams};
  if (typeof module !== "undefined") module.exports = api; else root.FileMoonScraper = api;
})(this);
