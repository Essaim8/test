// UURemoteDiag.js —— UU远程(iOS) 会员权益 只读诊断
// 作用: 只打印 /api/v1/member/* 的真实响应(打码敏感字段), 不改动任何数据($done({}))
// 用于确定: 响应是否明文 JSON、会员字段结构、是否存在响应签名(验签)头。
// 依赖: Loon http-response, requires-body=true, 已 MITM api*.nrd.nie.163.com
'use strict';
function redact(s){
  return String(s||'')
    .replace(/(token|secret|password|signature|ticket|authorization|cookie|session)(["']?\s*[:=]\s*)([^,"'}\s]{4,})/gi,
             function(m,a,b,c){ return a+b+c.slice(0,2)+'***'; });
}
try {
  var url = $request.url || '';
  var m = url.match(/^https?:\/\/([^\/]+)/);
  var host = m ? m[1].split(':')[0] : '';
  var allowHost = /(^|\.)nrd\.nie\.163\.com$/.test(host) || /(^|\.)nie\.163\.com$/.test(host);
  var isMemberApi = /\/api\/v1\/member\//.test(url);
  if (!allowHost || !isMemberApi) {
    $done({}); // 非目标: 原样放行
  } else {
    var body = ($response && $response.body) || '';
    var hdr = ($response && $response.headers) || {};
    console.log('[UU-DIAG] ' + ($request.method || 'GET') + ' ' + url);
    console.log('[UU-DIAG] status=' + (($response && $response.status) || '') + ' len=' + body.length);
    console.log('[UU-DIAG] headers=' + redact(JSON.stringify(hdr)));
    console.log('[UU-DIAG] body=' + redact(body.slice(0, 4000)));
    $done({}); // 只读, 不改
  }
} catch (e) {
  console.log('[UU-DIAG] err ' + e);
  $done({});
}
