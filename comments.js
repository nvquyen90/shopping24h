(function(){
  var API = 'https://shopping24h-comments.nguyenthanhquyenbn1989.workers.dev';
  var PAGE = (location.pathname.split('/').pop() || 'index.html');
  var list = document.getElementById('cmtList');
  var form = document.getElementById('cmtForm');
  var msg = document.getElementById('cmtMsg');
  if (!list || !form) return;

  function esc(s){ var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
  function fmt(d){ return new Date(d).toLocaleDateString('vi-VN'); }
  function renderItems(items){
    if (!items.length) { list.innerHTML = '<p class="cmt-empty">Chưa có bình luận nào. Hãy là người đầu tiên!</p>'; return; }
    list.innerHTML = items.map(function(i){
      return '<div class="cmt-item"><div class="cmt-head"><strong>' + esc(i.name) + '</strong><span class="cmt-date">' + fmt(i.date) + '</span></div><p>' + esc(i.text) + '</p></div>';
    }).join('');
  }
  function renderRating(r){
    var el = document.getElementById('ratingInfo');
    if (!el) return;
    el.textContent = r && r.count ? (r.avg + '/5 từ ' + r.count + ' đánh giá') : 'Chưa có đánh giá. Hãy là người đầu tiên!';
  }
  function setMsg(el, text, ok){ if (el) { el.textContent = text; el.className = 'cmt-msg ' + (ok ? 'ok' : 'err'); } }

  fetch(API + '/api/data?page=' + encodeURIComponent(PAGE))
    .then(function(r){ return r.json(); })
    .then(function(d){ renderItems(d.comments || []); renderRating(d.rating); })
    .catch(function(){ list.innerHTML = '<p class="cmt-empty">Không tải được bình luận. Vui lòng thử lại sau.</p>'; });

  form.addEventListener('submit', function(e){
    e.preventDefault();
    var name = form.name.value.trim(), text = form.text.value.trim();
    setMsg(msg, 'Đang gửi...', true);
    fetch(API + '/api/comment', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ page: PAGE, name: name, text: text })
    }).then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
      .then(function(x){
        if (!x.ok) { setMsg(msg, x.d.error || 'Có lỗi xảy ra.', false); return; }
        form.reset();
        setMsg(msg, 'Cảm ơn bạn! Bình luận đã được hiển thị.', true);
        var empty = list.querySelector('.cmt-empty'); if (empty) list.innerHTML = '';
        list.insertAdjacentHTML('afterbegin', '<div class="cmt-item"><div class="cmt-head"><strong>' + esc(x.d.item.name) + '</strong><span class="cmt-date">' + fmt(x.d.item.date) + '</span></div><p>' + esc(x.d.item.text) + '</p></div>');
      })
      .catch(function(){ setMsg(msg, 'Không gửi được, vui lòng thử lại sau.', false); });
  });

  var stars = document.querySelectorAll('.rate-star');
  var rateMsg = document.getElementById('rateMsg');
  stars.forEach(function(btn){
    btn.addEventListener('click', function(){
      var v = Number(btn.getAttribute('data-v'));
      fetch(API + '/api/rate', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ page: PAGE, stars: v })
      }).then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
        .then(function(x){
          if (!x.ok) { setMsg(rateMsg, x.d.error || 'Có lỗi xảy ra.', false); return; }
          renderRating(x.d.rating);
          setMsg(rateMsg, 'Cảm ơn bạn đã đánh giá!', true);
          stars.forEach(function(b){ b.classList.toggle('on', Number(b.getAttribute('data-v')) <= v); });
        })
        .catch(function(){ setMsg(rateMsg, 'Không gửi được, vui lòng thử lại sau.', false); });
    });
  });
})();
