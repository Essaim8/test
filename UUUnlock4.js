// UUUnlock4.js —— UU远程(iOS) 权益：把服务器 1003(无效签名) 直接换成合成的 code:0 全权益响应
// 仅命中 /api/v1/member/entitlements。响应无签名头, 客户端直接 decode。
// 兼容两种真实形态: 若服务器返回 code:0 真数据 -> 就地改写; 若返回错误(如1003) -> 用合成全权益响应替换。
'use strict';
var ALLOW_HOST = /(^|\.)nrd\.nie\.163\.com$/;
var TARGET = '/api/v1/member/entitlements';
var BF = 4102444800; // 2099
var FEATURES = ['custom_bitrate','fps_144','fps_90','fps_super_screen','screen_super','screen_hdr','screen_chroma','screen_privacy','screen_privacy_enhanced','multi_screen','quality_high','quality_normal','mouse_cursor','device_gamepad','device_mouse','device_keyboard','virtual_mouse','smart_mouse','remote_clipboard_v5','file_trans_v4','annotation_v2','hdr','super_screen','screen_virtual','screen_zoomscale'];
function feat(name){
  return { feature:name, key:name, name:name,
    enabled:true, isEnabled:true, value:true, isValid:true, status:1,
    grantType:2, grant_type:2, level:9,
    maxBitrate:100000, maxFps:144, bitrate:100000, fps:144,
    expireAt:BF, expire_at:BF, expiredAt:BF,
    startTime:1600000000, endTime:BF, duration:0, trialDays:0 };
}
function synthData(){
  var core = {
    memberType:2, member_type:2, vip:true, isVip:true, isMember:true, isValid:true,
    level:9, status:1, trialDays:0,
    expireAt:BF, expire_at:BF, expiredAt:BF,
    period:{ startTime:1600000000, endTime:BF, startAt:1600000000, endAt:BF, expireAt:BF, expire_at:BF, duration:0 },
    features:FEATURES.map(feat),
    entitlements:FEATURES.map(feat),
    items:FEATURES.map(feat),
    list:FEATURES.map(feat)
  };
  var data = JSON.parse(JSON.stringify(core));
  data.payload = JSON.parse(JSON.stringify(core)); // Wrapper 可能读 payload
  return data;
}
function mutate(o){
  if (!o||typeof o!=='object') return;
  ['isVip','isVIP','vip','isMember','isMemberVip','isValid','premium','paid'].forEach(function(k){ if(k in o&&typeof o[k]==='boolean') o[k]=true; });
  ['memberType','member_type','vipType','vipLevel','memberLevel','memberStatus','level','status','type'].forEach(function(k){ if(k in o&&typeof o[k]==='number') o[k]=Math.max(o[k],2); });
  ['expireAt','expire_at','expiredAt','endTime','endAt','periodEnd','expireTimestamp'].forEach(function(k){ if(k in o){ if(typeof o[k]==='number')o[k]=BF; else if(typeof o[k]==='string'&&/\d/.test(o[k]))o[k]='2099-12-31 23:59:59'; } });
  ['features','entitlements','abilitys','abilities','benefits','items','list','grants','privileges'].forEach(function(k){ var a=o[k]; if(Array.isArray(a)){ a.forEach(function(f){ if(!f||typeof f!=='object')return;
    if('enabled' in f)f.enabled=true; if('isEnabled' in f)f.isEnabled=true; if('value' in f&&typeof f.value==='boolean')f.value=true; if('isValid' in f)f.isValid=true;
    if('maxBitrate' in f&&typeof f.maxBitrate==='number')f.maxBitrate=Math.max(f.maxBitrate,100000);
    if('maxFps' in f&&typeof f.maxFps==='number')f.maxFps=Math.max(f.maxFps,144);
    if('grantType' in f&&typeof f.grantType==='number')f.grantType=Math.max(f.grantType,2);
    mutate(f);
  }); } });
}
function walk(n,d){ if(d>6||!n||typeof n!=='object')return; if(Array.isArray(n)){n.forEach(function(x){walk(x,d+1);});return;} mutate(n); Object.keys(n).forEach(function(k){var v=n[k]; if(v&&typeof v==='object')walk(v,d+1);}); }

try {
  var url=$request.url||''; var m=url.match(/^https?:\/\/([^\/]+)/); var host=m?m[1].split(':')[0]:'';
  if(!ALLOW_HOST.test(host)||url.indexOf(TARGET)<0){ $done({}); }
  else {
    var raw=($response&&$response.body)||''; var headers=($response&&$response.headers)||{};
    console.log('[UU4] '+($request.method||'GET')+' '+url+' len='+raw.length+' HEADERS='+JSON.stringify(headers));
    var obj=null,parsed=false;
    try{ obj=JSON.parse(raw); parsed=true; }catch(e){ console.log('[UU4] 非JSON: '+e); }
    var out;
    var needSynth = (!parsed) || !obj || obj.code !== 0 || !obj.data || (typeof obj.data==='object' && Object.keys(obj.data).length===0) || !obj.data.memberType && !obj.data.features && true;
    // 简化: 若 code!=0 或 data 空 -> 合成; 否则就地改写
    if (parsed && obj && obj.code === 0 && obj.data && Object.keys(obj.data).length>0) {
      walk(obj,0); out=JSON.stringify(obj); console.log('[UU4] 就地改写');
    } else {
      out=JSON.stringify({ code:0, msg:'ok', data: synthData() }); console.log('[UU4] 合成全权益响应(code:0)');
    }
    var removed=[],nh={};
    Object.keys(headers).forEach(function(k){ if(/sign|sig|content-length|content-encoding/i.test(k))removed.push(k); else nh[k]=headers[k]; });
    console.log('[UU4] strip='+JSON.stringify(removed)+' outLen='+out.length);
    $done({ body: out, headers: nh });
  }
} catch(e){ console.log('[UU4] err '+e); $done({}); }
