// File mẫu tham khảo cho Cloudflare Worker: shopping24h-comments
// Yêu cầu:
// 1. Tạo KV Namespace trên Cloudflare Dashboard -> Workers & Pages -> KV (ví dụ tên: COMMENTS_KV)
// 2. Vào Worker shopping24h-comments -> Settings -> Variables and Secrets -> KV Namespace Bindings
//    Đặt Variable name = COMMENTS_KV trỏ tới KV Namespace vừa tạo.
// 3. Nếu Worker đang bật Bot Fight Mode / WAF chặn POST từ trình duyệt/custom domain,
//    tạo Skip rule cho đường dẫn /api/* trên domain Worker hoặc custom domain.

export default {
  async fetch(request, env) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json; charset=utf-8'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const kv = env.COMMENTS_KV;

    if (!kv) {
      return new Response(JSON.stringify({ error: 'Thiếu binding KV COMMENTS_KV trên Worker' }), {
        status: 500,
        headers: corsHeaders
      });
    }

    try {
      if (url.pathname === '/api/data' && request.method === 'GET') {
        const page = (url.searchParams.get('page') || 'index.html').slice(0, 120);
        const rawCmt = await kv.get('cmt:' + page);
        const rawRate = await kv.get('rate:' + page);
        const comments = rawCmt ? JSON.parse(rawCmt) : [];
        const rateData = rawRate ? JSON.parse(rawRate) : { sum: 0, count: 0 };
        const rating = rateData.count > 0
          ? { avg: (rateData.sum / rateData.count).toFixed(1).replace(/\.0$/, ''), count: rateData.count }
          : { avg: 0, count: 0 };
        return new Response(JSON.stringify({ comments, rating }), { status: 200, headers: corsHeaders });
      }

      if (url.pathname === '/api/comment' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const page = String(body.page || 'index.html').slice(0, 120);
        const name = String(body.name || '').trim().slice(0, 40);
        const text = String(body.text || '').trim().slice(0, 800);

        if (!name || !text) {
          return new Response(JSON.stringify({ error: 'Vui lòng nhập tên và nội dung bình luận.' }), {
            status: 400,
            headers: corsHeaders
          });
        }
        if (/https?:\/\/|www\./i.test(text)) {
          return new Response(JSON.stringify({ error: 'Bình luận không được chứa liên kết.' }), {
            status: 400,
            headers: corsHeaders
          });
        }

        const starsVal = Number(body.stars);
        const validStars = [1, 2, 3, 4, 5].includes(starsVal) ? starsVal : undefined;
        const item = validStars ? { name, text, stars: validStars, date: new Date().toISOString() } : { name, text, date: new Date().toISOString() };
        const rawCmt = await kv.get('cmt:' + page);
        const comments = rawCmt ? JSON.parse(rawCmt) : [];
        comments.unshift(item);
        await kv.put('cmt:' + page, JSON.stringify(comments.slice(0, 100)));

        return new Response(JSON.stringify({ ok: true, item }), { status: 200, headers: corsHeaders });
      }

      if (url.pathname === '/api/rate' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const page = String(body.page || 'index.html').slice(0, 120);
        const name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
        const stars = Number(body.stars);
        if (!name || name.length < 2) {
          return new Response(JSON.stringify({ error: 'Vui lòng nhập tên trước khi đánh giá.' }), {
            status: 400,
            headers: corsHeaders
          });
        }
        if (![1, 2, 3, 4, 5].includes(stars)) {
          return new Response(JSON.stringify({ error: 'Số sao không hợp lệ.' }), {
            status: 400,
            headers: corsHeaders
          });
        }

        const rawRate = await kv.get('rate:' + page);
        const rateData = rawRate ? JSON.parse(rawRate) : { sum: 0, count: 0 };
        rateData.sum += stars;
        rateData.count += 1;
        await kv.put('rate:' + page, JSON.stringify(rateData));

        const rating = {
          avg: (rateData.sum / rateData.count).toFixed(1).replace(/\.0$/, ''),
          count: rateData.count
        };
        return new Response(JSON.stringify({ ok: true, rating }), { status: 200, headers: corsHeaders });
      }

      return new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: corsHeaders });
    } catch (err) {
      return new Response(JSON.stringify({ error: 'Lỗi xử lý trên Worker: ' + err.message }), {
        status: 500,
        headers: corsHeaders
      });
    }
  }
};
