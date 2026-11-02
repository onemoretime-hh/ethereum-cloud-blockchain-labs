const FlawedVoting = artifacts.require('FlawedVoting');
const FixedVoting = artifacts.require('FixedVoting');
const truffleAssert = require('truffle-assertions');

contract('Voting arithmetic regression', accounts => {
  const [owner, victim, attacker] = accounts;
  const ether = n => web3.utils.toWei(String(n), 'ether');
  it('reproduces zero-credit voting and theft in the original contract', async () => {
    const v = await FlawedVoting.new(2,{from:owner});
    await v.buyVotes({from:victim,value:ether(3)});
    await v.vote(0,1,{from:attacker});
    const max = web3.utils.toBN(2).pow(web3.utils.toBN(256)).subn(1);
    assert.equal((await v.remainingVotes(attacker)).toString(),max.toString());
    assert.equal((await v.candidates(0)).toString(),'1');
    await v.payoutVotes(3,{from:attacker});
    assert.equal(await web3.eth.getBalance(v.address),'0');
    assert.equal((await v.remainingVotes(victim)).toString(),'3');
  });
  it('rejects voting without credits in the fixed contract', async () => {
    const v = await FixedVoting.new(2,{from:owner});
    await truffleAssert.reverts(v.vote(0,1,{from:attacker}),'SafeMath: subtraction underflow');
    assert.equal((await v.remainingVotes(attacker)).toString(),'0');
    assert.equal((await v.candidates(0)).toString(),'0');
  });
  it('supports buying, voting, refunding unspent votes, and ending', async () => {
    const v = await FixedVoting.new(2,{from:owner});
    await v.buyVotes({from:victim,value:ether(3.5)});
    assert.equal((await v.remainingVotes(victim)).toString(),'3');
    assert.equal(await web3.eth.getBalance(v.address),ether(3));
    await v.vote(1,2,{from:victim});
    assert.equal((await v.candidates(1)).toString(),'2');
    await truffleAssert.reverts(v.vote(1,2,{from:victim}),'SafeMath: subtraction underflow');
    await v.payoutVotes(1,{from:victim});
    assert.equal((await v.remainingVotes(victim)).toString(),'0');
    assert.equal(await web3.eth.getBalance(v.address),ether(2));
    await truffleAssert.reverts(v.endVoting({from:victim}),'owner only');
    await v.endVoting({from:owner});
    assert.equal(await web3.eth.getBalance(v.address),'0');
    await truffleAssert.reverts(v.buyVotes({from:victim,value:ether(1)}),'voting ended');
  });
});
