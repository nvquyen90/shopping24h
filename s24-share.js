/* shopping24h - thanh chia sẻ bài viết (Web Share, Facebook, sao chép liên kết) */
(function () {
  'use strict';
  var h = document.querySelector('main h1') || document.querySelector('h1');
  if (!h || document.querySelector('.s24-share')) return;
  var url = (document.querySelector('link[rel="canonical"]') || {}).href || location.href.split('#')[0];
  var title = document.title;
  var st = document.createElement('style');
  st.textContent = '.s24-share{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px 0 18px}' +
    '.s24-share span{font-size:.9rem;color:#64748b;margin-right:2px}' +
    '.s24-share a,.s24-share button{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:999px;border:1px solid #e2e8f0;background:#fff;color:#0f172a;font:600 .88rem/1.2 inherit;cursor:pointer;text-decoration:none}' +
    '.s24-share a:hover,.s24-share button:hover{border-color:#f26b3a;color:#c2410c}';
  document.head.appendChild(st);
  function track(method) {
    try { if (window.gtag) window.gtag('event', 'share', { method: method, content_type: 'article', item_id: location.pathname, transport_type: 'beacon' }); } catch (e) {}
  }
  var bar = document.createElement('div'); bar.className = 's24-share';
  bar.innerHTML = '<span>Chia sẻ:</span>';
  if (navigator.share) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Gửi cho bạn bè (Zalo, Messenger...)';
    b.addEventListener('click', function () { track('native'); navigator.share({ title: title, url: url }).catch(function () {}); });
    bar.appendChild(b);
  }
  var fb = document.createElement('a'); fb.textContent = 'Facebook'; fb.target = '_blank'; fb.rel = 'noopener nofollow';
  fb.href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
  fb.addEventListener('click', function () { track('facebook'); }); bar.appendChild(fb);
  var cp = document.createElement('button'); cp.type = 'button'; cp.textContent = 'Sao chép liên kết';
  cp.addEventListener('click', function () {
    track('copy_link');
    var done = function () { cp.textContent = 'Đã sao chép'; setTimeout(function () { cp.textContent = 'Sao chép liên kết'; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(done, done); }
    else { var t = document.createElement('textarea'); t.value = url; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(t); done(); }
  });
  bar.appendChild(cp);
  var anchor = document.querySelector('main .byline') || h;
  anchor.parentNode.insertBefore(bar, anchor.nextSibling);
})();
