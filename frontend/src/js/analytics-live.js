/* 正式事件适配器：不上报路由、用户输入或业务正文；业务成功由服务端计数。 */
(()=>{'use strict';if(!window.DOUDIAN_LIVE)return;
const D=DD,allowed=new Set(['page_discover','page_patterns','pattern_open','post_open','search_submit','studio_open','convert_attempt','studio_convert_success','publish_attempt','post_attempt','tutorial_skip','tutorial_complete','tutorial_reopen']);
let queue=[],sending=null,prior='',identity='',timer;
function record(event){
 if(!allowed.has(event)||!D.live?.ready||D.studioGuide?.isPracticing())return;
 if(D.user()?.superAdmin||D.user()?.adminAccess?.enter)return;
 if(identity!==D.uid()){queue=[];identity=D.uid();}
 queue.push({id:crypto.randomUUID(),event});queue=queue.slice(-100);
 clearTimeout(timer);timer=setTimeout(flush,800);
}
async function flush(){
 if(sending)return sending;
 if(!queue.length||!D.live?.ready)return;
 if(identity!==D.uid()){queue=[];return;}
 const batch=queue.slice(0,20);
 sending=(async()=>{try{
   const r=await fetch('/api/analytics/events',{method:'POST',credentials:'same-origin',headers:{'X-Doudian-Client':'web','Content-Type':'application/json'},body:JSON.stringify({events:batch}),keepalive:true,signal:AbortSignal.timeout(5000)});
   if(r.ok)queue=queue.filter(x=>!batch.includes(x));
 }catch{}finally{sending=null;if(queue.length&&document.visibilityState==='visible'){clearTimeout(timer);timer=setTimeout(flush,5000);}}})();
 return sending;
}
D.analytics={record,flush};
const render=D.render;D.render=()=>{render();if(!D.live.ready)return;const route=D.route().split('?')[0],key=D.uid()+':'+route;if(key===prior)return;
 if(route.startsWith('/pattern/')&&!D.pattern(route.split('/')[2]))return;
 if(route.startsWith('/post/')&&!D.state.posts.some(p=>p.id===route.split('/')[2]))return;
 prior=key;
 if(route==='/discover')record('page_discover');else if(route==='/patterns')record('page_patterns');else if(route.startsWith('/pattern/'))record('pattern_open');else if(route.startsWith('/post/'))record('post_open');else if(route.split('/')[1]==='studio')record('studio_open');
};
document.addEventListener('click',ev=>{if(ev.target.closest('[data-action="ws-convert"]'))record('convert_attempt');},true);
window.addEventListener('submit',ev=>{if(ev.target.id==='search-form'&&String(new FormData(ev.target).get('q')||'').trim())record('search_submit');},true);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();});
window.addEventListener('pagehide',flush);
})();
