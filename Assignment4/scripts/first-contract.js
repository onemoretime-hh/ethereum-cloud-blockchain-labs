require('dotenv').config();
const {Web3} = require('web3');
const fs = require('node:fs');
const path = require('node:path');
const {scanFirstCreation} = require('./scanner');
const {summarizeMainnetReceipt} = require('./receipt');

async function main() {
  const args = process.argv.slice(2);
  const arg = (flag, fallback) => args.includes(flag) ? args[args.indexOf(flag)+1] : fallback;
  const url = arg('--rpc', process.env.INFURA_URL);
  if (!url || url.includes('YOUR_API_KEY')) throw new Error('Set INFURA_URL in .env to your Ethereum Mainnet Infura endpoint, or explicitly supply --rpc URL.');
  const endpoint = new URL(url);
  if (!['http:','https:'].includes(endpoint.protocol)) throw new Error('HTTP(S) RPC endpoint required');
  const provider = new Web3.providers.HttpProvider(url, {providerOptions:{timeout:20000}});
  const web3 = new Web3(provider);
  const chainId = Number(await web3.eth.getChainId());
  if (chainId !== 1) throw new Error(`Ethereum Mainnet required; received chain ID ${chainId}`);
  const checkpointPath = path.resolve(arg('--checkpoint','work/scan-checkpoint.json'));
  const outputPath = path.resolve(arg('--output','evidence/first-contract.json'));
  let from = Number(arg('--from','0'));
  const originalFrom = from;
  if (args.includes('--resume') && fs.existsSync(checkpointPath)) {
    const checkpoint = JSON.parse(fs.readFileSync(checkpointPath,'utf8'));
    if (checkpoint.chainId !== chainId || checkpoint.scannedFrom !== originalFrom) throw new Error('checkpoint chain or start block mismatch');
    from = checkpoint.nextBlock;
  }
  const to = Number(arg('--to',String(await web3.eth.getBlockNumber())));
  const concurrency = Number(arg('--concurrency','8'));
  const started = Date.now();
  console.error(`Scanning chain ${chainId}, blocks ${from}..${to}, provider ${endpoint.hostname}`);
  let lastPrinted=from;
  const result = await scanFirstCreation(n=>web3.eth.getBlock(n,true), {
    from,to,concurrency,retries:4,retryDelay:1000,
    onProgress: nextBlock => {
      fs.mkdirSync(path.dirname(checkpointPath),{recursive:true});
      fs.writeFileSync(checkpointPath,JSON.stringify({chainId,scannedFrom:originalFrom,nextBlock},null,2));
      if(nextBlock-lastPrinted>=1000){console.error(`Checked through ${nextBlock-1}`);lastPrinted=nextBlock;}
    }
  });
  const evidence = {
    chainId,providerHost:endpoint.hostname,scannedFrom:originalFrom,resumedAt:from,scannedThrough:result?result.blockNumber:to,
    retrievedAt:new Date().toISOString(),elapsedSeconds:(Date.now()-started)/1000,result,
    scope:originalFrom===0?'Ascending scan from genesis':'Bounded range only; does not independently prove global earliest'
  };
  if(result){
    const receipt=await web3.eth.getTransactionReceipt(result.transactionHash);
    evidence.receipt=summarizeMainnetReceipt(receipt);
  }
  fs.mkdirSync(path.dirname(outputPath),{recursive:true});
  fs.writeFileSync(outputPath,JSON.stringify(evidence,null,2));
  console.log(JSON.stringify(evidence,null,2));
}
if(require.main===module)main().catch(error=>{
  // Provider errors may include the URL and API key. Print a redacted message.
  console.error(String(error.message).replace(/https?:\/\/[^\s"']+/g,'[RPC endpoint]'));
  process.exitCode=1;
});
module.exports={main};
