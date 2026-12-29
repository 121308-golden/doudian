window.DOUDIAN_ASSET_BASE='../frontend/public/assets/';
/* 将旧管理演示的本地缓存合并到社区原型；两个 HTML 继续保留。 */
(()=>{'use strict';if(window.DOUDIAN_LIVE)return;
const mainKey='doudian-prototype-v1',legacyKey='doudian-admin-preview-v1';
const stamp=x=>Math.max(Number(x?.updated)||0,Number(x?.created)||0,Number(x?.time)||0,Number(x?.revision)||0);
function mergeArray(base,old){const map=new Map();const key=v=>v?.id||JSON.stringify(v);for(const v of old||[])map.set(key(v),v);for(const v of base||[]){const k=key(v),prior=map.get(k);if(!prior||stamp(v)>=stamp(prior))map.set(k,v);}return[...map.values()];}
function mergeState(base,old){
 if(!old||old.schema!==1)return base;
 if(!base||base.schema!==1)return old;
 const out=structuredClone(base);
 for(const k of ['patterns','posts','comments','grants','projects','drafts','orders','cases','notifications','messages','conversations','history','audit','settlements','tickets'])out[k]=mergeArray(base[k],old[k]);
 out.users={...(old.users||{}),...(base.users||{})};
 out.categories=[...new Set([...(base.categories||[]),...(old.categories||[])])];
 for(const k of ['favorites','likes','follows','blocked','hiddenContent','mutedAuthors']){out[k]={...(old[k]||{}),...(base[k]||{})};for(const id of Object.keys(old[k]||{}))if(Array.isArray(old[k][id]))out[k][id]=[...new Set([...(old[k][id]||[]),...((base[k]||{})[id]||[])])];}
 out.settings={...(old.settings||{}),...(base.settings||{})};
 out.adminPreview=old.adminPreview||base.adminPreview;
 out.current=base.current||old.current||'me';
 out.communityRevision=Math.max(Number(base.communityRevision)||0,Number(old.communityRevision)||0);
 return out;
}
try{
 let old=null;
 try{old=JSON.parse(localStorage.getItem(legacyKey)||'null');}catch{}
 if(old?.schema===1){let base=null;try{base=JSON.parse(localStorage.getItem(mainKey)||'null');}catch{}localStorage.setItem(mainKey,JSON.stringify(mergeState(base,old)));localStorage.removeItem(legacyKey);}
}catch{}
})();
