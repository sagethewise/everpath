import {isIP} from 'node:net';
// Use only the platform-provided single client address; never trust arbitrary forwarded chains.
export function normalizeClientIp(raw){
 if(typeof raw!=='string'||raw.length>64)return null;
 const ip=raw.trim(),kind=isIP(ip);
 if(kind===4)return ip;
 if(kind!==6||ip.includes('%'))return null;
 try{
  const normalized=new URL('http://['+ip+']/').hostname.slice(1,-1);
  const mapped=/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(normalized);
  if(mapped){const a=parseInt(mapped[1],16),b=parseInt(mapped[2],16);return [a>>8,a&255,b>>8,b&255].join('.')}
  return normalized;
 }catch{return null}
}
