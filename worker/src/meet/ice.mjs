// Optional self-hosted coturn REST credentials. No relay is provisioned by this module.
export async function iceConfiguration(env,actor,now=Date.now()){
 const iceServers=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}];
 if(env.MEET_TURN_ENABLED!=='true')return {iceServers,relay:false};
 const urls=String(env.MEET_TURN_URLS||'').split(',').map(x=>x.trim()).filter(Boolean);
 const secret=env.MEET_TURN_SECRET;
 if(!urls.length||urls.length>8||!urls.every(x=>/^turns?:[a-zA-Z0-9.-]+:\d+(\?transport=(udp|tcp))?$/.test(x))||typeof secret!=='string'||secret.length<32)return {iceServers,relay:false};
 const username=Math.floor(now/1000+3600)+':'+actor.id;
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-1'},false,['sign']);
 const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(username)));
 iceServers.push({urls,username,credential:btoa(String.fromCharCode(...bytes))});
 return {iceServers,relay:true};
}
