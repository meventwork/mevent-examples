import {fetchLogs} from '../deps/indexer/src/indexer.mjs';
import {MeventClient} from '../deps/sdk/src/client.mjs';

// Normalize EVM log identity and payload without relying on provider ordering.
// A reorg changes blockHash, so its events remain separate.
export function normalizeLogs(batch) {
  return batch.logs.map(log => {
    const id = [batch.chainId, log.blockHash.toLowerCase(), log.transactionHash.toLowerCase(), BigInt(log.logIndex).toString()].join(':');
    const payload = JSON.stringify([BigInt(log.blockNumber).toString(), log.address.toLowerCase(), log.topics.map(t=>t.toLowerCase()), log.data.toLowerCase()]);
    if (id.length>200 || payload.length>8192) throw new RangeError('Log exceeds reconciliation API limits');
    return {id,payload};
  });
}

// Both RPCs may lie or omit identical events. This is a discrepancy audit, not a proof.
export async function auditRange({referenceURL,observedURL,chainId,from,to,address,apiURL}, rpcFetch=fetch) {
  if (new URL(referenceURL).href===new URL(observedURL).href) throw new Error('Use distinct RPC endpoints');
  const common={chainId,from,to,address};
  const [reference,observed]=await Promise.all([
    fetchLogs({...common,url:referenceURL},rpcFetch),
    fetchLogs({...common,url:observedURL},rpcFetch)
  ]);
  const report=await new MeventClient(apiURL).reconcile(normalizeLogs(reference),normalizeLogs(observed));
  return {chainId:chainId.toString(),from:from.toString(),to:to.toString(),referenceCount:reference.logs.length,observedCount:observed.logs.length,authenticated:false,report};
}
