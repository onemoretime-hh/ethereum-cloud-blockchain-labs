const test = require('node:test');
const assert = require('node:assert/strict');
const {parseEther} = require('ethers');
const {launch} = require('./server');

for(const [profile,id] of [['aws',51001],['azure',51002]]) {
  test(`${profile} local HTTP and private EVM`,async context=>{
    const app=await launch(profile,0);
    context.after(app.close);
    const base='http://127.0.0.1:'+app.server.address().port;
    async function call(path,status=200){
      const response=await fetch(base+'/'+path,{method:path==='state'?'GET':'POST',headers:{'X-Lab':'5'}});
      assert.equal(response.status,status,path);
      return response.json();
    }
    assert.match(await (await fetch(base)).text(),/Number Pool/);
    assert.equal((await call('state')).chainId,id);
    await call('bet?number=11',409);
    await call('bet?number=1');
    const {contract,players}=app;
    const value=parseEther('0.01');
    await assert.rejects(contract.placeBet.staticCall(2,{value}));
    await assert.rejects(contract.connect(players[1]).placeBet.staticCall(0,{value}));
    await assert.rejects(contract.connect(players[1]).placeBet.staticCall(1,{value:1n}));
    for(let index=1;index<99;index++){
      await (await contract.connect(players[index]).placeBet(index%10+1,{value,gasLimit:250000})).wait();
    }
    assert.equal((await call('state')).count,99);
    await call('settle',409);
    const full=await call('fill');
    assert.equal(full.count,100);assert.equal(full.pot,'1.0');
    await assert.rejects(contract.placeBet.staticCall(2,{value}));
    const next=await call('settle');
    assert.equal(next.round,2);assert.equal(next.count,0);assert.equal(next.pot,'0.0');
    assert.equal(next.result.winners,10);
    for(const [index,player] of players.entries()){
      assert.equal(await contract.claimable(player.address),index%10+1===next.result.number?10n*value:0n);
    }
    const winner=contract.connect(players[next.result.number-1]);
    const balance=()=>players[0].provider.getBalance(full.address);
    const before=await balance();
    await (await winner.claimWinnings()).wait();
    assert.equal(before-await balance(),10n*value);
    await assert.rejects(winner.claimWinnings.staticCall());
    console.log(JSON.stringify({profile,id,address:full.address,...next.result,paid:'0.1',nextRound:next.round}));
  });
}
