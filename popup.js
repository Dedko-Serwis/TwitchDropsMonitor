"use strict";
async function render(){
 const {snapshot,readError}=await browser.storage.local.get(["snapshot","readError"]);
 const status=document.querySelector("#status");
 const age=snapshot?Date.now()-Date.parse(snapshot.time):Infinity;
 status.textContent=snapshot?"Odczyt: "+new Date(snapshot.time).toLocaleTimeString("pl-PL"):"Otworz ekwipunek Twitch.";
 if(readError||age>90000)status.textContent+=" | Dane nieaktualne";
 const main=document.querySelector("#rewards");main.replaceChildren();
 const groups=new Map();
 for(const r of snapshot?.rewards||[]){if(["expired","complete"].includes(r.status))continue;if(!groups.has(r.campaign))groups.set(r.campaign,[]);groups.get(r.campaign).push(r);}
 for(const [name,rewards] of groups){
 const heading=document.createElement("h3");heading.textContent=name;main.append(heading);
 for(const r of rewards){
 const a=document.createElement("article"),h=document.createElement("strong"),p=document.createElement("progress"),s=document.createElement("small");
 h.textContent=r.name+" — "+r.progress+"%";p.max=100;p.value=r.progress;
 const stale=readError||age>90000;
 const label=r.status==="claimable"?"Odbierz teraz":stale?"Dane nieaktualne":r.stalled?"Podejrzenie zatrzymania":r.status==="ambiguous"?"Nieznany stan":"W trakcie";
 s.textContent=label+(r.remainingMinutes!=null&&r.status!=="claimable"?" | Pozostalo: "+Math.ceil(r.remainingMinutes)+" min":"");
 if(r.lastProgressAt)s.textContent+=" | Przyrost: "+new Date(r.lastProgressAt).toLocaleTimeString("pl-PL");
 a.className=r.status==="claimable"?"claim":r.stalled&&!stale?"stall":"";
 a.append(h,p,s);main.append(a);
 }}
 if(!groups.size)main.textContent="Brak aktywnych nagrod w ostatnim odczycie.";
}
document.querySelector("#open").onclick=async()=>{const tabs=await browser.tabs.query({url:"https://www.twitch.tv/drops/inventory*"});if(tabs.length){await browser.tabs.update(tabs[0].id,{active:true});await browser.windows.update(tabs[0].windowId,{focused:true});}else await browser.tabs.create({url:"https://www.twitch.tv/drops/inventory"});};
document.querySelector("#export").onclick=async()=>{const data=await browser.storage.local.get();const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="twitch-drops-log.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
browser.storage.onChanged.addListener(()=>render().catch(console.error));render().catch(console.error);setInterval(()=>render().catch(console.error),15000);

document.querySelector("#fetchTest").onclick=async()=>{
 const button=document.querySelector("#fetchTest"), output=document.querySelector("#fetchResult");
 button.disabled=true;output.textContent="Pobieranie...";
 let result={time:new Date().toISOString()};
 try{
 const response=await fetch("https://www.twitch.tv/drops/inventory",{credentials:"include",cache:"no-store",signal:AbortSignal.timeout(20000)});
 const html=await response.text();
 const doc=new DOMParser().parseFromString(html,"text/html");
 result={...result,httpStatus:response.status,redirected:response.redirected,htmlLength:html.length,progressBars:doc.querySelectorAll('[role="progressbar"][aria-valuenow]').length,scriptCount:doc.querySelectorAll("script").length,hasInventoryText:/Data zakończenia|End date|Odbierz teraz|Claim now/i.test(doc.body?.textContent||"")};
 result.conclusion=result.progressBars?"HTML zawiera wskazniki postepu; potrzebna dalsza weryfikacja.":"Brak wskaznikow postepu w HTML.";
 }catch(e){result.error=e.name+": "+e.message;}
 try{await browser.storage.local.set({fetchDiagnostic:result});}finally{output.textContent=JSON.stringify(result,null,2);button.disabled=false;}
};
