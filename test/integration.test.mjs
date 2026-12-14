import test from 'node:test';import assert from 'node:assert/strict';import {once} from 'node:events';import {spawn} from 'node:child_process';import {createServer} from '../deps/api/src/server.mjs';import {MeventClient} from '../deps/sdk/src/client.mjs';
test('API, SDK, CLI and MCP interoperate against local fixture',async t=>{
 const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());const base='http://127.0.0.1:'+server.address().port;
 const client=new MeventClient(base);assert.equal((await client.health()).liveChain,false);
 const reference=[{id:'evt-1',payload:'transfer'},{id:'evt-2',payload:'swap'}], observed=[reference[0]];
 const report=await client.reconcile(reference,observed);assert.deepEqual(report.missing,['evt-2']);assert.equal(report.authenticated,false);
 const cli=await execute('deps/cli/src/cli.mjs',['health'],base);assert.equal(cli.code,0);assert.equal(JSON.parse(cli.stdout).status,'ok');
 const requests=[{jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-06-18'}},{jsonrpc:'2.0',method:'notifications/initialized'},{jsonrpc:'2.0',id:2,method:'tools/list'},{jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'mevent_reconcile',arguments:{reference,observed}}}];
 const mcp=await execute('deps/mcp/src/main.mjs',[],base,requests.map(x=>JSON.stringify(x)).join('\n')+'\n');assert.equal(mcp.code,0,mcp.stderr);
 const responses=mcp.stdout.trim().split('\n').map(s=>JSON.parse(s));assert.equal(responses.length,3);assert.equal(responses[0].result.protocolVersion,'2025-06-18');assert.equal(responses[1].result.tools.length,2);assert.deepEqual(JSON.parse(responses[2].result.content[0].text),report);
});
async function execute(script,args,base,input=''){const child=spawn(process.execPath,[script,...args],{env:{...process.env,MEVENT_API_URL:base},stdio:['pipe','pipe','pipe']});let stdout='',stderr='';child.stdout.on('data',b=>stdout+=b);child.stderr.on('data',b=>stderr+=b);child.stdin.end(input);const timeout=setTimeout(()=>child.kill(),15000);try{const [code]=await once(child,'close');return {code,stdout,stderr}}finally{clearTimeout(timeout)}}
