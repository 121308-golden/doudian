/* 当前版本统一能力边界；真实网站和独立原型均不再执行模拟付费或验证码。 */
(()=>{
'use strict'; const D=DD;
const paidActions=new Set(['publish-paid','creator-publish','creator-apply','change-price','order-detail','resume-pay','query-pay','cancel-order','order-download','refund','settlement','settle-approve','ops-deliver','ops-refund','late-payment','my-orders','result-orders','svc-deliver','svc-order-help']);
const paidDialogs=new Set(['checkout','payment-result','order-detail','refund','price','creator-apply']);
const paidForms=new Set(['checkout-form','price-form','refund-form','creator-form']);
const contactActions=new Set(['sec-contact','sec-unlink','sec-resend','sec-confirm-unlink','svc-forgot','svc-recover']);
const blockedRoute=r=>/^\/(me\/(orders|sales)|checkout|payment|orders|refund|settlement)(\/|$)/.test(r);
const notice=()=>D.toast('该功能正在开发');
const stop=ev=>{ev.preventDefault();ev.stopImmediatePropagation();notice();};
window.addEventListener('click',ev=>{
 const a=ev.target.closest('[data-action]'),link=ev.target.closest('a[href^="#/"]');
 if((a&&(paidActions.has(a.dataset.action)||contactActions.has(a.dataset.action)||(a.dataset.action==='message-card'&&a.dataset.kind==='order')||(a.dataset.action==='me-tab'&&['orders','sales'].includes(a.dataset.id))||(a.dataset.action==='ops-tab'&&['orders','settlements'].includes(a.dataset.id))))||(link&&blockedRoute(link.hash.slice(1)))||ev.target.closest('input[name="pricing"][value="paid"]'))stop(ev);
},true);
window.addEventListener('submit',ev=>{if(paidForms.has(ev.target.id)||/^sec-(verify|contact|confirm|forgot)-form$/.test(ev.target.id))stop(ev);},true);
const open=D.open;D.open=(type,p={})=>paidDialogs.has(type)||['security-forgot','security-flow'].includes(type)&&p.intent!=='password'?notice():open(type,p);
const begin=D.beginPublish;D.beginPublish=(draft,paid,p)=>paid||p?.price?notice():begin(draft,false,p);
const routeRender=D.render;D.render=()=>{if(blockedRoute(D.route())){document.querySelector('#app').innerHTML=D.layout(D.title('该功能正在开发','付费、订单与结算功能将在后续版本开放。','<a class="btn primary" href="#/patterns">浏览免费图纸</a>'));return;}routeRender();};
for(const method of ['doPayment','grantOrder'])D[method]=notice;
const start=D.start,download=D.downloadOriginal;D.start=p=>p?.price?notice():start(p);D.downloadOriginal=p=>p?.price?notice():download(p);
const grant=D.grant;D.grant=(pid,source='free',...args)=>source!=='free'||D.pattern(pid)?.price?notice():grant(pid,source,...args);
window.addEventListener('change',ev=>{if((ev.target.id==='filter-price'&&ev.target.value==='paid')||(ev.target.name==='pricing'&&ev.target.value==='paid')){ev.target.value='all';stop(ev);}},true);
// 即使从控制台直接调用旧演示方法，也不能创建模拟财务数据。
if(D.services){D.services.challenge=notice;D.services.validCode=()=>{throw Error('该功能正在开发');};}
D.render();
})();
