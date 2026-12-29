/* 所有图案为本原型程序化绘制的演示素材，不引用第三方图纸。 */
window.BeanAssets = (() => {
  const paths = {
    compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    pen:'<path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15Z"/><path d="M12 20h8"/>',
    mail:'<rect x="3" y="4" width="18" height="14" rx="3"/><path d="m4 6 8 6 8-6M8 18l-3 3v-3"/>',
    user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    heart:'<path d="M20.5 4.7a5 5 0 0 0-7.1 0L12 6.1l-1.4-1.4a5 5 0 0 0-7.1 7.1L12 21l8.5-9.2a5 5 0 0 0 0-7.1Z"/>',
    bookmark:'<path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4Z"/>',
    bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>',
    download:'<path d="M12 3v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/>',
    wand:'<path d="m4 20 12-12 4 4L8 24M14 3v3M20 2v3M22 7h-3M4 5v4M2 7h4"/>',
    check:'<path d="m5 12 4 4L20 5"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/>',
    shield:'<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z"/><path d="m8 11 3 3 5-5"/>',
    more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    settings:'<path d="m9 3-1 3-3 1-2 4 2 3v4l4 2 3-1 3 1 4-2v-4l2-3-2-4-3-1-1-3Z"/><circle cx="12" cy="12" r="3"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    bag:'<path d="M5 7h14l2 14H3ZM8 7V5a4 4 0 0 1 8 0v2"/>',
    chart:'<path d="M4 3v18h17M9 16v-5M14 16V7M19 16v-9"/>',
    flag:'<path d="M5 22V3m0 0c4-4 9 4 14 0v12c-5 4-10-4-14 0"/>',
    leaf:'<path d="M20 3C7 1 1 8 5 16c8 5 16-1 15-13ZM4 21 16 9"/>',
    undo:'<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12"/>',
    redo:'<path d="m16 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12"/>',
    zoom:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/>',
    minus:'<path d="M5 12h14"/>',
    expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    save:'<path d="M4 3h14l3 3v15H3V3ZM7 3v6h10V3M7 21v-8h10v8"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
    send:'<path d="m22 2-7 20-4-9-9-4Zm0 0L11 13"/>',
    book:'<path d="M12 5C8 2 4 2 2 3v17c4-1 7 0 10 2 3-2 6-3 10-2V3c-3-1-7-1-10 2Zm0 0v17"/>',
    filter:'<path d="M4 6h16M7 12h10M10 18h4"/>',
    smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M8 8h.01M16 8h.01"/>',
    copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',
    eraser:'<path d="m4 13 9-10 8 8-10 10H8L3 16Z M9 8l8 8M11 21h10"/>',
    paint:'<path d="m9 3 12 12-7 7L2 10l7-7ZM5 13h14M3 3l5 5"/>',
    eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.5"/>',
    logout:'<path d="M9 3H3v18h6M9 12h12m-5-5 5 5-5 5"/>',
    rotate:'<path d="M20 7a9 9 0 1 0 1 8M20 2v5h-5"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  };
  const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.grid}</svg>`;
  const palette=['#344D3C','#758965','#B0C69B','#E2E9CB','#F5EDD8','#E2C49A','#C78E60','#9C6644','#603F35','#E59D88','#DB6D66','#B83F48','#F1B6B4','#EAD8DA','#9DAFBE','#527C9B','#345872','#E6BB54','#F2D988','#A7C9BD','#6AA48D','#3A7A62','#453F4D','#FCFAF3'];
  function makeGrid(type='cat',size=32){
    const w=32,h=32,g=Array(w*h).fill(-1);
    const put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<w&&y<h)g[y*w+x]=c;};
    const rect=(x,y,a,b,c)=>{for(let j=y;j<y+b;j++)for(let i=x;i<x+a;i++)put(i,j,c);};
    const oval=(x,y,a,b,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(((i-x)/a)**2+((j-y)/b)**2<=1)put(i,j,c);};
    const poly=(pts,c)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){let[a,b]=pts[i],[d,e]=pts[j];if(((b>y)!=(e>y))&&(x<(d-a)*(y-b)/(e-b)+a))inside=!inside;}if(inside)put(x,y,c);}};
    if(type==='cat'){
      oval(17,23,8,7,6);rect(11,25,4,5,5);rect(21,25,4,5,5);oval(17,23,4,4,4);
      poly([[6,12],[6,3],[13,7],[22,7],[28,3],[28,16],[25,21],[10,21],[6,17]],6);
      poly([[8,7],[8,12],[12,10]],9);poly([[26,7],[22,10],[26,12]],9);
      rect(10,13,2,3,8);rect(22,13,2,3,8);rect(16,16,3,2,10);put(17,18,8);rect(13,8,2,3,7);rect(19,8,2,3,7);oval(7,24,3,3,6);rect(4,20,3,5,6);
    }else if(type==='flower'||type==='sunflower'){
      rect(15,15,3,15,21);oval(11,24,5,2,2);oval(21,20,5,2,1);
      for(let k=0;k<8;k++){let a=k*Math.PI/4;oval(16+Math.cos(a)*6,12+Math.sin(a)*6,4,4,type==='sunflower'?17:12);}
      oval(16,12,4,4,type==='sunflower'?7:18);put(14,11,8);put(18,11,8);rect(15,14,3,1,8);
    }else if(type==='cake'){
      rect(6,15,21,12,5);rect(7,12,19,4,23);rect(6,17,21,4,12);rect(7,24,19,3,6);oval(17,10,7,4,23);oval(18,7,4,4,11);rect(17,2,3,3,21);put(17,6,18);put(20,8,18);put(16,8,18);rect(10,21,2,2,8);rect(22,21,2,2,8);
    }else if(type==='bunny'){
      oval(11,8,3,7,23);oval(22,8,3,7,23);oval(11,8,1,5,12);oval(22,8,1,5,12);oval(16,19,12,10,23);rect(10,17,2,3,8);rect(21,17,2,3,8);rect(15,21,3,2,10);oval(8,22,2,1,12);oval(24,22,2,1,12);oval(17,28,6,3,11);rect(15,24,4,2,21);put(15,28,18);put(20,29,18);
    }else if(type==='toast'){
      oval(16,9,12,7,6);rect(4,8,25,20,6);rect(7,9,19,16,4);oval(16,10,9,5,4);oval(17,17,6,5,23);oval(17,17,3,3,18);rect(10,19,2,2,8);rect(23,19,2,2,8);rect(15,25,4,1,8);
    }else if(type==='house'){
      rect(6,15,21,14,14);poly([[3,16],[16,4],[30,16]],15);rect(20,5,4,7,8);rect(10,19,5,10,4);rect(19,19,5,5,18);rect(21,19,1,5,16);rect(19,21,5,1,16);oval(7,5,4,2,23);oval(10,4,3,3,23);rect(3,29,28,2,2);
    }else if(type==='moon'){
      oval(15,15,11,12,18);oval(21,10,9,11,-1);put(23,20,18);rect(25,4,2,5,18);rect(23,6,6,1,18);rect(12,21,2,1,8);rect(7,16,2,1,8);
    }else if(type==='capybara'){
      oval(17,23,11,7,6);rect(8,26,4,4,7);rect(23,26,4,4,7);oval(15,13,11,9,6);oval(7,6,3,3,7);oval(22,6,3,3,7);rect(10,12,2,2,8);rect(22,12,2,2,8);oval(17,17,8,4,5);rect(16,16,3,2,8);oval(16,3,4,3,17);rect(16,0,2,2,21);
    }else if(type==='tomato'){
      [[10,12],[22,12],[16,23]].forEach(([x,y])=>{oval(x,y,7,6,11);rect(x-1,y-7,2,4,21);rect(x-4,y-5,8,2,21);put(x-3,y-2,12);});
    }else if(type==='cactus'){
      rect(9,24,15,6,6);rect(7,23,19,3,5);rect(14,7,5,17,20);oval(16,7,2,3,20);rect(7,11,4,9,21);rect(9,17,8,4,20);rect(22,7,4,10,21);rect(17,14,8,4,20);rect(16,9,1,13,2);oval(18,5,4,3,12);put(18,5,18);
    }else{
      poly([[16,29],[3,16],[3,9],[8,4],[13,4],[16,8],[19,4],[24,4],[29,9],[29,16]],10);rect(7,9,3,5,12);put(10,8,12);
    }
    if(size===32)return{w,h,cells:g,palette:[...palette]};
    return{w:size,h:size,cells:Array.from({length:size*size},(_,i)=>g[Math.floor(Math.floor(i/size)*32/size)*32+Math.floor((i%size)*32/size)]),palette:[...palette]};
  }
  const cache=new Map();
  function art(type='cat',bg='#e9eedf',flat=false){
    const key=type+bg+flat;if(cache.has(key))return cache.get(key);
    const g=makeGrid(type),beads=g.cells.map((c,i)=>{if(c<0)return'';const x=50+(i%32)*8,y=35+Math.floor(i/32)*8;return flat?`<rect x="${x-4}" y="${y-4}" width="8" height="8" fill="${g.palette[c]}"/>`:`<circle cx="${x}" cy="${y}" r="3.9" fill="${g.palette[c]}"/><circle cx="${x}" cy="${y+.3}" r="1.3" fill="${bg}" opacity=".72"/><circle cx="${x-1.1}" cy="${y-1.5}" r=".8" fill="#fff" opacity=".45"/>`;}).join('');
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 356 320" role="img" aria-label="程序化绘制的拼豆图案示意"><defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".55" fill="#516346" opacity=".14"/></pattern></defs><rect width="356" height="320" rx="2" fill="${bg}"/><rect width="356" height="320" fill="url(#dots)"/><g transform="translate(0 4)" style="filter:drop-shadow(0 2px 1px #00000012)">${beads}</g></svg>`;
    cache.set(key,svg);return svg;
  }
  function seed(){
    const defs=[['cat','花园里的小橘猫','可爱动物',0,'#E7EDDA','aya'],['flower','把春天别在包上','花草植物',0,'#F4E4E6','lin'],['cake','草莓奶油小蛋糕','美食日常',990,'#F4E8D6','momo'],['bunny','偷吃草莓的小兔','可爱动物',680,'#EBDDE9','aya'],['toast','今天也要吃饱饱','美食日常',0,'#EAE6DC','lin'],['house','云朵下的蓝色小屋','像素风景',1290,'#DEE8EF','momo'],['sunflower','一朵向日葵的晴天','花草植物',0,'#E9EDD8','aya'],['moon','把晚安寄给月亮','节日礼物',790,'#E7E3ED','lin'],['capybara','水豚的橘子休息日','可爱动物',0,'#EDE6D7','momo'],['tomato','一篮子小番茄','美食日常',590,'#E7EADD','aya'],['cactus','窗台上的开花仙人掌','花草植物',0,'#E7E7F0','lin'],['heart','给你一颗小桃心','小物挂件',0,'#F1E0DE','me']];
    const patterns=defs.map(([artType,title,category,price,bg,owner],i)=>({id:`p${i+1}`,art:artType,title,category,price,bg,owner,type:[7,9].includes(i)?'image':'interactive',grid:makeGrid(artType),description:'给平凡日常添一点小小的可爱。图纸已经整理好配色与网格，选一个舒服的角落，慢慢把喜欢的拼出来。',status:'published',version:1,files:[],created:Date.now()-i*3600000,likes:0,license:'个人非商业使用：可下载、打印、自用制作或赠送成品，不含图纸转售、再分发及商业授权。',source:'本人创作',notes:'图案、色卡和作者均为原型演示内容。演示色号不对应任何实物品牌。'}));
    return{schema:1,current:'me',users:{me:{id:'me',name:'小满',initial:'满',color:'#E7C9A4',bio:'慢慢拼，慢慢把日子过成喜欢的样子。',creator:false},aya:{id:'aya',name:'阿芽的像素花园',initial:'芽',color:'#D7E2C6',bio:'收集小动物，也收集生活里闪光的小事。',creator:true},lin:{id:'lin',name:'林间小物',initial:'林',color:'#DACDE8',bio:'用一颗颗小豆子，拼一些温柔。',creator:true},momo:{id:'momo',name:'桃桃手作',initial:'桃',color:'#E9C6BC',bio:'今天也要做可爱的东西。',creator:true},guest:{id:'guest',name:'游客',initial:'客',color:'#DDD',bio:'',creator:false}},patterns,posts:[{id:'s1',owner:'aya',pid:'p1',title:'拼完这只小橘猫，心情也被治愈了',body:'周末留了一个下午给自己，终于拼完了这只小橘猫。用浅色背景衬着，做成冰箱贴刚刚好。你们还想看什么小动物？',category:'可爱动物',art:'cat',bg:'#E7EDDA',status:'published',photos:[],created:Date.now()-7200000},{id:'s2',owner:'lin',pid:'p2',title:'不用等春天，今天就可以开花',body:'试着把小花做成了包包挂件，出门都会忍不住多看两眼。材料清单在关联图纸里。',category:'花草植物',art:'flower',bg:'#F4E4E6',status:'published',photos:[],created:Date.now()-14000000},{id:'s3',owner:'momo',pid:'p3',title:'不含热量的草莓小蛋糕',body:'把想吃的甜点拼出来。草莓部分建议最后拼，记得先把色号分好。',category:'美食日常',art:'cake',bg:'#F4E8D6',status:'published',photos:[],created:Date.now()-19000000}],comments:[{id:'c1',target:'s1',uid:'lin',text:'小爪子的配色太可爱了！已经加入待拼清单。',created:Date.now()-3600000}],favorites:{me:['p2']},likes:{},follows:{me:['aya']},grants:[{id:'g1',uid:'me',pid:'p1',version:1,active:true,source:'free'}],projects:[{id:'j1',uid:'me',pid:'p1',title:'我的小橘猫冰箱贴',grid:makeGrid('cat'),type:'interactive',version:1,done:makeGrid('cat').cells.map((c,i)=>c>=0&&i%5===0?i:-1).filter(i=>i>=0),status:'working',notes:'先拼轮廓，再慢慢填色。',revision:1,updated:Date.now()-600000}],drafts:[],orders:[],cases:[],notifications:[{id:'n1',uid:'me',text:'欢迎来到豆点。你的第一份小橘猫图纸已放进图纸库。',route:'/me/library',read:false,time:Date.now()}],messages:[{id:'m1',from:'aya',to:'me',text:'你好呀，欢迎来我的像素花园。图纸有不清楚的地方，可以在这里问我。',time:Date.now()-100000,read:false}],conversations:[{id:'aya|me',members:['aya','me'],accepted:true}],settings:{me:{history:true,notifications:true,dm:'all',grid:true,opacity:25}},history:[],blocked:{},audit:[],categories:['可爱动物','花草植物','美食日常','像素风景','节日礼物','小物挂件'],config:{maxImageMB:20,maxFiles:20,maxFileMB:50},settlements:[]};
  }
  return{icon,palette,makeGrid,art,seed};
})();
