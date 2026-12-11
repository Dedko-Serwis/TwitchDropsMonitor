"use strict";
let busy=false;
async function sample(){
 if(busy)return;busy=true;
 try{
 const rewards=DropsParser.parse(document);
 if(!rewards.length)return;
 const now=new Date().toISOString();
 const {snapshot,logs=[]}=await browser.storage.local.get(["snapshot","logs"]);
 const previous=new Map((snapshot?.rewards||[]).map(r=>[r.id,r]));
 const changes=rewards.filter(r=>r.status!=="ambiguous"&&previous.has(r.id)&&previous.get(r.id).progress!==r.progress).map(r=>({id:r.id,from:previous.get(r.id).progress,to:r.progress}));
 await browser.storage.local.set({snapshot:{time:now,rewards},logs:[...logs,{time:now,changes}].slice(-1000)});
 }finally{busy=false;}
}
function run(){sample().catch(console.error);}
run();setInterval(run,30000);
