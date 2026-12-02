// UURemotePro.js —— UU远程(iOS) 会员权益 响应改写 + 自动诊断 (v2: 剥签名头)
// 命中 /api/v1/member/* /api/v1/user/*: 记录真实响应 -> 改写为全权益 -> 删除 sign/sig 响应头(绕过"有签名才验签")。
// 若仍报"无效签名" -> 说明该接口强制验签(私钥造不出), 属客户端硬边界。
// 非 JSON / 非目标域 原样放行。
'use strict';
var ALLOW_HOST = /(^|\.)nrd\.nie\.163\.com$/;
function redact(s){ return String(s||'').replace(/(token|secret|password|signature|ticket|authorization|cookie|session|nonce)(["']?\s*[:=]\s*)([^,"'}\s]{4,})/gi, function(m,a,b,c){ return a+b+c.slice(0,2)+'***'; }); }
function farFuture(){ return 4102444800; }
function mutate(o){
  if (!o || typeof o !== 'object') return;
  ['isVip','isVIP','vip','isMember','isMemberVip','isMemberVIP','isValidMember','premium','isPremium','paid'].forEach(function(k){ if (k in o && typeof o[k]==='boolean') o[k]=true; });
  ['memberType','vipType','vipLevel','memberLevel','memberStatus','level','type'].forEach(function(k){ if (k in o && typeof o[k]==='number') o[k]=Math.max(o[k],2); });
  ['expireAt','expiredAt','expire_at','expireTime','expire_time','endAt','endTime','periodEnd','expireTimestamp','vipExpireAt'].forEach(function(k){ if (k in o){ if(typeof o[k]==='number') o[k]=farFuture(); else if(typeof o[k]==='string'&&/\d/.test(o[k])) o[k]='2099-12-31 23:59:59'; } });
  ['features','entitlements','abilitys','abilities','benefits','items','grants','privileges'].forEach(function(k){
    var arr=o[k]; if(Array.isArray(arr)){ arr.forEach(function(f){ if(!f||typeof f!=='object')return;
      if('enabled' in f) f.enabled=true; if('value' in f&&typeof f.value==='boolean') f.value=true; if('isEnabled' in f) f.isEnabled=true;
      if('maxBitrate' in f&&typeof f.maxBitrate==='number') f.maxBitrate=Math.max(f.maxBitrate,100000);
      if('maxFps' in f&&typeof f.maxFps==='number') f.maxFps=Math.max(f.maxFps,144);
      if('quota' in f&&typeof f.quota==='number') f.quota=999999;
      if('limit' in f&&typeof f.limit==='number') f.limit=999999;
      if('expireAt' in f&&typeof f.expireAt==='number') f.expireAt=farFuture();
      mutate(f);
    });}
  });
}
function walk(node,depth){ if(depth>6||!node||typeof node!=='object')return; if(Array.isArray(node)){node.forEach(function(x){walk(x,depth+1);});return;} mutate(node); Object.keys(node).forEach(function(k){var v=node[k]; if(v&&typeof v==='object')walk(v,depth+1);}); }

try {
  var url=$request.url||''; var m=url.match(/^https?:\/\/([^\/]+)/); var host=m?m[1].split(':')[0]:'';
  var isMemberApi=/\/api\/v1\/member\//.test(url)||/\/api\/v1\/user\//.test(url);
  if(!ALLOW_HOST.test(host)||!isMemberApi){ $done({}); }
  else {
    var raw=($response&&$response.body)||''; var headers=($response&&$response.headers)||{};
    console.log('[UU-PRO] '+($request.method||'GET')+' '+url+' len='+raw.length);
    console.log('[UU-PRO] HEADERS='+redact(JSON.stringify(headers)));
    var obj; var ok=false;
    try{ obj=JSON.parse(raw); ok=true; }catch(e){ console.log('[UU-PRO] 非JSON,放行: '+e); $done({}); }
    if(ok){
      console.log('[UU-PRO] orig='+redact(raw.slice(0,2500)));
      walk(obj,0);
      var out=JSON.stringify(obj);
      // 剥离签名相关响应头
      var removed=[]; var nh={};
      Object.keys(headers).forEach(function(k){ if(/sign|sig/i.test(k)){ removed.push(k); } else { nh[k]=headers[k]; } });
      console.log('[UU-PRO] stripSigHeaders='+JSON.stringify(removed));
      console.log('[UU-PRO] forged='+out.slice(0,2500));
      $done({ body: out, headers: nh });
    }
  }
} catch(e){ console.log('[UU-PRO] err '+e); $done({}); }
