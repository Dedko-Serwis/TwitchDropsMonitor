(function(root){
"use strict";
function minutes(text){
 const h=text.match(/(\d+)\s*(?:godzin\p{L}*|hours?|hrs?)/iu);
 const m=text.match(/(\d+)\s*(?:minut\p{L}*|mins?)/iu);
 return h||m ? Number(h?.[1]||0)*60+Number(m?.[1]||0):null;
}
function parse(doc){
 const out=[];
 for(const bar of doc.querySelectorAll('[role="progressbar"][aria-valuenow]')){
 const progress=Number(bar.getAttribute("aria-valuenow"));
 if(!Number.isFinite(progress)||progress<0||progress>100)continue;
 let reward=null,campaign=null;
 for(let n=bar.parentElement;n&&n!==doc.body;n=n.parentElement){
 const t=(n.innerText||"").trim();
 const imgs=[...n.querySelectorAll("img")];
 if(!reward&&n.querySelectorAll('[role="progressbar"]').length===1&&imgs.length===1&&t)reward=t;
 if(reward&&/^(?:Data zakończenia|Ends|End date)\s*:/im.test(t)&&imgs.length>=2){campaign=t;break;}
 }
 if(!reward||!campaign)continue;
 const lines=reward.split(/\n+/).map(x=>x.trim()).filter(Boolean);
 const expired=/Ta nagroda nie jest już dostępna|no longer available/i.test(reward);
 if(expired)continue;
 const claimable=/^(?:Odbierz teraz|Claim now)$/im.test(reward);
 const duration=lines.find(x=>/\d+\s*%/.test(x))||"";
 const requiredMinutes=minutes(duration);
 const name=lines.find(x=>x!==duration&&!/^(?:Odbierz teraz|Claim now)$/i.test(x)&&!/Ta nagroda nie jest już dostępna|no longer available/i.test(x));
 const cl=campaign.split(/\n+/).map(x=>x.trim()).filter(Boolean);
 const end=cl.find(x=>/^(?:Data zakończenia|Ends|End date)\s*:/i.test(x));
 if(!name||!end)continue;
 out.push({id:JSON.stringify([cl[0],end,name,requiredMinutes]),campaign:cl[0],end,name,progress,requiredMinutes,remainingMinutes:requiredMinutes===null?null:requiredMinutes*(100-progress)/100,status:claimable?"claimable":progress===100?"complete":"in_progress",message:cl.find(x=>/Pracujesz na nagrody|Aby kontynuować|earning|participating/i.test(x))||null});
 }
 const counts=new Map();for(const r of out)counts.set(r.id,(counts.get(r.id)||0)+1);
 for(const r of out)if(counts.get(r.id)>1)r.status="ambiguous";
 return out;
}
const api={minutes,parse};if(typeof module!=="undefined")module.exports=api;else root.DropsParser=api;
})(globalThis);
