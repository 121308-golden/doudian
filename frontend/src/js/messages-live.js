/* 自动获取新私信，更新时保留正在输入的文字、焦点和阅读位置。 */
(()=>{'use strict';if(!window.DOUDIAN_LIVE)return;
const D=DD;let busy=false;
async function poll(){
 if(busy||document.visibilityState!=='visible'||!D.live.ready||!D.logged()||D.route()!=='/messages')return;
 const uid=D.uid(),state=D.state;busy=true;
 try{
  const data=await D.live.api('/messages');
  if(D.uid()!==uid||D.state!==state||D.route()!=='/messages')return;
  if(JSON.stringify([data.messages,data.conversations])===JSON.stringify([state.messages,state.conversations]))return;
  const input=document.querySelector('#chat-text'),draft=input?.value||'',focused=document.activeElement===input,selection=[input?.selectionStart,input?.selectionEnd];
  const chat=document.querySelector('.chat-messages'),scroll=chat?.scrollTop||0,bottom=!chat||chat.scrollHeight-chat.clientHeight-scroll<40;
  state.messages=data.messages;state.conversations=data.conversations;
  for(const [id,user]of Object.entries(data.users||{}))if(id!==uid)state.users[id]={...state.users[id],...user};
  D.render();const next=document.querySelector('#chat-text');if(next){next.value=draft;if(focused){next.focus({preventScroll:true});next.setSelectionRange(...selection);}}
  const list=document.querySelector('.chat-messages');if(list&&!bottom)list.scrollTop=scroll;
 }catch{}finally{busy=false;}
}
setInterval(poll,5000);window.addEventListener('hashchange',poll);document.addEventListener('visibilitychange',poll);
})();
