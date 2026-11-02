const ganache = require('ganache');
// Reuse one provider: a new provider per call would create a different chain.
let testProvider;
module.exports = {
  networks: {
    development: {host:'127.0.0.1', port:9545, network_id:'*'},
    test: {provider:()=> testProvider || (testProvider=ganache.provider({
      logging:{quiet:true}, wallet:{totalAccounts:10,defaultBalance:1000},
      chain:{networkId:5777}, miner:{blockGasLimit:12000000}
    })), network_id:'*'}
  },
  compilers: {solc:{
    // The pinned solc npm package is exactly 0.5.1; a local path avoids a compiler download.
    version:require.resolve('solc/soljson.js'),
    settings:{optimizer:{enabled:true,runs:200},evmVersion:'byzantium'}
  }},
  mocha:{timeout:60000}
};
