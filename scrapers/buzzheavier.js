/* DooFlix-style BuzzHeavier QuickJS scraper. */
(function(root){"use strict";
 const UA="Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
 function abs(v,b){try{return new URL(String(v),b).href}catch(_){return ""}}
 function headers(r,o){const h={"Accept":"*/*","User-Agent":UA};if(r)h.Referer=r;if(o)h.Origin=o;return h}
 function q(s){const m=String(s||"").match(/(\d{3,4})[pP]/);return m?m[1]+"p":"Unknown"}
 function links(s,b){const a=[],re=/<a\b([^>]+href=["'][^"']+["'][^>]*)>([\s\S]*?)<\/a>/gi;let m;while((m=re.exec(s))){const x=/href=["']([^"']+)["']/i.exec(m[1]);if(x)a.push({url:abs(x[1],b),text:m[2].replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim()})}return a}
 async function get(u,r){const x=await fetch(u,{headers:headers(r)});return{url:x.url||u,status:x.status,text:x.ok?await x.text():"",headers:x.headers||{}}}
 async function getStreams(input){if(!input||!/^https?:/i.test(input))return[];let page=await get(input,input);if(!page.text)return[];const red=page.text.match(/(?:window\.location(?:\.href)?|location\.href)\s*=\s*["']([^"']+)["']/i);if(red)page=await get(abs(red[1],page.url),input);if(!page.text)return[];const quality=q(page.text),result=[];const add=(u,n)=>{u=abs(u,page.url);if(!u||result.some(x=>x.url===u))return;result.push({id:"buzzheavier:"+result.length+":"+u,title:n+" "+quality,name:n,url:u,quality:quality,language:"Unknown",headers:headers(page.url),subtitles:[]})};
 for(const l of links(page.text,page.url)){const t=l.text.toLowerCase();if(!/buzz|download|direct|mp4|m3u8/i.test(t)&&!/\.(?:mp4|m3u8)(?:\?|$)/i.test(l.url))continue;let target=l.url;if(t.includes("buzz")||t.includes("download")){const x=await get(l.url.replace(/\/$/,"")+"/download",l.url);const h=x.headers||{};const redirect=h["hx-redirect"]||h["HX-Redirect"]||h["location"]||h["Location"];if(redirect)target=redirect;else if(x.text&&/^https?:/i.test(x.text.trim()))target=x.text.trim();else if(x.url&&x.url!==l.url)target=x.url}add(target,t.includes("buzz")?"BuzzHeavier":"BuzzHeavier")}
 return result}
 function empty(){return[]}const api={search:empty,movie:empty,tv:empty,episode:empty,getStreams:getStreams};if(typeof module!=="undefined")module.exports=api;else root.BuzzHeavierScraper=api;
})(this);
