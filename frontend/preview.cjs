// 前端独立预览服务器；仅代理 API 到指定的后端，不连接数据库。
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'dist'),port=Number(process.env.WEB_PORT||8080),backend=new URL(process.env.API_UPSTREAM||'http://127.0.0.1:3000');
if(!['http:','https:'].includes(backend.protocol))throw Error('后端地址需为 http 或 https');
const transport=require(backend.protocol==='https:'?'node:https':'node:http');
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/api/')){
  const proxy=transport.request(new URL(req.url,backend),{method:req.method,headers:{...req.headers,host:backend.host}},up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res)});
  proxy.on('error',()=>{res.writeHead(502,{'Content-Type':'application/json'});res.end(JSON.stringify({message:'后端尚未连接'}))});req.pipe(proxy);return;
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
 let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);res.end();return;}
 const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);res.end();return;}const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.png':'image/png'}[path.extname(file)]||'application/octet-stream';res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data);});
});
server.listen(port,'127.0.0.1',()=>console.log('独立前端预览：http://localhost:'+port));
