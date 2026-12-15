/* DooFlix-style OK.ru QuickJS scraper. */
(function(root){"use strict";
 const UA="Mozilla/5.0 (X11; Linux x86_64; rv:137.0) Gecko/20100101 Firefox/137.0";
 const MAIN="https://odnoklassniki.ru";
 const H={"Accept":"*/*","Connection":"keep-alive","Sec-Fetch-Dest":"empty","Sec-Fetch-Mode":"cors","Sec-Fetch-Site":"cross-site","Origin":MAIN,"User-Agent":UA,"Referer":MAIN+"/"};
 function quality(name){const s=String(name||"").toUpperCase();if(s.includes("MOBILE"))return"144p";if(s.includes("LOWEST"))return"240p";if(s.includes("LOW"))return"360p";if(s.includes("SD"))return"480p";if(s.includes("HD"))return"720p";if(s.includes("FULL"))return"1080p";if(s.includes("QUAD"))return"1440p";if(s.includes("ULTRA"))return"4k";return"Unknown"}
 function decode(s){return String(s||"").replace(/\\&quot;/g,'"').replace(/\\\\/g,'\\').replace(/\\u([0-9a-f]{4})/gi,(_,x)=>String.fromCharCode(parseInt(x,16)))}
 async function getStreams(input){if(!input||!/^https?:/i.test(input))return[];const u=input.replace(/\/video\//,"/videoembed/");const r=await fetch(u,{headers:H});if(!r.ok)return[];const text=decode(await r.text());const m=text.match(/"videos":(\[[^\]]*\])/);if(!m)return[];let rows;try{rows=JSON.parse(m[1])}catch(_){return[]}return rows.filter(v=>v&&v.url).map((v,i)=>{const url=String(v.url).indexOf("//")==0?"https:"+v.url:v.url;const q=quality(v.name);return{id:"okru:"+i+":"+url,title:"Odnoklassniki "+q,name:"Odnoklassniki",url:url,quality:q,language:"Unknown",headers:H,subtitles:[]}})}
 function empty(){return[]}const api={search:empty,movie:empty,tv:empty,episode:empty,getStreams:getStreams};if(typeof module!=="undefined")module.exports=api;else root.OkruScraper=api;
})(this);
