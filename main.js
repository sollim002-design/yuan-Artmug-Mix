(function () {
  'use strict';
  var root = document.getElementById('yuan-mix-v4');
  if (!root || root.__yuanReady) return;
  root.__yuanReady = true;
  root.addEventListener('click', function (event) {
    const link = event.target.closest('a[href="#yuan-mix-v4-refund-policy"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const policy = document.getElementById('yuan-mix-v4-refund-policy');
    if (policy) policy.open = true;
  });
  /* 실제 음원 및 유튜브 링크는 이 CONFIG에 추가하세요. */
  var CONFIG = {"sampleAudio": ["", "", "", ""], "youtube": []};
  function el(key) { return root.querySelector('#yuan-mix-v4-' + key); }
  function value(key) { var node = el(key); return node ? (node.value || '').trim() : ''; }
  function safeURL(raw) {
    try { var u = new URL(raw); return u.protocol === 'https:' || u.protocol === 'http:' ? u : null; }
    catch (_) { return null; }
  }
  CONFIG.sampleAudio.forEach(function (url, i) {
    var host = el('audio-' + i);
    if (!host || !safeURL(url)) return;
    var audio = document.createElement('audio');
    audio.controls = true; audio.preload = 'none'; audio.src = url;
    audio.style.cssText = 'display:block;width:100%;height:42px;';
    audio.setAttribute('aria-label', '작업 샘플 ' + (i + 1));
    host.replaceChildren(audio);
  });
  function youtubeID(raw) {
    var u = safeURL(raw); if (!u) return null;
    var host = u.hostname.toLowerCase().replace(/^www[.]/, '');
    var id = '';
    if (host === 'youtu.be') id = u.pathname.split('/')[1];
    else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
      else if (['shorts','embed','live'].indexOf(u.pathname.split('/')[1]) !== -1) id = u.pathname.split('/')[2];
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  }
  var carousel = el('carousel');
  var videos = CONFIG.youtube.map(function (item) { return {title:item.title || '작업 영상', id:youtubeID(item.url)}; }).filter(function (item) { return item.id; });
  if (videos.length) {
    carousel.replaceChildren();
    videos.forEach(function (item, i) {
      var slide = document.createElement('div');
      slide.setAttribute('role','group'); slide.setAttribute('aria-label','포트폴리오 ' + (i+1) + ' / ' + videos.length);
      slide.style.cssText='flex:0 0 100%;min-width:0;scroll-snap-align:start;box-sizing:border-box;padding:2px;';
      var wrap=document.createElement('div'); wrap.style.cssText='position:relative;aspect-ratio:16/9;overflow:hidden;border-radius:16px;background:#F2E2E6;';
      var frame=document.createElement('iframe'); frame.src='https://www.youtube-nocookie.com/embed/'+item.id;
      frame.title=item.title; frame.loading='lazy'; frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.setAttribute('allow','accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      frame.setAttribute('allowfullscreen',''); frame.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;';
      wrap.appendChild(frame); slide.appendChild(wrap);
      var title=document.createElement('p');title.textContent=item.title;title.style.cssText='font-weight:700;margin:10px 3px 0;font-size:14px;';
      slide.appendChild(title);carousel.appendChild(slide);
    });
  }
  var position = 0;
  function updateCarousel() {
    var count=carousel.children.length;
    position=Math.max(0,Math.min(count-1,Math.round(carousel.scrollLeft / Math.max(1,carousel.clientWidth))));
    el('position').textContent=(position+1)+' / '+count;
    [['prev',position===0],['next',position>=count-1]].forEach(function (pair) {
      var button=el(pair[0]);button.disabled=pair[1];button.style.opacity=pair[1]?'0.4':'1';button.style.cursor=pair[1]?'default':'pointer';
    });
  }
  function moveCarousel(delta) {
    var next=Math.max(0,Math.min(carousel.children.length-1,position+delta));
    carousel.scrollTo({left:next*carousel.clientWidth,behavior:window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  el('prev').addEventListener('click',function(){moveCarousel(-1);});
  el('next').addEventListener('click',function(){moveCarousel(1);});
  carousel.addEventListener('keydown',function(event){
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();moveCarousel(event.key==='ArrowRight'?1:-1);}
  });
  var framePending=false;
  carousel.addEventListener('scroll',function(){if(framePending)return;framePending=true;window.requestAnimationFrame(function(){updateCarousel();framePending=false;});},{passive:true});
  if(window.ResizeObserver){new ResizeObserver(updateCarousel).observe(carousel);}
  updateCarousel();
  function message() {
    var empty='미정';
    var notes=(el('notes').innerText || '').trim();
    var line=String.fromCharCode(10);
    return [
      ['[유안 믹스 신청서]'],
      ['① 의뢰 상품','분량: '+(value('length')||empty),'작업 종류: '+(value('service')||empty)],
      ['② 작업 구간',(value('start')||empty)+' ~ '+(value('end')||empty)],
      ['③ 추가 옵션 · 이용 범위','추가 옵션: '+(value('options')||'없음'),'이용 범위: '+(value('scope')||empty)],
      ['④ 원곡 링크',value('original')||empty],
      ['⑤ 참고곡·레퍼런스 링크',value('reference')||'없음'],
      ['⑥ 업로드 예정 유튜브 채널 링크',value('channel')||'없음'],
      ['⑦ 업로드 예정일',value('date')||empty],
      ['⑧ 추가 요청 사항',notes||'없음'], ['⑨ 환불 규정 동의','환불 규정을 읽었으며 이에 동의하십니까?',value('refund-consent')||'미입력']
    ].map(function(lines){return lines.join(line);}).join(line+line);
  }
  function updateOutput(){el('output').textContent=message();el('copy-status').textContent='';el('refund-consent').removeAttribute('aria-invalid');el('channel').removeAttribute('aria-invalid');}
  el('fields').addEventListener('input',updateOutput);
  el('fields').addEventListener('change',updateOutput);
  updateOutput();
  function validate(){ if(value('refund-consent')!=='동의합니다.'){ el('refund-consent').setAttribute('aria-invalid','true');el('copy-status').textContent='환불 규정을 확인한 뒤 동의하시면 “동의합니다.”를 마침표까지 직접 입력해 주세요.';el('refund-consent').focus();return false;} 
    var channel=value('channel'); if(channel){ var channelURL=safeURL(channel); var channelHost=channelURL?channelURL.hostname.toLowerCase():''; if(['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].indexOf(channelHost)===-1){ el('channel').setAttribute('aria-invalid','true');el('copy-status').textContent='업로드 채널은 https://로 시작하는 유튜브 링크만 입력해 주세요. 다른 SNS 링크나 아이디는 받을 수 없어요. 유튜브 채널이 없다면 비워 주세요.';el('channel').focus();return false;} } var controls=el('fields').querySelectorAll('input,select');
    var hasValue=(el('notes').innerText || '').trim().length>0;
    for(var i=0;i<controls.length;i++){
      if(controls[i]!==el('refund-consent') && (controls[i].value || '').trim())hasValue=true;
    }
    if(!hasValue){
      el('copy-status').textContent='신청 내용을 먼저 적어 주세요. 아직 정하지 못한 항목은 비워 두셔도 돼요.';el('length').focus();return false;
    }
    return true;
  }
  function selectOutput(){
    var output=el('output');output.closest('details').open=true;output.focus();
    var selection=window.getSelection();var range=document.createRange();range.selectNodeContents(output);selection.removeAllRanges();selection.addRange(range);
  }
  function fallbackCopy(text){
    var buffer=document.createElement('div');buffer.contentEditable='true';buffer.tabIndex=-1;
    buffer.setAttribute('aria-hidden','true');buffer.style.cssText='position:fixed;left:-10000px;top:0;white-space:pre-wrap;';buffer.textContent=text;
    root.appendChild(buffer);buffer.focus();var selection=window.getSelection();var range=document.createRange();range.selectNodeContents(buffer);selection.removeAllRanges();selection.addRange(range);
    var ok=false;try{ok=document.execCommand('copy');}catch(_){}buffer.remove();selection.removeAllRanges();return ok;
  }
  el('copy').addEventListener('click',async function(){
    if(!validate())return;
    var text=message();var copied=false;el('output').textContent=text;
    try{if(navigator.clipboard && navigator.clipboard.writeText){await navigator.clipboard.writeText(text);copied=true;}}catch(_){}
    if(!copied)copied=fallbackCopy(text);
    if(copied){el('copy-status').textContent='복사했어요! 아트머그 문의하기에 붙여 넣어 주세요.';el('copy').focus();}
    else{selectOutput();el('copy-status').textContent='자동 복사가 지원되지 않아 내용을 선택해 두었어요. Ctrl+C 또는 ⌘C로 복사해 주세요.';}
  });})();

(function connectArtmugFrame() {
  if (window.parent === window || !document.referrer) return;
  const origin = new URL(document.referrer).origin;
  if (!['https://artmug.kr', 'https://www.artmug.kr', 'https://m.artmug.kr'].includes(origin)) return;
  const content = document.getElementById('yuan-mix-v4');
  function reportHeight() {
    window.parent.postMessage({ type: 'yuan-mix-height', height: Math.ceil(content.getBoundingClientRect().height) }, origin);
  }
  if ('ResizeObserver' in window) new ResizeObserver(reportHeight).observe(content);
  window.addEventListener('load', reportHeight);
  window.addEventListener('resize', reportHeight);
  window.addEventListener('message', function (event) {
    if (event.origin === origin && event.source === window.parent && event.data === 'yuan-mix-measure') reportHeight();
  });
  reportHeight();
  content.addEventListener('click', function (event) {
    const link = event.target.closest('a[href="#yuan-mix-v4-request"], a[href="#yuan-mix-calculator"], a[href="#yuan-mix-v4-refund-policy"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const section = document.getElementById(link.getAttribute('href').slice(1));
    if (!section) return;
    event.preventDefault();
    window.parent.postMessage({ type: 'yuan-mix-scroll', offset: Math.round(section.getBoundingClientRect().top + window.scrollY) }, origin);
  });
})();
