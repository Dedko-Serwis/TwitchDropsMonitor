"use strict";
const url="https://www.twitch.tv/drops/inventory";
let busy=false;
async function ensure(){
 if(busy)return;busy=true;
 try{
 const {monitorEnabled=true}=await browser.storage.local.get("monitorEnabled");
 if(!monitorEnabled)return;
 const tabs=await browser.tabs.query({url:url+"*"});
 if(tabs.length)return;
 const t=await browser.tabs.create({url,active:false});
 await browser.storage.local.set({managedTabId:t.id});
 try{await browser.tabs.hide(t.id);}catch(e){console.warn(e);}
 }finally{busy=false;}
}
function run(){ensure().catch(console.error);}
browser.alarms.onAlarm.addListener(a=>{if(a.name==="inventory")run();});
browser.alarms.create("inventory",{periodInMinutes:1});
browser.runtime.onStartup.addListener(run);
browser.runtime.onInstalled.addListener(run);
browser.runtime.onMessage.addListener(async m=>{
 if(m.type==="monitor"){await browser.storage.local.set({monitorEnabled:m.enabled});if(m.enabled)await ensure();else{const {managedTabId}=await browser.storage.local.get("managedTabId");if(managedTabId!=null){try{const t=await browser.tabs.get(managedTabId);if(t.hidden&&t.url?.startsWith(url))await browser.tabs.remove(t.id);}catch(e){}await browser.storage.local.remove("managedTabId");}}}
});
run();

async function updateBadge(){
 const {snapshot,readError,monitorEnabled=true}=await browser.storage.local.get(["snapshot","readError","monitorEnabled"]);
 const rewards=snapshot?.rewards||[];
 const active=rewards.filter(r=>r.status==="in_progress"&&Number.isFinite(r.remainingMinutes));
 const ready=rewards.some(r=>r.status==="claimable");
 const age=snapshot?Date.now()-Date.parse(snapshot.time):Infinity;
 const stale=!Number.isFinite(age)||age>=180000;
 const delayed=!stale&&age>=90000;
 const minutes=active.length?Math.min(...active.map(r=>Math.ceil(r.remainingMinutes))):null;
 const stalled=active.some(r=>r.stalled);
 const label=!monitorEnabled?"":stale?"?":ready?"0":minutes===null?"":String(minutes);
 const color=!monitorEnabled||stale?"#777777":delayed?"#c58b16":stalled?"#dc3545":ready?"#9146ff":active.length?"#218838":"#777777";
 const imageData={};
 for(const size of [16,32,48,64]){
 const canvas=document.createElement("canvas");canvas.width=canvas.height=size;
 const ctx=canvas.getContext("2d");ctx.fillStyle=color;ctx.fillRect(0,0,size,size);
 ctx.save();ctx.scale(size/32,size/32);
 ctx.fillStyle="#18181b";ctx.fillRect(0,0,32,11);
 ctx.fillStyle="#a970ff";ctx.beginPath();ctx.moveTo(6,2);ctx.lineTo(12,5);ctx.lineTo(16,1);ctx.lineTo(20,5);ctx.lineTo(26,2);ctx.lineTo(23,9);ctx.lineTo(9,9);ctx.closePath();ctx.fill();ctx.restore();
 ctx.fillStyle="#ffffff";ctx.textAlign="center";ctx.textBaseline="middle";
 ctx.font="bold "+Math.floor(size*(label.length>2?0.48:0.65))+"px Arial";
 ctx.fillText(label||"–",size/2,size*0.68,size-1);
 imageData[size]=ctx.getImageData(0,0,size,size);
 }
 await browser.action.setBadgeText({text:""});
 await browser.action.setIcon({imageData});
 await browser.action.setTitle({title:"Twitch Drops Monitor — "+(!monitorEnabled?"Monitoring wyłączony":stale?"Dane nieaktualne":delayed?"Oczekiwanie na odczyt":ready?"Nagroda do odebrania":minutes===null?"Brak aktywnych nagród":(stalled?"Podejrzenie zatrzymania; ":"")+"Pozostało około "+minutes+" min")});
}
function badge(){updateBadge().catch(console.error);}
browser.storage.onChanged.addListener((changes,area)=>{if(area==="local"&&(changes.snapshot||changes.readError||changes.monitorEnabled))badge();});
browser.alarms.onAlarm.addListener(a=>{if(a.name==="inventory")badge();});
badge();
