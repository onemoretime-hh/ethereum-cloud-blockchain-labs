const XYZCoin = artifacts.require('XYZCoin');
const truffleAssert = require('truffle-assertions');

contract('XYZCoin', accounts => {
  const [owner, alice, bob, spender] = accounts;
  let token;
  beforeEach(async () => { token = await XYZCoin.new({from: owner}); });

  it('sets name, symbol, decimals and total supply', async () => {
    assert.equal(await token.name(), 'XYZCoin');
    assert.equal(await token.symbol(), 'XYZ');
    assert.equal((await token.decimals()).toString(), '0');
    assert.equal((await token.totalSupply()).toString(), '1000');
  });
  it('allocates the complete initial supply to the creator', async () => {
    assert.equal((await token.balanceOf(owner)).toString(), (await token.totalSupply()).toString());
    assert.equal((await token.balanceOf(alice)).toString(), '0');
  });
  it('transfers tokens and fires Transfer', async () => {
    assert.equal(await token.transfer.call(alice, 75, {from: owner}), true);
    const tx = await token.transfer(alice, 75, {from: owner});
    assert.equal((await token.balanceOf(owner)).toString(), '925');
    assert.equal((await token.balanceOf(alice)).toString(), '75');
    truffleAssert.eventEmitted(tx, 'Transfer', e => e.from === owner && e.to === alice && e.value.toString() === '75');
  });
  it('sets and reads allowance and fires Approval', async () => {
    const tx = await token.approve(spender, 60, {from: owner});
    assert.equal((await token.allowance(owner, spender)).toString(), '60');
    assert.equal((await token.allowed(owner, spender)).toString(), '60');
    truffleAssert.eventEmitted(tx, 'Approval', e => e.owner === owner && e.spender === spender && e.value.toString() === '60');
  });
  it('transfers on behalf of the owner and reduces allowance', async () => {
    await token.approve(spender, 60, {from: owner});
    const tx = await token.transferFrom(owner, bob, 25, {from: spender});
    assert.equal((await token.balanceOf(owner)).toString(), '975');
    assert.equal((await token.balanceOf(bob)).toString(), '25');
    assert.equal((await token.allowance(owner, spender)).toString(), '35');
    truffleAssert.eventEmitted(tx, 'Transfer', e => e.from === owner && e.to === bob && e.value.toString() === '25');
  });
  it('rejects a transfer with insufficient balance without changing state', async () => {
    await truffleAssert.reverts(token.transfer(bob, 1, {from: alice}), 'insufficient balance');
    assert.equal((await token.balanceOf(alice)).toString(), '0');
    assert.equal((await token.balanceOf(bob)).toString(), '0');
  });
  it('rejects a positive transferFrom without authorization', async () => {
    await truffleAssert.reverts(token.transferFrom(owner, bob, 1, {from: spender}), 'insufficient allowance');
  });
  it('rejects spending beyond the allowance', async () => {
    await token.approve(spender, 10, {from: owner});
    await truffleAssert.reverts(token.transferFrom(owner, bob, 11, {from: spender}), 'insufficient allowance');
  });
  it('rejects transferFrom above balance even with sufficient allowance', async () => {
    await token.approve(spender, 1001, {from: owner});
    await truffleAssert.reverts(token.transferFrom(owner, bob, 1001, {from: spender}), 'insufficient balance');
    assert.equal((await token.allowance(owner, spender)).toString(), '1001');
  });
  it('fires Transfer for a zero transfer from an empty account', async () => {
    const tx = await token.transfer(bob, 0, {from: alice});
    truffleAssert.eventEmitted(tx, 'Transfer', e => e.from === alice && e.to === bob && e.value.toString() === '0');
  });
  it('fires Transfer for a zero transferFrom with a zero allowance', async () => {
    const tx = await token.transferFrom(alice, bob, 0, {from: spender});
    truffleAssert.eventEmitted(tx, 'Transfer', e => e.from === alice && e.to === bob && e.value.toString() === '0');
  });
  it('overwrites and revokes an allowance including Approval for zero', async () => {
    await token.approve(spender, 60, {from: owner});
    await token.approve(spender, 20, {from: owner});
    assert.equal((await token.allowance(owner, spender)).toString(), '20');
    const tx = await token.approve(spender, 0, {from: owner});
    assert.equal((await token.allowance(owner, spender)).toString(), '0');
    truffleAssert.eventEmitted(tx, 'Approval', e => e.value.toString() === '0');
  });
  it('preserves balance and supply on a self transfer', async () => {
    await token.transfer(owner, 100, {from: owner});
    assert.equal((await token.balanceOf(owner)).toString(), '1000');
    assert.equal((await token.totalSupply()).toString(), '1000');
  });
  it('rejects transfers to the zero address', async () => {
    const zero = '0x0000000000000000000000000000000000000000';
    await truffleAssert.reverts(token.transfer(zero, 1, {from: owner}), 'zero recipient');
    await token.approve(spender, 1, {from: owner});
    await truffleAssert.reverts(token.transferFrom(owner, zero, 1, {from: spender}), 'zero recipient');
  });
});
