/* DooFlix-style GDFlix QuickJS scraper. */
(function(root){"use strict";
 const UA="Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
 function abs(v,b){try{return new URL(String(v),b).href}catch(_){return ""}}
 function hdr(r,o){const h={"Accept":"*/*","User-Agent":UA};if(r)h.Referer=r;if(o)h.Origin=o;return h}
 function q(v){const m=String(v||"").match(/(\d{3,4})[pP]/);return m?m[1]+"p":"Unknown"}
 function tracks(s,b,h){const out=[],re=/<track\b([^>]+)>/gi;let m;while((m=re.exec(s))){const a={};m[1].replace(/([\w-]+)\s*=\s*["']([^"']*)["']/g,(_,k,v)=>{a[k.toLowerCase()]=v;return _});const u=abs(a.src||a.file,b);if(u)out.push({id:"gdflix-subtitle-"+out.length,language:a.srclang||a.label||"Unknown",url:u,mimeType:a.type||"text/vtt",headers:h})}return out}
 function links(s,b){const out=[],re=/<a\b([^>]+href=["'][^"']+["'][^>]*)>([\s\S]*?)<\/a>/gi;let m;while((m=re.exec(s))){const x=/href=["']([^"']+)["']/i.exec(m[1]);if(x)out.push({url:abs(x[1],b),text:m[2].replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()})}return out}
 async function get(u,r){const x=await fetch(u,{headers:hdr(r)});return{url:x.url||u,status:x.status,text:x.ok?await x.text():"",headers:x.headers||{}}}
 async function getStreams(input){if(!input||!/^https?:/i.test(input))return[];let page=await get(input,input);if(!page.text)return[];const red=page.text.match(/(?:window\.location(?:\.href)?|location\.href)\s*=\s*["']([^"']+)["']/i);if(red)page=await get(abs(red[1],page.url),input);if(!page.text)return[];const h=hdr(page.url), subs=tracks(page.text,page.url,h), quality=q(page.text), result=[], add=(u,n)=>{u=abs(u,page.url);if(!u||result.some(x=>x.url===u))return;result.push({id:"gdflix:"+result.length+":"+u,title:n+" "+quality,name:n,url:u,quality:quality,language:"Unknown",headers:h,subtitles:subs})};
 for(const l of links(page.text,page.url)){const t=l.text.toLowerCase();if(t.includes("pixeldrain")||t.includes("pixel")){add(l.url.includes("download")?l.url:abs("/api/file/"+l.url.split("/").pop()+"?download",l.url),"PixelDrain")}else if(/buzz|hubcloud|drivehub|download|mp4|m3u8/i.test(t)||/\.(?:mp4|m3u8)(?:\?|$)/i.test(l.url))add(l.url,t.includes("buzz")?"BuzzHeavier":t.includes("hubcloud")?"HubCloud":t.includes("drivehub")?"DriveHub":"GDFlix")}
 return result}
 function empty(){return[]} const api={search:empty,movie:empty,tv:empty,episode:empty,getStreams:getStreams};if(typeof module!=="undefined")module.exports=api;else root.GDFlixScraper=api;
})(this);
