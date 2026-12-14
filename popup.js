"use strict";
async function render(){
 const {snapshot,readError}=await browser.storage.local.get(["snapshot","readError"]);
 const status=document.querySelector("#status");
 const age=snapshot?Date.now()-Date.parse(snapshot.time):Infinity;
 status.textContent=snapshot?"Odczyt: "+new Date(snapshot.time).toLocaleTimeString("pl-PL"):"Otworz ekwipunek Twitch.";
 const stale=!Number.isFinite(age)||age>=180000;
 const delayed=!stale&&age>=90000;
 if(stale)status.textContent+=" | Dane nieaktualne";else if(delayed)status.textContent+=" | Oczekiwanie na odczyt";
 const main=document.querySelector("#rewards");main.replaceChildren();
 const groups=new Map();
 for(const r of snapshot?.rewards||[]){if(["expired","complete"].includes(r.status))continue;if(!groups.has(r.campaign))groups.set(r.campaign,[]);groups.get(r.campaign).push(r);}
 for(const [name,rewards] of groups){
 const heading=document.createElement("h3");heading.textContent=name;main.append(heading);
 for(const r of rewards){
 const a=document.createElement("article"),h=document.createElement("strong"),p=document.createElement("progress"),s=document.createElement("small");
 h.textContent=r.name+" — "+r.progress+"%";p.max=100;p.value=r.progress;

 const label=stale?"Dane nieaktualne":delayed?"Oczekiwanie na odczyt":r.status==="claimable"?"Odbierz teraz":r.stalled?"Podejrzenie zatrzymania":r.status==="ambiguous"?"Nieznany stan":"W trakcie";
 s.textContent=label+(r.remainingMinutes!=null&&r.status!=="claimable"?" | Pozostalo: "+Math.ceil(r.remainingMinutes)+" min":"");
 if(r.lastProgressAt)s.textContent+=" | Przyrost: "+new Date(r.lastProgressAt).toLocaleTimeString("pl-PL");
 a.className=r.status==="claimable"?"claim":r.stalled&&!stale?"stall":"";
 a.append(h,p,s);main.append(a);
 }}
 if(!groups.size)main.textContent="Brak aktywnych nagrod w ostatnim odczycie.";
}
document.querySelector("#open").onclick=async()=>{const tabs=await browser.tabs.query({url:"https://www.twitch.tv/drops/inventory*"});if(tabs.length){await browser.tabs.show(tabs[0].id);await browser.tabs.update(tabs[0].id,{active:true});await browser.windows.update(tabs[0].windowId,{focused:true});}else await browser.tabs.create({url:"https://www.twitch.tv/drops/inventory"});};
document.querySelector("#export").onclick=async()=>{const data=await browser.storage.local.get();const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="twitch-drops-log.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
browser.storage.onChanged.addListener(()=>render().catch(console.error));render().catch(console.error);setInterval(()=>render().catch(console.error),15000);


const toggle=document.querySelector("#monitor");browser.storage.local.get("monitorEnabled").then(s=>toggle.checked=s.monitorEnabled!==false);toggle.onchange=()=>browser.runtime.sendMessage({type:"monitor",enabled:toggle.checked}).catch(console.error);
