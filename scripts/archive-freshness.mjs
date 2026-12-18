// Preserve archive provenance separately from source content and request timestamps.
export function archiveFreshness(response){
 const source=response?.headers?.get?.('X-Everpath-Source'),fetchedAt=response?.headers?.get?.('X-Everpath-Fetched-At');
 if(!['foreverdb-archive','foreverdb-archive-stale'].includes(source)||!fetchedAt||!Number.isFinite(Date.parse(fetchedAt)))return null;
 return {source,fetchedAt};
}
