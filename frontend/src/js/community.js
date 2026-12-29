/* 社区浏览、内容隐藏与素材来源。与旧版浏览器数据兼容。 */
(()=>{
'use strict';
const D=DD,e=D.e,I=D.icon,B=D.button;
const refs=[
 ['s1','比奇堡的可爱居民们｜拼豆合集','可爱动物','豆豆豆汁','1','比奇堡居民的拼豆成品合集，每个角色都有不一样的表情和配色。'],
 ['s2','花眠 Floral Slumber｜黑白花影','花草植物','豆豆嘿零','2','黑白花影与人物轮廓相互交织，记录这张花眠主题的拼豆作品。'],
 ['s3','小猫与花束｜把心意拼出来','可爱动物','小爱豆','3','小猫、红色花束与爱心，把暖暖的心意拼进小小的画面。'],
 ['s4','紫绿机甲｜装框拼豆作品','像素风景','豆豆','4','紫色与荧光绿的机甲拼豆装框展示，近看是颗颗拼豆，远看是一整幅画。'],
 ['s5','貌美颦儿｜人物拼豆记录','像素风景','素箋','5','用黑白与淡紫色记录人物的眉眼神态，边框也成为作品的一部分。'],
 ['s6','超级无敌大猫猫｜火焰配色','可爱动物','肉肉','6','黑猫与橙金色火焰形成鲜明对比，舒展的身形和卷起的尾巴很有张力。']
];
const photoPost=(ref,i)=>{const [id,title,category,credit,n,body]=ref;return{id,title,category,owner:['aya','lin','momo'][i%3],pid:'',body,art:'heart',bg:'#e8eddf',photos:[],localPhoto:(window.DOUDIAN_ASSET_BASE||'assets/')+'photos/craft-'+n+'.jpg',externalReference:true,photoSource:'',photoCredit:'小红书 · '+credit+'（用户提供）',status:'published',created:Date.now()-i*3600000,referenceRevision:4};};
D.ensureCommunity=()=>{
 const s=D.state;s.hiddenContent=s.hiddenContent||{};s.mutedAuthors=s.mutedAuthors||{};
 if(window.DOUDIAN_LIVE){s.communityRevision=4;return;}
 if(!s.communityRevision){for(let i=0;i<refs.length;i++){const ref=refs[i],existing=s.posts.find(p=>p.id===ref[0]);if(existing&&!existing.referenceRevision&&['拼完这只小橘猫，心情也被治愈了','不用等春天，今天就可以开花','不含热量的草莓小蛋糕'].includes(existing.title))Object.assign(existing,photoPost(ref,i));else if(!existing)s.posts.push(photoPost(ref,i));}const c=s.comments.find(c=>c.id==='c1');if(c)c.text='立体摆放的效果很有意思，已经收藏作手作参考。';s.communityRevision=2;D.persist();}
 if(s.communityRevision<3){for(let i=0;i<refs.length;i++){const p=s.posts.find(p=>p.id===refs[i][0]);if(p?.referenceRevision===2&&p.body.includes('Perler 官方项目')){p.body=photoPost(refs[i],i).body;p.referenceRevision=3;}}s.communityRevision=3;D.persist();}
 if(s.communityRevision<4){for(let i=0;i<refs.length;i++){const p=s.posts.find(p=>p.id===refs[i][0]);if(!p?.externalReference||!p.referenceRevision||p.referenceRevision>=4)continue;const next=photoPost(refs[i],i);for(const key of ['title','category','body','localPhoto','photoSource','photoCredit','referenceRevision'])p[key]=next[key];}s.communityRevision=4;D.persist();}
};
const originalSeed=D.A.seed;D.A.seed=()=>{const s=originalSeed();s.posts=refs.map(photoPost);s.comments[0].text='配色和细节很有意思，已经收藏作手作参考。';s.communityRevision=4;s.hiddenContent={};s.mutedAuthors={};return s;};D.ensureCommunity();
D.hidden=()=>D.state.hiddenContent[D.uid()]||(D.state.hiddenContent[D.uid()]=[]);
D.muted=()=>D.state.mutedAuthors[D.uid()]||(D.state.mutedAuthors[D.uid()]=[]);
D.isHidden=(p,kind)=>D.hidden().some(h=>h.id===p.id&&h.kind===kind)||D.muted().includes(p.owner)||(D.state.blocked[D.uid()]||[]).includes(p.owner);
D.likeCount=id=>Object.values(D.state.likes).filter(ids=>ids.includes(id)).length;
D.followMark=uid=>uid!==D.uid()&&D.has('follows',uid)?'<span class="follow-mark">'+I('check')+'已关注</span>':'';
const oldCover=D.cover;D.cover=(p,flat=false)=>p.localPhoto?`<img src="${e(window.DOUDIAN_ASSET_BASE&&p.localPhoto.startsWith('assets/')?window.DOUDIAN_ASSET_BASE+p.localPhoto.slice(7):p.localPhoto)}" alt="${e(p.title)} · 拼豆实物照片" loading="lazy" decoding="async">`:oldCover(p,flat);
const oldCards=D.cards;
D.cards=(list,post=false)=>{
 if(!post){const privateArea=D.route().startsWith('/me/');const a=privateArea?list:list.filter(p=>!D.isHidden(p,'pattern'));let html=oldCards(a,false);return html.replaceAll(/(<div class="card-bottom"><a class="avatar-row" href="#\/creator\/([^"/]+)">[\s\S]*?<\/a>)/g,(m,a,id)=>a+D.followMark(id)).replaceAll(/(<article class="pattern-card">[\s\S]*?<div class="card-info">[\s\S]*?<\/article>)/g,(card)=>{const id=card.match(/href="#\/pattern\/([^"/]+)"/)?.[1];const p=D.pattern(id);return p&&!D.owner(p)?card.replace('</article>',`<button class="content-more" data-action="v2-more" data-id="${p.id}" data-kind="pattern" aria-label="${e(p.title)}的更多操作">${I('more')}</button></article>`):card;});}
 const a=D.route().startsWith('/me/')?list:list.filter(p=>!D.isHidden(p,'post'));
 if(!a.length)return D.empty('这里还没有新的分享','可以看看最新内容，或管理已隐藏的作品。','v2-reset-feed');
 return `<div class="card-grid community-grid">${a.map(p=>`<article class="pattern-card share-card"><div class="card-image-wrap"><a class="card-image" href="#/post/${p.id}" aria-label="查看${e(p.title)}">${D.cover(p)}<span class="pill">${p.localPhoto||p.photos?.length?'成品实拍':'图纸分享'}</span>${p.photos?.length>1?`<span class="photo-count">${p.photos.length}张</span>`:''}</a><button class="card-save ${D.has('favorites',p.id)?'active':''}" data-action="favorite" data-id="${p.id}" aria-label="${D.has('favorites',p.id)?'取消收藏':'收藏'}${e(p.title)}">${I('bookmark')}</button></div><div class="card-info"><a href="#/post/${p.id}"><h3>${e(p.title)}</h3></a><div class="card-meta">${e(p.category)}${p.pid?' · 已关联图纸':''}</div><div class="share-author-row"><a class="avatar-row" href="#/creator/${p.owner}">${D.avatar(p.owner,'tiny')}<span>${e(D.state.users[p.owner]?.name)}</span></a>${D.followMark(p.owner)}<span class="spacer"></span><button class="like-small ${D.has('likes',p.id)?'active':''}" data-action="v2-like" data-id="${p.id}" aria-pressed="${D.has('likes',p.id)}" aria-label="${D.has('likes',p.id)?'取消点赞':'点赞'}">${I('heart')}<span>${D.likeCount(p.id)}</span></button></div></div><button class="content-more" data-action="v2-more" data-id="${p.id}" data-kind="post" aria-label="${e(p.title)}的更多操作">${I('more')}</button></article>`).join('')}</div>`;
};
const filter=D.filtered;D.filtered=list=>{let a=filter(list).filter(p=>!D.isHidden(p,p.grid?'pattern':'post'));if(D.view.sort==='featured'&&list.some(p=>p.grid)){const selected=['p1','p2','p7','p3'];a=a.filter(p=>p.featured||selected.includes(p.id));a.sort((x,y)=>(selected.includes(x.id)?selected.indexOf(x.id):999)-(selected.includes(y.id)?selected.indexOf(y.id):999));}return a;};
D.views.discover=()=>{
 if(!['成品分享','最新','关注','图纸分享'].includes(D.view.feed))D.view.feed='成品分享';
 let list=D.state.posts.filter(p=>p.status==='published'&&!D.isHidden(p,'post'));
 if(D.view.query){const q=D.view.query.toLowerCase();list=list.filter(p=>`${p.title} ${p.body} ${D.state.users[p.owner]?.name}`.toLowerCase().includes(q));}
 if(D.view.category!=='全部')list=list.filter(p=>p.category===D.view.category);
 if(D.view.feed==='关注')list=list.filter(p=>D.has('follows',p.owner));
 if(D.view.feed==='图纸分享')list=list.filter(p=>!p.localPhoto&&!p.photos?.length);
 list.sort((a,b)=>b.created-a.created);
 return `<section class="community-intro"><div><div class="eyebrow">手作日常 · 从分享里发现喜欢</div><h1>${D.view.query?'搜索「'+e(D.view.query)+'」':'看看大家，今天拼了什么。'}</h1><p>成品实拍、制作记录和图纸分享。把灵感，留在生活里。</p></div><div class="flex wrap"><a href="#/patterns" class="btn secondary">去图纸集市 ${I('arrow')}</a>${B(I('plus')+' 晒晒我的成品','share-new','primary')}</div></section><div class="tabs community-tabs" role="group" aria-label="分享内容"><button data-action="feed" data-id="成品分享" class="${D.view.feed==='成品分享'?'active':''}">成品分享</button><button data-action="feed" data-id="最新" class="${D.view.feed==='最新'?'active':''}">最新</button><button data-action="feed" data-id="关注" class="${D.view.feed==='关注'?'active':''}">关注</button><button data-action="feed" data-id="图纸分享" class="${D.view.feed==='图纸分享'?'active':''}">图纸分享</button>${D.view.query?B('搜索图纸','v2-search-patterns','ghost')+B('找作者','search-authors','ghost')+B('清除搜索','clear-filters','ghost'):''}</div>${D.chips()}${D.cards(list,true)}`;
};
const patterns=D.views.patterns;D.views.patterns=()=>{
 let html=patterns();return html.replace(D.chips(),`<div class="tabs"><button data-action="v2-market-tab" data-id="latest" class="${D.view.sort==='latest'?'active':''}">最新发布</button><button data-action="v2-market-tab" data-id="featured" class="${D.view.sort==='featured'?'active':''}">编辑精选</button></div>`+D.chips()).replace('<option value="">全部色数</option>','<option value="">全部色数</option>').replace('${[8,16]}','');
};
const detail=D.views.post;D.views.post=id=>{
 const p=D.state.posts.find(p=>p.id===id);if(!p)return detail(id);if(!D.owner(p)&&D.isHidden(p,'post'))return D.title('这篇分享已被你隐藏','可在设置中恢复，不影响原作者的公开内容。','<a class="btn secondary" href="#/hidden">管理屏蔽与隐藏</a>');
 let html=detail(id);html=html.replace(/(<a class="avatar-row" href="#\/creator\/[^"/]+">[\s\S]*?<\/a>)/,m=>m+D.followMark(p.owner));
 html=html.replace(/<button class="btn secondary" data-action="like"[\s\S]*?<\/button>/,`<button class="btn secondary like-detail ${D.has('likes',id)?'active':''}" data-action="v2-like" data-id="${id}" aria-pressed="${D.has('likes',id)}">${I('heart')} ${D.has('likes',id)?'已点赞':'点赞'} · ${D.likeCount(id)}</button>`);
 if(!D.owner(p))html+=`<div class="flex wrap space-top">${B(I('more')+' 隐藏与屏蔽','v2-more','secondary',`data-id="${id}" data-kind="post"`)}</div>`;
 if(p.externalReference&&p.photoCredit)html+=`<p class="notice space-top">演示图片来源：${e(p.photoCredit)}。展示账号为演示身份。</p>`;
 return html;
};
const pattern=D.views.pattern;D.views.pattern=id=>{const p=D.pattern(id);if(p&&!D.owner(p)&&D.isHidden(p,'pattern')&&!D.access(p))return D.title('这张图纸已被你隐藏','可在设置中恢复。已购权益与订单不会因隐藏而删除。','<a class="btn secondary" href="#/hidden">管理屏蔽与隐藏</a>');let h=pattern(id);if(p&&D.isHidden(p,'pattern')&&D.access(p))h='<div class="notice">'+I('info')+'你已隐藏该内容；因为已经取得权益，仍可从图纸库使用。<a class="text-link" href="#/hidden">管理隐藏</a></div>'+h;if(p&&!D.owner(p))h+=`<div class="flex wrap space-top">${B(I('more')+' 隐藏与屏蔽','v2-more','secondary',`data-id="${id}" data-kind="pattern"`)}</div>`;return h;};
const creator=D.views.creator;D.views.creator=id=>creator(id)+(id!==D.uid()?`<div class="flex wrap space-top">${B('不看该作者 / 屏蔽账号','v2-author-menu','secondary',`data-id="${e(id)}"`)}</div>`:'');
D.hideContent=(id,kind)=>{if(!D.hidden().some(h=>h.id===id&&h.kind===kind))D.hidden().push({id,kind,time:Date.now()});D.persist();D.close();D.render();D.toast('已隐藏，可在“设置 → 屏蔽与隐藏”中恢复。');const t=document.querySelector('#toast');const b=document.createElement('button');b.textContent='撤销';b.className='toast-undo';b.dataset.action='v2-unhide';b.dataset.id=id;b.dataset.kind=kind;t.append(b);};
D.hiddenPage=()=>{
 const items=D.hidden(),muted=D.muted(),blocked=D.state.blocked[D.uid()]||[];
 return D.title('屏蔽与隐藏','仅影响你的浏览与互动，不会删除订单、退款或取消已获图纸。')+`<div class="tabs"><a href="#/me/settings" class="btn ghost">${I('back')} 返回设置</a></div><section class="content-panel"><h2>隐藏的图纸与分享 · ${items.length}</h2><div class="data-list space-top">${items.map(h=>{const p=h.kind==='pattern'?D.pattern(h.id):D.state.posts.find(p=>p.id===h.id);return `<div class="setting-row"><div><strong>${e(p?.title||'原内容已移除')}</strong><p>${h.kind==='pattern'?'图纸':'分享'} · ${D.time(h.time)}</p></div>${B('恢复显示','v2-unhide','secondary',`data-id="${h.id}" data-kind="${h.kind}"`)}</div>`;}).join('')||'<p class="muted">还没有隐藏的内容。</p>'}</div></section><section class="content-panel space-top"><h2>不看的作者 · ${muted.length}</h2>${muted.map(uid=>`<div class="setting-row"><a class="avatar-row" href="#/creator/${uid}">${D.avatar(uid)}${e(D.state.users[uid]?.name)}</a>${B('恢复作者内容','v2-unmute','secondary',`data-id="${uid}"`)}</div>`).join('')||'<p class="muted space-top">作者静音不影响订单沟通。</p>'}</section><section class="content-panel space-top"><h2>屏蔽的账号 · ${blocked.length}</h2>${blocked.map(uid=>`<div class="setting-row"><a class="avatar-row" href="#/creator/${uid}">${D.avatar(uid)}${e(D.state.users[uid]?.name)}</a>${B('解除屏蔽','v2-unblock','secondary',`data-id="${uid}"`)}</div>`).join('')||'<p class="muted space-top">屏蔽后不显示对方内容，并停止新的私信与直接互动。</p>'}</section>`;
};
const draw=D.drawDialog;D.drawDialog=()=>{
 const s=D.dialogState;if(!s||!['content-options','author-options'].includes(s.type))return draw();
 const p=s.kind==='pattern'?D.pattern(s.id):D.state.posts.find(p=>p.id===s.id),uid=s.type==='author-options'?s.id:p?.owner;
 let title=s.type==='author-options'?'管理与作者的关系':'这份内容，你想怎么处理？';
 document.querySelector('#dialog').innerHTML=`<header class="dialog-head"><h2 id="dialog-title">${title}</h2><button class="icon-btn" data-action="close" aria-label="关闭">${I('close')}</button></header><div class="dialog-body"><div class="choice-list">${p?`<button data-action="v2-hide" data-id="${p.id}" data-kind="${s.kind}">${I('eye')}<span><strong>不再显示这${s.kind==='pattern'?'张图纸':'篇分享'}</strong><small>仅隐藏这一条，可以恢复</small></span></button>`:''}<button data-action="v2-mute-author" data-id="${e(uid)}">${I('user')}<span><strong>不看该作者的内容</strong><small>隐藏其图纸与分享，保留必要交易沟通</small></span></button><button data-action="v2-block-account" data-id="${e(uid)}">${I('shield')}<span><strong>屏蔽该账号</strong><small>隐藏内容，同时阻止新的私信与互动</small></span></button>${p?`<button data-action="v2-report-content" data-id="${p.id}" data-kind="${s.kind}">${I('flag')}<span><strong>举报内容</strong><small>独立进入平台核查，不自动认定违规</small></span></button>`:''}</div><p class="footnote">已购图纸、制作项目、订单及售后记录会保留。仍可通过平台客服处理未完成交易。</p></div>`;
};
const route=D.extraRoute;D.extraRoute=parts=>{
 if(parts[0]==='hidden')return D.logged()?D.hiddenPage():D.title('登录后管理隐藏内容','每个账号的屏蔽与隐藏独立保存。',B('登录','account','primary'));

 return route?.(parts);
};
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-action]');if(!el?.dataset.action.startsWith('v2-'))return;const a=el.dataset.action,id=el.dataset.id,kind=el.dataset.kind;
 const actions=['v2-like','v2-more','v2-hide','v2-unhide','v2-reset-feed','v2-market-tab','v2-author-menu','v2-mute-author','v2-block-account','v2-unmute','v2-unblock','v2-report-content','v2-search-patterns'];if(!actions.includes(a))return;ev.preventDefault();ev.stopImmediatePropagation();
 if(a==='v2-like')return D.guard(()=>{const p=D.state.posts.find(p=>p.id===id);if(p&&((D.state.blocked[D.uid()]||[]).includes(p.owner)||(D.state.blocked[p.owner]||[]).includes(D.uid())))return D.toast('存在屏蔽关系，无法发起新的直接互动。','error');const yes=D.toggle('likes',id);if(yes&&p?.owner!==D.uid())D.interaction(D.user().name+'赞了你的分享。','/post/'+id,p.owner);D.render();});
 if(a==='v2-more')return D.guard(()=>D.open('content-options',{id,kind}));
 if(a==='v2-author-menu')return D.guard(()=>D.open('author-options',{id}));
 if(a==='v2-hide')return D.hideContent(id,kind);
 if(a==='v2-unhide'){D.state.hiddenContent[D.uid()]=D.hidden().filter(h=>!(h.id===id&&h.kind===kind));D.persist();D.render();D.toast('内容已恢复显示。');}
 if(a==='v2-reset-feed'){D.view.feed='成品分享';D.view.category='全部';D.view.query='';D.nav('/discover');D.render();}
 if(a==='v2-market-tab'){D.view.sort=id;D.render();}
 if(a==='v2-search-patterns')D.nav('/patterns');
 if(a==='v2-report-content')D.open('report',{id,kind});
 if(a==='v2-mute-author'||a==='v2-block-account'){
  const following=D.has('follows',id);D.open('confirm',{title:a==='v2-mute-author'?'不再展示该作者的内容？':'屏蔽该账号？',text:(following?'你已关注该作者，确认后会同时取消关注。':'')+(a==='v2-mute-author'?'图纸和分享将不再出现在公共列表中，私信沟通仍可继续。':'将隐藏内容并阻止新的私信与直接互动。')+'订单、已获权益与售后不受影响。',confirm:()=>{const arr=a==='v2-mute-author'?D.muted():(D.state.blocked[D.uid()]||(D.state.blocked[D.uid()]=[]));if(!arr.includes(id))arr.push(id);if(following)D.toggle('follows',id);D.persist();D.close();D.render();D.toast('已保存，可在屏蔽与隐藏中恢复。');}});
 }
 if(a==='v2-unmute'){D.state.mutedAuthors[D.uid()]=D.muted().filter(x=>x!==id);D.persist();D.render();}
 if(a==='v2-unblock'){D.state.blocked[D.uid()]=(D.state.blocked[D.uid()]||[]).filter(x=>x!==id);D.persist();D.render();D.toast('已解除屏蔽，原关注关系不会自动恢复。');}
},true);
// 新互动执行双向屏蔽检查；历史交易不因此消失。
document.addEventListener('submit',ev=>{if(!['comment-form','chat-form'].includes(ev.target.id))return;let peer;if(ev.target.id==='chat-form')peer=D.view.peer;else peer=D.state.posts.find(p=>p.id===ev.target.dataset.id)?.owner;if(peer&&((D.state.blocked[D.uid()]||[]).includes(peer)||(D.state.blocked[peer]||[]).includes(D.uid()))){ev.preventDefault();ev.stopImmediatePropagation();D.toast('存在屏蔽关系，无法发起新的直接互动。','error');}},true);
document.addEventListener('click',ev=>{const el=ev.target.closest('[data-action="follow"],[data-action="like"]');if(!el)return;const uid=el.dataset.action==='follow'?el.dataset.id:(D.state.posts.find(p=>p.id===el.dataset.id)||D.pattern(el.dataset.id))?.owner;if(uid&&((D.state.blocked[D.uid()]||[]).includes(uid)||(D.state.blocked[uid]||[]).includes(D.uid()))){ev.preventDefault();ev.stopImmediatePropagation();D.toast('存在屏蔽关系，无法关注或点赞。','error');}},true);
const render=D.render;D.render=()=>{D.ensureCommunity();render();const saved=document.querySelectorAll('[data-action="like"]');for(const b of saved){const id=b.dataset.id;b.classList.toggle('active',D.has('likes',id));b.setAttribute('aria-pressed',String(D.has('likes',id)));}const field=document.querySelector('#filter-colors');if(field)field.innerHTML='<option value="">全部色数</option>'+[8,16,32,64,128,221].map(n=>`<option value="${n}" ${+D.view.maxColors===n?'selected':''}>不超过${n}色</option>`).join('');};
D.render();
})();
