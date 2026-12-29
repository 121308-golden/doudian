import { test } from 'node:test';
import assert from 'node:assert/strict';
import { can,canEnter,requirePermission,requireSuper } from '../src/permissions';
import { Management } from '../src/management';
const user=(modules:any={},enter=true)=>({id:'staff',status:'active',role:'user',admin_access:{enter,modules}});
test('权限矩阵：准入、只读、跨模块隔离、日志不可改及停用立即失效',()=>{
 const read=user({content:'read',support:'manage'});
 assert.ok(canEnter(read));assert.ok(can(read,'content'));assert.ok(!can(read,'content',true));
 assert.ok(can(read,'support',true));assert.ok(!can(read,'users'));
 assert.throws(()=>requirePermission(read,'content',true),{status:403});assert.throws(()=>requireSuper(read),{status:403});
 assert.ok(!can({...read,status:'suspended'},'support',true));
 assert.ok(!can({...read,admin_access:{...read.admin_access,enter:false}},'support'));
 assert.ok(!can({...read,role:'admin',admin_access:{}},'support'));
 const root={...user(),super_admin:true};assert.ok(can(root,'users',true));assert.ok(!can(root,'audit',true));
 assert.throws(()=>requirePermission(null,'content'),{status:401});
});
test('不授权的账号操作在任何数据库写入前拒绝；管理人员无法为自己或他人提权',async()=>{
 let calls=0;const db:any={q:async()=>{calls++;throw Error('不应写库')},tx:async(fn:any)=>fn()};
 const m=new Management(db,{} as any);
 await assert.rejects(()=>m.account(user({users:'read'}),'other',{action:'suspend',reason:'测试越权'}),{status:403});
 await assert.rejects(()=>m.permissions(user({users:'manage'}),'staff',{access:{},reason:'自己提权'}),{status:403});
 assert.equal(calls,0);
});
test('账号逻辑删除需附加授权，不能处理其他管理人员；并发旧版本拒绝',async()=>{
 const target={id:'ordinary',username:'ordinary',status:'active',role:'user',updated:7,admin_access:{}};
 let writes=0;const db:any={one:async()=>target,q:async()=>{writes++;return[]},tx:async(fn:any)=>fn()};
 const m=new Management(db,{}as any),operator=user({users:'manage'});
 await assert.rejects(()=>m.account(operator,'ordinary',{action:'delete',reason:'测试删除',updated:7,confirmAccount:'ordinary'}),{status:403});
 target.admin_access={enter:true}as any;
 await assert.rejects(()=>m.account(operator,'ordinary',{action:'suspend',reason:'测试停用',updated:7}),{status:403});
 target.admin_access={};
 await assert.rejects(()=>m.account(operator,'ordinary',{action:'suspend',reason:'测试冲突',updated:6}),{status:409});assert.equal(writes,0);
});
