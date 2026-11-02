const {test} = require('node:test');
const assert = require('node:assert/strict');
const {summarizeMainnetReceipt} = require('../scripts/receipt');

test('pre-Byzantium receipts have a state root rather than an execution status', () => {
  const summary=summarizeMainnetReceipt({blockNumber:46402n,contractAddress:'0xabc',root:'0xroot'});
  assert.equal(summary.status,null);assert.equal(summary.postStateRoot,'0xroot');
});
test('does not mistake a provider-synthesized zero for a pre-Byzantium failure', () => {
  assert.equal(summarizeMainnetReceipt({blockNumber:46402n,status:0n}).status,null);
});
test('preserves a post-Byzantium failure status', () => {
  assert.equal(summarizeMainnetReceipt({blockNumber:4370000n,status:0n}).status,'0');
});
test('preserves a post-Byzantium success status', () => {
  assert.equal(summarizeMainnetReceipt({blockNumber:5000000n,status:1n}).status,'1');
});
