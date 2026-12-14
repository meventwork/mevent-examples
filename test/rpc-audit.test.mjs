import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from '../deps/api/src/server.mjs';
import {auditRange} from '../src/rpc-audit.mjs';

const ref='https://reference.example.invalid/', obs='https://observed.example.invalid/';
const log=(i, data='0x12')=>({blockNumber:'0xa',logIndex:'0x'+i.toString(16),blockHash:'0x'+'ab'.repeat(32),transactionHash:'0x'+'cd'.repeat(32),address:'0x'+'ef'.repeat(20),data,topics:[],removed:false});
const mock=(a,b,wrong=false)=>async(url,request)=>{
  const {method}=JSON.parse(request.body);
  return Response.json({jsonrpc:'2.0',id:1,result:method==='eth_chainId'?(wrong&&url===obs?'0x2':'0x1'):url===ref?a:b});
};
async function setup(t){
  const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>server.close());
  return {referenceURL:ref,observedURL:obs,chainId:1n,from:10n,to:10n,apiURL:'http://127.0.0.1:'+server.address().port};
}
test('RPC-to-API audit detects missing, duplicate, conflicting and unexpected logs',async t=>{
  const opts=await setup(t);
  const result=await auditRange(opts,mock([log(0),log(1),log(2)],[log(0,'0x99'),log(2),log(2),log(3)]));
  assert.equal(result.authenticated,false);assert.equal(result.report.consistent,false);
  for(const key of ['missing','duplicates','conflicts','unexpected'])assert.equal(result.report[key].length,1,key);
});
test('equal events in different order and hex case reconcile, without authenticating the reference',async t=>{
  const opts=await setup(t);
  const b={...log(0),blockHash:'0x'+'AB'.repeat(32),address:'0x'+'EF'.repeat(20)};
  const result=await auditRange(opts,mock([log(0),log(1)],[log(1),b]));
  assert.equal(result.report.consistent,true);assert.equal(result.report.authenticated,false);
});
test('rejects wrong network or identical endpoint',async t=>{
  const opts=await setup(t);
  await assert.rejects(auditRange(opts,mock([],[],true)),/Chain ID mismatch/);
  await assert.rejects(auditRange({...opts,observedURL:ref},mock([],[])),/distinct/);
});
