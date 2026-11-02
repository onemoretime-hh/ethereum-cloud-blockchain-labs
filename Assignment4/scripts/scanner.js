/** Scan contiguous windows in ascending order. A later response cannot win a race. */
async function scanFirstCreation(getBlock, {
  from = 0, to, concurrency = 8, retries = 3, retryDelay = 500, onProgress = () => {}
} = {}) {
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from < 0 || to < from) {
    throw new Error('invalid block range');
  }
  if (!Number.isSafeInteger(concurrency) || concurrency < 1 || concurrency > 100) {
    throw new Error('concurrency must be an integer from 1 to 100');
  }
  async function fetchBlock(n) {
    for (let attempt = 0; ; attempt++) {
      try {
        const block = await getBlock(n);
        if (!block || !Array.isArray(block.transactions)) throw new Error(`block ${n} unavailable`);
        if (Number(block.number) !== n) throw new Error(`wrong block returned for ${n}`);
        return block;
      } catch (error) {
        if (attempt >= retries) throw error;
        await new Promise(resolve => setTimeout(resolve, retryDelay * 2 ** attempt));
      }
    }
  }
  for (let start = from; start <= to; start += concurrency) {
    const numbers = Array.from({length: Math.min(concurrency, to - start + 1)}, (_, i) => start + i);
    const blocks = await Promise.all(numbers.map(fetchBlock));
    for (let i = 0; i < blocks.length; i++) {
      const tx = blocks[i].transactions.find(tx => typeof tx === 'object' && tx !== null && tx.to === null);
      if (tx) return {
        blockNumber: numbers[i], transactionHash: tx.hash,
        transactionIndex: Number(tx.transactionIndex), from: tx.from, to: null
      };
    }
    await onProgress(numbers[numbers.length - 1] + 1);
  }
  return null;
}
module.exports = {scanFirstCreation};
