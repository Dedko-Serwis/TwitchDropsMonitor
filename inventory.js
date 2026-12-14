"use strict";
let busy=false;
let lastRefresh=Date.now();
async function recordError(message){const time=new Date().toISOString();const {readErrors=[]}=await browser.storage.local.get("readErrors");const readError={time,message};await browser.storage.local.set({readError,readErrors:[...readErrors,readError].slice(-200)});}
async function sample(){
 if(busy)return;busy=true;
 try{
 const rewards=DropsParser.parse(document);
 const now=new Date().toISOString();
 const {snapshot,logs=[]}=await browser.storage.local.get(["snapshot","logs"]);
 const old=(snapshot?.rewards||[]).filter(r=>r.status!=="expired");
 const used=new Set(rewards.map(r=>r.id));
 for(const r of rewards){
 if(r.status!=="claimable"||r.requiredMinutes!==null)continue;
 const candidates=old.filter(p=>p.campaign===r.campaign&&p.end===r.end&&p.name===r.name&&!used.has(p.id));
 if(candidates.length===1){const p=candidates[0];r.id=p.id;r.requiredMinutes=p.requiredMinutes;r.remainingMinutes=0;used.add(p.id);}
 }
 const previous=new Map(old.map(r=>[r.id,r]));
 const changes=[];
 for(const r of rewards){
 const p=previous.get(r.id);
 r.lastProgressAt=p&&r.progress>p.progress?now:p?.lastProgressAt||null;
 r.firstSeenAt=p?.firstSeenAt||now;
 const limit=Math.max(5,2*(r.requiredMinutes||0)/100+2)*60000;
 r.stalled=r.status==="in_progress"&&Date.parse(now)-Date.parse(r.lastProgressAt||r.firstSeenAt)>=limit&&Date.now()-lastRefresh<90000;
 if((r.stalled&&!p?.stalled)||(r.status==="claimable"&&p?.status!=="claimable")){try{await browser.notifications.create({type:"basic",title:"Twitch Drops Monitor",message:r.name+": "+(r.stalled?"Brak przyrostu postepu":"Nagroda gotowa do odbioru")});}catch(e){console.error(e);}}
 if(p&&r.status!=="ambiguous"&&(p.progress!==r.progress||p.status!==r.status))changes.push({id:r.id,from:p.progress,to:r.progress,status:r.status});
 }
 if(!rewards.length&&Date.now()-lastRefresh<25000)return;
 if(!rewards.length){await recordError("Brak rozpoznanych aktywnych nagrod; dane niepotwierdzone");return;}
 await browser.storage.local.set({readError:null,snapshot:{time:now,pageLoadedAt:new Date(lastRefresh).toISOString(),rewards},logs:[...logs,{time:now,changes,rewards}].slice(-1000)});
 }finally{busy=false;}
}
async function run(){
 try{const {monitorEnabled=true}=await browser.storage.local.get("monitorEnabled");if(!monitorEnabled)return;await sample();}catch(e){console.error(e);await recordError(String(e)).catch(console.error);}
 if(Date.now()-lastRefresh>=60000&&!busy&&location.pathname==="/drops/inventory")location.reload();
}
run();setInterval(run,15000);
