/* DooFlix-style HubCloud QuickJS scraper. */
(function (root) {
  "use strict";
  const UA = "Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
  function absolute(value, base) { try { return new URL(String(value), base).href; } catch (_) { return ""; } }
  function headers(referer) { const h={"Accept":"*/*","User-Agent":UA}; if(referer)h["Referer"]=referer; return h; }
  function quality(text) { const m=String(text||"").match(/(\d{3,4})[pP]/); return m ? m[1]+"p" : "2160p"; }
  function tracks(html, base, h) { const out=[], re=/<track\b([^>]+)>/gi; let m; while((m=re.exec(String(html||"")))) { const a={}; m[1].replace(/([\w-]+)\s*=\s*["']([^"']*)["']/g,(_,k,v)=>{a[k.toLowerCase()]=v;return _;}); const u=absolute(a.src||a.file,base); if(u)out.push({id:"hubcloud-subtitle-"+out.length,language:a.srclang||a.label||"Unknown",url:u,mimeType:a.type||"text/vtt",headers:h}); } return out; }
  function unpack(text) { return String(text||""); }
  function href(html, id, base) { const r=new RegExp("id=[\\\"']"+id+"[\\\"'][^>]*href=[\\\"']([^\\\"']+)","i").exec(html); return r?absolute(r[1],base):""; }
  function buttons(html, base) { const out=[], re=/<a\b([^>]+href=["'][^"']+["'][^>]*)>([\s\S]*?)<\/a>/gi; let m; while((m=re.exec(html))) { const h=/href=["']([^"']+)["']/i.exec(m[1]); if(h)out.push({url:absolute(h[1],base),text:m[2].replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()}); } return out; }
  async function fetchText(url, referer) { const r=await fetch(url,{headers:headers(referer)}); return {url:r.url||url,text:r.ok?await r.text():"",status:r.status}; }
  async function getStreams(input) {
    if(!input||!/^https?:/i.test(input))return [];
    let page=await fetchText(input,input); if(!page.text)return [];
    const download=href(page.text,"download",page.url||input); const target=download||page.url||input;
    let card=download?await fetchText(download,page.url||input):page; if(!card.text)return [];
    const body=unpack(card.text), header=(/<div[^>]*class=["'][^"']*card-header[^"']*[^>]*>([\s\S]*?)<\/div>/i.exec(body)||[])[1]||"";
    const q=quality(header||body), h=headers(card.url||target), subs=tracks(body,card.url||target,h), result=[];
    const add=(url,name)=>{const u=absolute(url,card.url||target);if(u&&!result.some(x=>x.url===u))result.push({id:"hubcloud:"+result.length+":"+u,title:name+" "+q,name:name,url:u,quality:q,language:"Unknown",headers:h,subtitles:subs});};
    for(const b of buttons(body,card.url||target)) { const t=b.text.toLowerCase(); if(t.includes("buzzserver")){const x=await fetchText(b.url,b.url);const red=x.headers&&x.headers["hx-redirect"];if(red)add(red,"BuzzServer");} else if(t.includes("pixeldra")||t.includes("pixel")){const u=t.includes("download")?b.url:absolute("/api/file/"+b.url.split("/").pop()+"?download",b.url);add(u,"Pixeldrain");} else if(t.includes("fsl server"))add(b.url,"FSL Server"); else if(t.includes("download file"))add(b.url,"Download File"); else if(t.includes("s3 server"))add(b.url,"S3 Server"); else if(t.includes("fslv2"))add(b.url,"FSLv2"); else if(t.includes("mega server"))add(b.url,"Mega Server"); else if(/\.(?:m3u8|mp4)(?:\?|$)/i.test(b.url))add(b.url,"HubCloud");}
    return result;
  }
  function unsupported(){return [];} const api={search:unsupported,movie:unsupported,tv:unsupported,episode:unsupported,getStreams:getStreams};
  if(typeof module!=="undefined")module.exports=api;else root.HubCloudScraper=api;
})(this);
