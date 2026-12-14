const {readFileSync} = require('node:fs');
const http = require('node:http');
const ganache = require('ganache');
const solc = require('solc');
const {BrowserProvider, ContractFactory, parseEther, formatEther} = require('ethers');
const file = name => readFileSync(`${__dirname}/${name}`, 'utf8');
const stake = parseEther('0.01');
const profiles = {aws: 51001, azure: 51002};

async function launch(profile, port, host = '127.0.0.1') {
  if (!Object.hasOwn(profiles, profile)) throw Error('Use aws or azure');
  const input = {language:'Solidity', sources:{'Casino.sol':{content:file('Casino.sol')}},
    settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
  const artifact = JSON.parse(solc.compile(JSON.stringify(input))).contracts['Casino.sol'].Casino;
  const chain = ganache.provider({chain:{chainId:profiles[profile]}, wallet:{totalAccounts:100}, logging:{quiet:true}});
  const provider = new BrowserProvider(chain, undefined, {cacheTimeout:-1});
  const players = await provider.listAccounts();
  const contract = await new ContractFactory(artifact.abi, artifact.evm.bytecode.object, players[0]).deploy(stake,100);
  await contract.waitForDeployment();
  const chainId = Number((await provider.getNetwork()).chainId);
  const address = await contract.getAddress();
  const html = file('index.html');
  let result = null;
  async function play(action, number) {
    const [round, count] = await contract.roundState();
    if (action === 'bet') {
      if (!Number.isInteger(number) || number < 1 || number > 10 || count !== 0n) throw Error();
      await (await contract.placeBet(number,{value:stake})).wait();
    } else if (action === 'fill') {
      if (count < 1n || count >= 100n) throw Error();
      for (let index=Number(count); index<100; index++) {
        await (await contract.connect(players[index]).placeBet(index%10+1,{value:stake,gasLimit:250000})).wait();
      }
    } else if (action === 'settle') {
      const receipt = await (await contract.settleRound({gasLimit:5000000})).wait();
      const event = receipt.logs.find(log=>log.fragment?.name==='RoundSettled').args;
      result = {round:Number(event[0]),number:Number(event[1]),pool:formatEther(event[2]),winners:Number(event[3]),tx:receipt.hash};
    } else if (action === 'claim') {
      await (await contract.claimWinnings()).wait();
    } else if (action !== 'state') throw Error();
    const [current,total,pot] = await contract.roundState();
    return {profile,chainId,address,round:Number(current),count:Number(total),pot:formatEther(pot),result,
      credit:formatEther(await contract.claimable(players[0].address)),carry:formatEther(await contract.rolloverPot())};
  }
  let queue = Promise.resolve();
  const server = http.createServer((request,response)=>{
    response.setHeader('Cache-Control','no-store');
    response.setHeader('X-Frame-Options','DENY');
    if (request.method==='GET' && request.url==='/') {
      response.setHeader('Content-Type','text/html; charset=utf-8');
      return response.end(html);
    }
    const url = new URL('http://localhost'+request.url);
    const action = url.pathname.slice(1);
    if (action==='state' ? request.method!=='GET' : request.method!=='POST'||request.headers['x-lab']!=='5') {
      return response.writeHead(405).end();
    }
    response.setHeader('Content-Type','application/json');
    queue = queue.then(()=>play(action,Number(url.searchParams.get('number'))))
      .then(data=>response.end(JSON.stringify(data)))
      .catch(()=>response.writeHead(409).end('{"error":"Action rejected. Check the round state."}'));
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(port,host,resolve));
  return {server,contract,players,close:async()=>{server.close();provider.destroy();await chain.disconnect();}};
}
module.exports = {launch};
if (require.main===module) launch(process.env.PROFILE||'aws',Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1')
  .then(({server})=>console.log('Listening on',server.address()));
