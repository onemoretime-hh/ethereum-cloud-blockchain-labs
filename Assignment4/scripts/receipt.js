/** EIP-658 added receipt status at Ethereum Mainnet Byzantium block 4,370,000. */
function summarizeMainnetReceipt(receipt) {
  const blockNumber=Number(receipt.blockNumber);
  const preByzantium=blockNumber < 4370000;
  return {
    contractAddress:receipt.contractAddress || null,
    blockNumber,
    status:preByzantium || receipt.status == null ? null : receipt.status.toString(),
    postStateRoot:receipt.root || null,
    statusMeaning:preByzantium
      ? 'Pre-Byzantium receipt: no EIP-658 execution status. A provider-synthesized 0 is not proof of failure.'
      : 'EIP-658 status: 1 means success; 0 means failure.'
  };
}
module.exports={summarizeMainnetReceipt};
