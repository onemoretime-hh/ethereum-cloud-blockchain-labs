const {launch}=require('./server');
const assert=require('node:assert/strict');
async function demo(profile){
  const app=await launch(profile,0);
  try {
    const request=async path=>{
      const response=await fetch(`http://127.0.0.1:${app.server.address().port}/${path}`,
        {method:'POST',headers:{'X-Lab':'5'}});
      assert.equal(response.status,200);
      return response.json();
    };
    await request('bet?number=1');
    const full=await request('fill');
    assert.equal(full.count,100);
    const settled=await request('settle');
    assert.equal(settled.result.winners,10);
    const signer=app.players[settled.result.number-1];
    const receipt=await (await app.contract.connect(signer).claimWinnings()).wait();
    assert.equal(await app.contract.claimable(signer.address),0n);
    console.log(JSON.stringify({utc:new Date(),profile,chain:full.chainId,contract:full.address,
      bets:full.count,settlement:settled.result,claim:receipt.hash,nextRound:settled.round},null,2));
  } finally {await app.close();}
}
demo(process.env.PROFILE||'aws').catch(error=>{console.error(error.message);process.exitCode=1;});
