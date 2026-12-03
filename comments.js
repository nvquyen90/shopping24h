(function(){
  var API = 'https://shopping24h-comments.nguyenthanhquyenbn1989.workers.dev';
  var PAGE = (location.pathname.split('/').pop() || 'index.html');
  var list = document.getElementById('cmtList');
  var form = document.getElementById('cmtForm');
  var msg = document.getElementById('cmtMsg');
  if (!list || !form) return;

  var LOCAL_KEY = 's24h_cmt_' + PAGE;
  var RATE_KEY = 's24h_rate_' + PAGE;
  var USER_RATE_KEY = 's24h_user_rates_' + PAGE;
  var NAME_KEY = 's24h_reviewer_name';
  var selectedRatingStars = 0;

  function esc(s){
    var d = document.createElement('div');
    d.textContent = String(s == null ? '' : s);
    return d.innerHTML;
  }
  function normNameKey(n){
    return String(n || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function fmt(d){
    var dt = new Date(d || Date.now());
    return isNaN(dt.getTime()) ? new Date().toLocaleDateString('vi-VN') : dt.toLocaleDateString('vi-VN');
  }
  function getReviewerName(){
    var cmtNameEl = form.querySelector('[name="name"]');
    var rateNameEl = document.getElementById('rateNameInput');
    var v1 = cmtNameEl ? cmtNameEl.value.trim() : '';
    var v2 = rateNameEl ? rateNameEl.value.trim() : '';
    return v1 || v2 || '';
  }
  function syncReviewerName(val, sourceEl){
    var clean = String(val || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    var cmtNameEl = form.querySelector('[name="name"]');
    var rateNameEl = document.getElementById('rateNameInput');
    if (cmtNameEl && cmtNameEl !== sourceEl && cmtNameEl.value !== val) {
      cmtNameEl.value = val;
    }
    if (rateNameEl && rateNameEl !== sourceEl && rateNameEl.value !== val) {
      rateNameEl.value = val;
    }
    if (clean) {
      try { localStorage.setItem(NAME_KEY, clean); } catch(e){}
    }
  }
  function focusNameField(preferRateBox){
    var rateNameEl = document.getElementById('rateNameInput');
    var cmtNameEl = form.querySelector('[name="name"]');
    var target = (preferRateBox && rateNameEl) ? rateNameEl : (cmtNameEl || rateNameEl);
    if (target) {
      target.focus({ preventScroll: false });
    }
  }
  function loadUserRateMap(){
    try { return JSON.parse(localStorage.getItem(USER_RATE_KEY) || '{}') || {}; } catch(e){ return {}; }
  }
  function saveUserRateMap(name, stars){
    var s = Number(stars);
    if (!(s >= 1 && s <= 5)) return;
    var k = normNameKey(name);
    if (!k) return;
    try {
      var map = loadUserRateMap();
      map[k] = Math.round(s);
      localStorage.setItem(USER_RATE_KEY, JSON.stringify(map));
    } catch(e){}
  }
  function resolveItemStars(item){
    var rawVal = item && (item.stars != null ? item.stars : (item.rating != null ? item.rating : (item.star != null ? item.star : (item.score != null ? item.score : 0))));
    var direct = Number(rawVal);
    if (direct >= 1 && direct <= 5) return Math.round(direct);
    var map = loadUserRateMap();
    var k = normNameKey(item && item.name);
    if (k && Number(map[k]) >= 1 && Number(map[k]) <= 5) return Math.round(Number(map[k]));
    return 0;
  }
  function renderCommentStarBadge(stars){
    var s = Number(stars) || 0;
    if (!(s >= 1 && s <= 5)) return '';
    var filled = '';
    var empty = '';
    for (var i = 1; i <= 5; i++) {
      if (i <= s) filled += '★';
      else empty += '★';
    }
    return '<span class="cmt-user-stars" title="' + s + ' / 5 sao" aria-label="' + s + ' trên 5 sao">' +
      '<span class="cmt-stars-on">' + filled + '</span>' +
      (empty ? '<span class="cmt-stars-off">' + empty + '</span>' : '') +
      '<span class="cmt-stars-num">' + s + ' sao</span>' +
    '</span>';
  }
  function buildCommentItemHtml(i){
    var st = resolveItemStars(i);
    return '<div class="cmt-item">' +
      '<div class="cmt-head">' +
        '<div class="cmt-author-wrap">' +
          '<strong class="cmt-author">' + esc(i.name) + '</strong>' +
          renderCommentStarBadge(st) +
        '</div>' +
        '<span class="cmt-date">' + fmt(i.date) + '</span>' +
      '</div>' +
      '<p class="cmt-body">' + esc(i.text || '') + '</p>' +
    '</div>';
  }
  function loadLocalComments(){
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); } catch(e){ return []; }
  }
  function saveLocalComment(item){
    try {
      var arr = loadLocalComments();
      arr.unshift(item);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(arr.slice(0, 50)));
    } catch(e){}
  }
  function normalizeRate(raw){
    if (!raw || typeof raw !== 'object') return { sum: 0, count: 0, avg: 0, breakdown: { 1:0, 2:0, 3:0, 4:0, 5:0 } };
    var bd = raw.breakdown || {};
    var b1 = Number(bd['1'] || bd[1] || 0);
    var b2 = Number(bd['2'] || bd[2] || 0);
    var b3 = Number(bd['3'] || bd[3] || 0);
    var b4 = Number(bd['4'] || bd[4] || 0);
    var b5 = Number(bd['5'] || bd[5] || 0);
    var bdSum = b1*1 + b2*2 + b3*3 + b4*4 + b5*5;
    var bdCount = b1 + b2 + b3 + b4 + b5;
    var count = Number(raw.count || bdCount || 0);
    var sum = Number(raw.sum || bdSum || 0);
    if (bdCount === 0 && count > 0) {
      var avgNum = Number(raw.avg || (sum / count) || 5);
      b5 = Math.max(0, Math.round(count * Math.max(0, Math.min(1, (avgNum - 1) / 4))));
      b4 = Math.max(0, count - b5);
      sum = sum || (avgNum * count);
    }
    var avgVal = count > 0 ? (sum / count) : 0;
    return {
      sum: sum,
      count: count,
      avg: Number(avgVal.toFixed(1)),
      avgLabel: count > 0 ? avgVal.toFixed(1).replace(/\.0$/, '') : '0',
      breakdown: { 1: b1, 2: b2, 3: b3, 4: b4, 5: b5 }
    };
  }
  function loadLocalRate(){
    try { return JSON.parse(localStorage.getItem(RATE_KEY) || 'null'); } catch(e){ return null; }
  }
  function saveLocalRate(stars){
    try {
      var cur = loadLocalRate() || { sum: 0, count: 0, breakdown: { 1:0, 2:0, 3:0, 4:0, 5:0 } };
      var bd = cur.breakdown || { 1:0, 2:0, 3:0, 4:0, 5:0 };
      bd[stars] = (Number(bd[stars]) || 0) + 1;
      cur.breakdown = bd;
      cur.sum = (Number(cur.sum) || 0) + stars;
      cur.count = (Number(cur.count) || 0) + 1;
      localStorage.setItem(RATE_KEY, JSON.stringify(cur));
      return cur;
    } catch(e){
      return { sum: stars, count: 1, breakdown: { 1: stars===1?1:0, 2: stars===2?1:0, 3: stars===3?1:0, 4: stars===4?1:0, 5: stars===5?1:0 } };
    }
  }
  function starsHtml(avg){
    var out = '<span class="rate-visual-stars" aria-hidden="true">';
    for (var i = 1; i <= 5; i++) {
      var pct = Math.max(0, Math.min(100, (avg - (i - 1)) * 100));
      out += '<span class="s24h-star">★<span class="s24h-star-fill" style="width:' + pct.toFixed(1) + '%">★</span></span>';
    }
    out += '</span>';
    return out;
  }
  function renderItems(items){
    var arr = Array.isArray(items) ? items : [];
    if (!arr.length) {
      list.innerHTML = '<p class="cmt-empty">Chưa có bình luận nào. Hãy là người đầu tiên!</p>';
      return;
    }
    list.innerHTML = arr.map(buildCommentItemHtml).join('');
  }
  function renderRating(raw){
    var r = normalizeRate(raw);
    var scoreEl = document.getElementById('ratingAvgBig');
    var starsEl = document.getElementById('ratingStarsVisual');
    var infoEl = document.getElementById('ratingInfo');
    var barsEl = document.getElementById('ratingBreakdown');

    if (r.count > 0) {
      if (scoreEl) scoreEl.textContent = r.avgLabel;
      if (starsEl) starsEl.innerHTML = starsHtml(r.avg);
      if (infoEl) infoEl.textContent = r.avgLabel + '/5 sao · ' + r.count + ' lượt đánh giá';
    } else {
      if (scoreEl) scoreEl.textContent = '0';
      if (starsEl) starsEl.innerHTML = starsHtml(0);
      if (infoEl) infoEl.textContent = 'Chưa có đánh giá. Hãy điền tên và chọn sao để đánh giá đầu tiên!';
    }

    if (barsEl) {
      var htmlBars = '';
      for (var s = 5; s >= 1; s--) {
        var cnt = r.breakdown[s] || 0;
        var pct = r.count > 0 ? Math.round((cnt / r.count) * 100) : 0;
        htmlBars += '<div class="rate-bar-row">' +
          '<span>' + s + ' sao</span>' +
          '<div class="rate-bar-track"><div class="rate-bar-fill" style="width:' + pct + '%"></div></div>' +
          '<span>' + cnt + '</span>' +
        '</div>';
      }
      barsEl.innerHTML = htmlBars;
    }
  }
  function setMsg(el, text, ok){
    if (el) {
      el.textContent = text;
      el.className = 'cmt-msg ' + (ok ? 'ok' : 'err');
    }
  }
  function appendCommentToList(item){
    var empty = list.querySelector('.cmt-empty');
    if (empty) list.innerHTML = '';
    list.insertAdjacentHTML('afterbegin', buildCommentItemHtml(item));
  }

  var cmtNameInput = form.querySelector('[name="name"]');
  var rateNameInput = document.getElementById('rateNameInput');
  if (cmtNameInput) {
    cmtNameInput.required = true;
    cmtNameInput.setAttribute('aria-required', 'true');
  }
  if (rateNameInput) {
    rateNameInput.required = true;
    rateNameInput.setAttribute('aria-required', 'true');
  }
  try {
    var savedName = (localStorage.getItem(NAME_KEY) || '').trim();
    if (savedName) {
      if (cmtNameInput && !cmtNameInput.value) cmtNameInput.value = savedName;
      if (rateNameInput && !rateNameInput.value) rateNameInput.value = savedName;
      var uMap = loadUserRateMap();
      var prevS = Number(uMap[normNameKey(savedName)] || 0);
      if (prevS >= 1 && prevS <= 5) {
        selectedRatingStars = Math.round(prevS);
        document.querySelectorAll('.rate-star').forEach(function(b){
          b.classList.toggle('on', Number(b.getAttribute('data-v')) <= selectedRatingStars);
        });
      }
    }
  } catch(e){}

  if (cmtNameInput) {
    cmtNameInput.addEventListener('input', function(){
      syncReviewerName(cmtNameInput.value, cmtNameInput);
    });
  }
  if (rateNameInput) {
    rateNameInput.addEventListener('input', function(){
      syncReviewerName(rateNameInput.value, rateNameInput);
    });
  }

  fetch(API + '/api/data?page=' + encodeURIComponent(PAGE), { cache: 'no-store' })
    .then(function(r){
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function(d){
      var remoteList = Array.isArray(d.comments) ? d.comments : [];
      var localList = loadLocalComments();
      var merged = remoteList.slice();
      localList.forEach(function(lc){
        var exists = merged.some(function(rc){ return rc.text === lc.text && rc.name === lc.name; });
        if (!exists) merged.unshift(lc);
      });
      renderItems(merged);
      renderRating(d.rating && d.rating.count ? d.rating : loadLocalRate());
    })
    .catch(function(){
      var localList = loadLocalComments();
      renderItems(localList);
      renderRating(loadLocalRate());
    });

  form.addEventListener('submit', function(e){
    e.preventDefault();
    var textInput = form.querySelector('[name="text"]');
    var submitBtn = form.querySelector('button[type="submit"]');
    var rawName = getReviewerName();
    var name = rawName.replace(/\s+/g, ' ').trim();
    var text = textInput ? textInput.value.trim() : '';

    if (!name) {
      setMsg(msg, 'Bắt buộc phải nhập tên trước khi gửi bình luận.', false);
      focusNameField(false);
      return;
    }
    if (name.length < 2) {
      setMsg(msg, 'Vui lòng nhập tên hợp lệ (ít nhất 2 ký tự).', false);
      focusNameField(false);
      return;
    }
    if (!text) {
      setMsg(msg, 'Vui lòng nhập nội dung bình luận.', false);
      if (textInput) textInput.focus();
      return;
    }

    syncReviewerName(name, null);
    var map = loadUserRateMap();
    var attachedStars = selectedRatingStars || Number(map[normNameKey(name)] || 0) || 0;
    if (attachedStars >= 1 && attachedStars <= 5) {
      saveUserRateMap(name, attachedStars);
    }

    if (submitBtn) submitBtn.disabled = true;
    setMsg(msg, 'Đang gửi...', true);

    var fallbackItem = {
      name: name,
      text: text,
      stars: attachedStars || undefined,
      date: new Date().toISOString()
    };

    fetch(API + '/api/comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        page: PAGE,
        name: name,
        text: text,
        stars: attachedStars || undefined
      })
    })
    .then(function(r){
      return r.text().then(function(raw){
        var parsed = {};
        try { parsed = raw ? JSON.parse(raw) : {}; } catch(err){}
        return { ok: r.ok, status: r.status, d: parsed };
      });
    })
    .then(function(x){
      if (submitBtn) submitBtn.disabled = false;
      if (x.ok && x.d && x.d.item) {
        if (textInput) textInput.value = '';
        var serverItem = Object.assign({}, x.d.item);
        if (!serverItem.stars && attachedStars) serverItem.stars = attachedStars;
        setMsg(msg, 'Cảm ơn ' + name + '! Bình luận đã được hiển thị.', true);
        appendCommentToList(serverItem);
        return;
      }
      if (x.status === 400 || x.status === 422) {
        setMsg(msg, (x.d && x.d.error) ? x.d.error : 'Nội dung bình luận không hợp lệ.', false);
        return;
      }
      saveLocalComment(fallbackItem);
      appendCommentToList(fallbackItem);
      if (textInput) textInput.value = '';
      setMsg(
        msg,
        'Đã lưu tạm trên trình duyệt (máy chủ Cloudflare phản hồi mã ' + x.status + (x.d && x.d.error ? ': ' + x.d.error : '') + '). Vui lòng kiểm tra route /api/comment & KV binding trên Worker.',
        false
      );
    })
    .catch(function(){
      if (submitBtn) submitBtn.disabled = false;
      saveLocalComment(fallbackItem);
      appendCommentToList(fallbackItem);
      if (textInput) textInput.value = '';
      setMsg(
        msg,
        'Đã lưu tạm trên trình duyệt (không kết nối được tới Cloudflare Worker — kiểm tra lại URL Worker, CORS hoặc mạng).',
        false
      );
    });
  });

  var stars = document.querySelectorAll('.rate-star');
  var rateMsg = document.getElementById('rateMsg');
  stars.forEach(function(btn){
    btn.addEventListener('click', function(){
      var rawName = getReviewerName();
      var name = rawName.replace(/\s+/g, ' ').trim();
      if (!name || name.length < 2) {
        setMsg(rateMsg, 'Bắt buộc phải nhập tên (ít nhất 2 ký tự) trước khi đánh giá sao.', false);
        focusNameField(true);
        return;
      }

      syncReviewerName(name, null);
      var v = Number(btn.getAttribute('data-v'));
      selectedRatingStars = v;
      saveUserRateMap(name, v);
      stars.forEach(function(b){ b.classList.toggle('on', Number(b.getAttribute('data-v')) <= v); });
      setMsg(rateMsg, 'Đang gửi đánh giá ' + v + ' sao của ' + name + '...', true);

      fetch(API + '/api/rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ page: PAGE, name: name, stars: v })
      })
      .then(function(r){ return r.json().then(function(d){ return { ok: r.ok, status: r.status, d: d }; }); })
      .then(function(x){
        if (x.ok && x.d && x.d.rating) {
          renderRating(x.d.rating);
          setMsg(rateMsg, 'Cảm ơn ' + name + ' đã đánh giá ' + v + ' sao!', true);
        } else if (x.status === 400 || x.status === 422) {
          setMsg(rateMsg, (x.d && x.d.error) ? x.d.error : 'Vui lòng nhập tên trước khi đánh giá.', false);
          focusNameField(true);
        } else {
          var lr = saveLocalRate(v);
          renderRating(lr);
          setMsg(rateMsg, 'Cảm ơn ' + name + '! Đã ghi nhận đánh giá ' + v + ' sao cục bộ.', true);
        }
      })
      .catch(function(){
        var lr = saveLocalRate(v);
        renderRating(lr);
        setMsg(rateMsg, 'Cảm ơn ' + name + '! Đã ghi nhận đánh giá ' + v + ' sao cục bộ trên trình duyệt.', true);
      });
    });
  });
})();
