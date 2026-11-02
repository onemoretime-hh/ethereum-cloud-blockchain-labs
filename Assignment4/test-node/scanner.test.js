const {test} = require('node:test');
const assert = require('node:assert/strict');
const {scanFirstCreation} = require('../scripts/scanner');

test('returns the earliest block even when later requests finish first', async () => {
  const getBlock = async n => {
    await new Promise(r => setTimeout(r, n === 2 ? 25 : 0));
    return {number: BigInt(n), transactions: n === 2 || n === 4 ? [{to:null,hash:'0x'+n,transactionIndex:0n}] : []};
  };
  const result = await scanFirstCreation(getBlock, {from:0,to:5,concurrency:6,retries:0});
  assert.equal(result.blockNumber,2);
  assert.equal(result.transactionHash,'0x2');
});
test('does not confuse the zero address or missing to with a null recipient', async () => {
  const getBlock = async n => ({number:BigInt(n),transactions:[{to:'0x0000000000000000000000000000000000000000'},{hash:'missing'}]});
  assert.equal(await scanFirstCreation(getBlock,{from:0,to:2,concurrency:2,retries:0}),null);
});
test('returns the first creation by transaction index within a block', async () => {
  const result = await scanFirstCreation(async n => ({number:BigInt(n),transactions:[{to:'0x123'},{to:null,hash:'first',transactionIndex:1n},{to:null,hash:'second',transactionIndex:2n}]}),{from:0,to:0,concurrency:1,retries:0});
  assert.equal(result.transactionHash,'first');
});
test('propagates a permanent RPC failure rather than skipping a block', async () => {
  await assert.rejects(scanFirstCreation(async n => {if(n===1) throw new Error('offline'); return {number:BigInt(n),transactions:[]};},{from:0,to:2,concurrency:2,retries:0}),/offline/);
});
test('treats an unavailable block as an error', async () => {
  await assert.rejects(scanFirstCreation(async () => null,{from:0,to:0,concurrency:1,retries:0}),/unavailable/);
});
test('retries transient failures and checkpoints completed windows only', async () => {
  let calls=0; const completed=[];
  const result=await scanFirstCreation(async n => {
    if(n===0 && calls++===0) throw new Error('rate limited');
    return {number:BigInt(n),transactions:n===3?[{to:null,hash:'hit',transactionIndex:0n}]:[]};
  },{from:0,to:4,concurrency:2,retries:1,retryDelay:0,onProgress:n=>completed.push(n)});
  assert.equal(result.blockNumber,3); assert.deepEqual(completed,[2]);
});
test('rejects invalid ranges and concurrency', async () => {
  await assert.rejects(scanFirstCreation(async()=>null,{from:4,to:3,concurrency:1}),/range/);
  await assert.rejects(scanFirstCreation(async()=>null,{from:0,to:3,concurrency:0}),/concurrency/);
});
