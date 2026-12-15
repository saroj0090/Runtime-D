/* DooFlix-style StreamWish QuickJS scraper. */
(function (root) {
  "use strict";
  const UA = "Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
  const MAIN = "https://streamwish.to";
  function origin(value) { try { return new URL(value).origin + "/"; } catch (_) { return MAIN + "/"; } }
  function absolute(value, base) { try { return new URL(String(value).replace(/&amp;/g, "&"), base).href; } catch (_) { return ""; } }
  function headers(referer) {
    const o = {"Accept":"*/*","Connection":"keep-alive","Sec-Fetch-Dest":"empty","Sec-Fetch-Mode":"cors","Sec-Fetch-Site":"cross-site","Referer":MAIN+"/","Origin":MAIN+"/","User-Agent":UA};
    if (referer) o["X-Source-Referer"] = referer;
    return o;
  }
  function quality(value) { const m=String(value||"").match(/(?:^|[^0-9])(2160|1440|1080|720|576|480|360|240|144)p?(?:[^0-9]|$)/i); return m ? m[1]+"p" : "Unknown"; }
  function unpack(source) {
    const text=String(source||"");
    if(!/eval\s*\(function\(p,a,c,k,e,d\)/.test(text)) return text;
    const m=text.match(/eval\s*\(function\(p,a,c,k,e,d\)\s*\{[\s\S]*?\}\s*\((['"](?:\\.|[^'"\\])*['"]),(\d+),(\d+),(['"](?:\\.|[^'"\\])*['"]\.split\('\|'\)),(\d+),\{\}\)\)/);
    if(!m) return text;
    let payload, words; try { payload=Function("return "+m[1])(); words=Function("return "+m[4])(); } catch (_) { return text; }
    const base=Number(m[2]), count=Number(m[3]), chars="0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const key=n=>{let s="";do{s=chars[n%base]+s;n=Math.floor(n/base);}while(n>0);return s;};
    for(let i=count-1;i>=0;i--) if(words[i]) payload=payload.replace(new RegExp("\\b"+key(i)+"\\b","g"),words[i]);
    return payload;
  }
  function subtitles(text, base, h) {
    const out=[], re=/<track\b([^>]+)>/gi; let m;
    while((m=re.exec(text))){const a={};m[1].replace(/([\w-]+)\s*=\s*["']([^"']*)["']/g,(_,k,v)=>{a[k.toLowerCase()]=v;return _;});const u=absolute(a.src,base);if(u)out.push({id:"streamwish-subtitle-"+out.length,language:a.srclang||a.label||"Unknown",url:u,mimeType:a.type||"text/vtt",headers:h});}
    return out;
  }
  function parse(text, base, h) {
    const body=unpack(text), found=[], sub=subtitles(body,base,h);
    const add=value=>{const u=absolute(value,base);if(u&&/(?:\.m3u8(?:\?|$)|\.mp4(?:\?|$)|master\.txt(?:\?|$)|playlist(?:\.m3u8)?)/i.test(u)&&!found.some(x=>x.url===u))found.push({url:u,quality:quality(body+" "+u)});};
    let m; const fields=/(?:file|src|source|hls|file_url|fileUrl)\s*[:=]\s*["']([^"']+)["']/gi;while((m=fields.exec(body)))add(m[1]);
    const direct=/https?:\\?\/\\?\/[^"'\s\\]+\.(?:m3u8|mp4)(?:\?[^"'\s\\]*)?/gi;while((m=direct.exec(body)))add(m[0].replace(/\\\//g,"/"));
    const iframe=body.match(/<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i);
    return {iframe:iframe?absolute(iframe[1],base):"",found:found,subtitles:sub};
  }
  async function get(url, referer) { const r=await fetch(url,{headers:headers(referer||url)}); return {url:r.url||url,text:r.ok?await r.text():"",status:r.status}; }
  async function getStreams(url) {
    if(!url||!/^https?:/i.test(url))return [];
    const page=await get(resolveEmbed(url),url); let p=parse(page.text,page.url||url,headers(page.url||url));
    if(p.iframe){const frame=await get(p.iframe,page.url||url);const nested=parse(frame.text,frame.url||p.iframe,headers(frame.url||p.iframe));p.found=p.found.concat(nested.found);p.subtitles=p.subtitles.concat(nested.subtitles);}
    return p.found.map((x,i)=>({id:"streamwish:"+i+":"+x.url,title:"StreamWish "+x.quality,name:"StreamWish",url:x.url,quality:x.quality,language:"Unknown",headers:headers(p.iframe||page.url||url),subtitles:p.subtitles}));
  }
  function resolveEmbed(input){const s=String(input||"");if(s.indexOf("/f/")>=0)return MAIN+"/"+s.split("/f/")[1];if(s.indexOf("/e/")>=0)return MAIN+"/"+s.split("/e/")[1];return s;}
  function unsupported(){return [];}
  const api={search:unsupported,movie:unsupported,tv:unsupported,episode:unsupported,getStreams:getStreams};
  if(typeof module!=="undefined")module.exports=api;else root.StreamWishScraper=api;
})(this);
