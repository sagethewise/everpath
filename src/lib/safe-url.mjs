// External provider links must never execute code or navigate to an unapproved host.
const hosts=new Set(['foreverdb.net','www.foreverdb.net','efficientgames.com','www.efficientgames.com','creativecommons.org','www.creativecommons.org']);
export function safeProviderUrl(value){
 if(typeof value!=='string'||value.length>2048||/[\u0000-\u0020\u007f\\]/.test(value))return undefined;
 try{const u=new URL(value);const knownRepo=u.hostname==='github.com'&&/^\/JIVESCORP\/eg-link-output-wowf(?:\/|$)/i.test(u.pathname)&&!u.search;return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(hosts.has(u.hostname)||knownRepo)?u.href:undefined}catch{return undefined}
}
