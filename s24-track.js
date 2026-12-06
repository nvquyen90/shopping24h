/* shopping24h - đo lượt bấm link liên kết và tương tác chính (GA4)
   - Chỉ gửi dữ liệu sau khi khách bấm "Đồng ý" cookie (gtag chỉ tồn tại khi đã đồng ý).
   - Mở trang với ?s24debug=1 để xem sự kiện trong Console (F12). */
(function () {
  'use strict';
  var DEBUG = /[?&]s24debug=1/.test(location.search);
  var queue = [];
  var timer = null;

  var PLATFORMS = [
    ['shopee', 'Shopee'], ['shp.ee', 'Shopee'],
    ['lazada', 'Lazada'], ['lzd.co', 'Lazada'],
    ['tiktok', 'TikTok Shop']
  ];

  function consentDeclined() {
    try { return localStorage.getItem('cookieConsent') === 'no'; } catch (e) { return false; }
  }

  function cut(s, n) {
    s = (s || '').replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }

  function flush() {
    if (!window.gtag) return;
    while (queue.length) {
      var ev = queue.shift();
      window.gtag('event', ev[0], ev[1]);
    }
    if (timer) { clearInterval(timer); timer = null; }
  }

  function send(name, params) {
    if (consentDeclined()) return;
    params = params || {};
    params.page_path = location.pathname;
    params.transport_type = 'beacon';
    if (DEBUG && window.console) console.log('[s24-track]', name, params);
    if (window.gtag) {
      window.gtag('event', name, params);
    } else if (queue.length < 20) {
      queue.push([name, params]);
      if (!timer) timer = setInterval(flush, 1500);
    }
  }

  function platformOf(a) {
    var text = (a.textContent || '').toLowerCase();
    var host = (a.hostname || '').toLowerCase();
    for (var i = 0; i < PLATFORMS.length; i++) {
      if (text.indexOf(PLATFORMS[i][0]) > -1 || host.indexOf(PLATFORMS[i][0]) > -1) return PLATFORMS[i][1];
    }
    return 'Đối tác khác';
  }

  function isAffiliate(a) {
    if (!a || !a.href) return false;
    var rel = (a.getAttribute('rel') || '').toLowerCase();
    if (rel.indexOf('sponsored') > -1) return true;
    if (a.hostname && a.hostname !== location.hostname) {
      var host = a.hostname.toLowerCase();
      for (var i = 0; i < PLATFORMS.length; i++) {
        if (host.indexOf(PLATFORMS[i][0]) > -1) return true;
      }
    }
    return false;
  }

  function productOf(a) {
    var box = a.closest('.pcard, .card, .product, tr, li, .xs-subcard, article');
    if (!box) return '';
    if (box.tagName === 'TR') {
      var cells = box.querySelectorAll('td');
      if (cells.length > 1) return cut(cells[1].textContent, 60) + ' (' + cut(cells[0].textContent, 30) + ')';
    }
    var t = box.querySelector('h3, h4, h2, strong');
    return cut(t ? t.textContent : '', 80);
  }

  function placementOf(a) {
    if (a.closest('table')) return 'bang_so_sanh';
    if (a.closest('.pcard, .card, .product')) return 'the_san_pham';
    if (a.closest('article, .article, .post')) return 'trong_bai';
    return 'khac';
  }

  function onClick(e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (a) {
      if (isAffiliate(a)) {
        send('affiliate_click', {
          platform: platformOf(a),
          link_domain: a.hostname,
          link_url: cut(a.href, 100),
          link_text: cut(a.textContent, 40),
          product_name: productOf(a),
          placement: placementOf(a),
          page_title: cut(document.title, 100)
        });
        return;
      }
      var txt = (a.textContent || '').toLowerCase();
      if (txt.indexOf('xem review') > -1 || txt.indexOf('xem chi tiết') > -1) {
        send('review_click', {
          link_text: cut(a.textContent, 40),
          destination: cut(a.getAttribute('href') || '', 100),
          product_name: productOf(a)
        });
        return;
      }
    }
    var f = e.target && e.target.closest ? e.target.closest('.filter-btn') : null;
    if (f) {
      send('filter_use', { filter_label: cut(f.textContent, 40) });
    }
  }

  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', onClick, true);

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (form && form.classList && form.classList.contains('newsletter-form')) {
      send('generate_lead', { method: 'newsletter' });
    }
  }, true);

  var searchTimer = null;
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el || el.id !== 'siteSearch') return;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      var q = (el.value || '').trim();
      if (q.length >= 2) send('search', { search_term: cut(q, 60) });
    }, 900);
  }, true);
})();
