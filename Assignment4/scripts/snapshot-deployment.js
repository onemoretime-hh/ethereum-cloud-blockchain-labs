const {Web3} = require('web3');
const fs = require('node:fs');

async function main() {
  const web3 = new Web3('http://127.0.0.1:9545');
  const artifact = require('../build/contracts/XYZCoin.json');
  const networkId = (await web3.eth.net.getId()).toString();
  const deployment = artifact.networks[networkId];
  if(!deployment)throw new Error('Run truffle migrate --network development first');
  const coin = new web3.eth.Contract(artifact.abi,deployment.address);
  const [owner] = await web3.eth.getAccounts();
  const receipt=await web3.eth.getTransactionReceipt(deployment.transactionHash);
  const result={
    retrievedAt:new Date().toISOString(),network:'Truffle Develop local chain',networkId,
    compiler:artifact.compiler.version,address:deployment.address,transactionHash:deployment.transactionHash,
    blockNumber:Number(receipt.blockNumber),status:receipt.status.toString(),gasUsed:receipt.gasUsed.toString(),
    name:await coin.methods.name().call(),symbol:await coin.methods.symbol().call(),
    decimals:(await coin.methods.decimals().call()).toString(),totalSupply:(await coin.methods.totalSupply().call()).toString(),
    creator:owner,creatorBalance:(await coin.methods.balanceOf(owner).call()).toString(),
    initialTransferEvents:(await coin.getPastEvents('Transfer',{fromBlock:receipt.blockNumber,toBlock:receipt.blockNumber})).map(e=>({from:e.returnValues.from,to:e.returnValues.to,value:e.returnValues.value.toString()}))
  };
  fs.writeFileSync('evidence/deployment.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
