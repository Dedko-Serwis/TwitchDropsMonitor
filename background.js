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
