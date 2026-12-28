// 시연 관리자에서 고친 것을 이 브라우저의 홈페이지에 비춰 보인다. 공개 빌드에는 넣지 않는다.
window.NGP = (function () {
  var get = function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  var set = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var lines = function (el, t) { el.textContent = ''; String(t).split('\n').forEach(function (l, i) { if (i) el.appendChild(document.createElement('br')); el.appendChild(document.createTextNode(l)); }); };
  var day = function (t) { return new Date((t || Date.now()) + 9 * 36e5).toISOString().slice(0, 10); };
  var path = location.pathname.replace(/^\/numberone-gift-demo/, '') || '/';
  var site = get('ng_site', {});

  // ── 세기: 쪽 보기·들어온 길·단추 누름(개인정보 없음)
  var visits = get('ng_visits', {}); visits[path] = (visits[path] || 0) + 1; set('ng_visits', visits);
  var bump = function (k, sub) { var e = get('ng_ev', {}), d = e[day()] = e[day()] || {}; var key = sub ? k + '|' + sub : k; d[key] = (d[key] || 0) + 1; var ks = Object.keys(e).sort(); while (ks.length > 90) delete e[ks.shift()]; set('ng_ev', e); };
  var q = new URLSearchParams(location.search), code = q.get('pl');
  if (!sessionStorage.getItem('ng_src')) {
    var h = ''; try { h = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    var src = h === location.hostname || !h ? '직접' : /naver/.test(h) ? '네이버' : /google/.test(h) ? '구글' : /chatgpt|openai|gemini|perplexity|claude/.test(h) ? 'AI 답변' : /kakao/.test(h) ? '카카오톡' : '다른 사이트';
    sessionStorage.setItem('ng_src', src); bump('visit', src);
  }
  if (code && /^[a-z0-9]{4,8}$/.test(code)) {
    var ln = get('ng_links', []), hit = ln.filter(function (x) { return x.code === code; })[0];
    if (hit) { if (sessionStorage.getItem('ng_pl') !== code) { hit.v = (hit.v || 0) + 1; set('ng_links', ln); sessionStorage.setItem('ng_pl', code); } set('ng_last', { code: code, at: Date.now() }); }
  }
  bump('view');
  if (/^\/p\//.test(path)) bump('item');
  if (/^\/quote\//.test(path)) bump('form');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a'); if (!a) return; var u = a.getAttribute('href') || '';
    var at = a.closest('.hd') ? '머리 메뉴' : a.closest('.mbar') ? '휴대폰 아래 단추' : a.closest('.ft') ? '바닥글' : a.closest('.pd') ? '상품 쪽' : a.closest('.callbox') ? '전화·견적 안내 칸' : '본문';
    if (/quote\//.test(u)) bump('btn', '견적 요청 — ' + at); else if (/^tel:/.test(u) || /전화 상담/.test(a.textContent)) bump('btn', '전화 — ' + at); else if (/no1gift\.net/.test(u)) bump('btn', '쇼핑몰 — ' + at);
  });
  var hs = $('.hsearch'); if (hs) hs.addEventListener('submit', function () { var w = hs.keyword.value.trim().slice(0, 40); if (w) { var m = get('ng_search', {}); m[w] = (m[w] || 0) + 1; set('ng_search', m); } });

  // ── 관리자에서 고친 내용 비추기
  $$('[data-t]').forEach(function (el) { var v = (site.texts || {})[el.dataset.t]; if (v) lines(el, v); });
  $$('[data-b]').forEach(function (el) { var v = (site.biz || {})[el.dataset.b]; if (v) { el.textContent = v; if (/^tel:/.test(el.getAttribute('href') || '')) el.href = 'tel:' + v.replace(/\D/g, ''); } });
  $$('.fq[data-f]').forEach(function (el) { var v = (site.faq || {})[el.dataset.f]; if (!v) return; if (v.hide) { el.remove(); return; } el.querySelector('summary').textContent = v.q; lines(el.querySelector('.fa-t'), v.a); });
  if (site.hours) $$('[data-h]').forEach(function (el) {
    var row = site.hours.rows.map(function (r) { return [r.name, r.days, r.time, r.memo && '(' + r.memo + ')'].filter(Boolean).join(' '); });
    lines(el, (el.dataset.h === 'short' ? [row.join(' · ')] : row).concat(site.hours.notice ? [site.hours.notice] : []).join('\n'));
  });
  Object.keys(site.products || {}).forEach(function (id) {
    var v = site.products[id];
    $$('a[href*="/p/' + id + '/"]').forEach(function (a) { var li = a.closest('li'); if (v.hide) { if (li) li.remove(); return; } var n = a.querySelector('.pn,.kn'); if (n && v.name) n.textContent = v.name; });
    if (path === '/p/' + id + '/') { var h1 = $('.pd-t h1'); if (h1 && v.name) h1.textContent = v.name; if (v.hide && h1) { var p = document.createElement('p'); p.className = 'pd-off'; p.textContent = '지금은 주문을 받지 않는 상품입니다. 비슷한 상품은 전화로 문의해 주세요.'; h1.after(p); var b = $('.pd-b'); if (b) b.remove(); } }
  });
  // 메인 슬라이드: 순서·문구·보일 달·끄기(하나는 남김)
  var box = $('.bn-box');
  if (box && site.slides) {
    var keep = site.slides.filter(function (s) { return !s.hide; }); if (!keep.length) keep = site.slides.slice(0, 1);
    var by = {}; $$('.bn-s', box).forEach(function (a) { by[a.dataset.s] = a; a.remove(); });
    keep.forEach(function (s, i) { var a = by[s.id]; if (!a) return; a.hidden = i > 0; a.dataset.months = s.months; a.querySelector('.bn-k').textContent = s.k; var bh = a.querySelector('.bn-h'), bu = a.querySelector('.bn-u'); bu.textContent = s.t2; bh.textContent = s.t1; bh.appendChild(document.createElement('br')); bh.appendChild(bu); a.querySelector('.bn-p').textContent = s.sub; var im = a.querySelector('img'); im.removeAttribute('loading'); if (s.pic && get('ng_img', {})[s.pic]) { im.src = get('ng_img', {})[s.pic]; im.removeAttribute('width'); im.removeAttribute('height'); im.alt = s.t1; } box.appendChild(a); });
  }
  // 납품 기록: 이름 공개 '예'가 아니면 기관 갈래만, 금액은 싣지 않음
  var tb = $('#caseTbl'), cs = get('ng_cases', []);
  if (tb && cs.length) {
    var num = function (r) { var n = (String(r[0] || '').match(/\d+/g) || []).map(Number); if (n.length < 3) return 0; if (n[0] < 100) n[0] += 2000; return n[0] * 1e4 + n[1] * 100 + n[2]; };
    cs.slice().sort(function (a, b) { return num(b) - num(a); }).forEach(function (c) { var tr = tb.tBodies[0].insertRow(); [c[0], String(c[7]).trim() === '예' ? c[1] : (c[2] || '기관'), c[3], c[4], c[5]].forEach(function (t) { tr.insertCell().textContent = t || ''; }); });
    tb.hidden = false; $('#caseWait').hidden = true;
  }
  // 팝업(사진 배너 최대 3장)과 한 줄 띠
  var today = day(), on = (site.popups || []).filter(function (p) { return p.on && (!p.from || p.from <= today) && (!p.to || p.to >= today); });
  var band = on.filter(function (p) { return p.kind === 'band'; })[0];
  if (band) { var bd = document.createElement('div'); bd.className = 'ng-band'; bd.textContent = band.text || band.title; $('.topbar').before(bd); }
  var pics = on.filter(function (p) { return p.kind === 'photo'; }).slice(0, 3);
  if (pics.length && path === '/' && localStorage.getItem('ng_pop_off') !== today) {
    var w = document.createElement('div'), i = 0; w.className = 'ng-pop'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', '공지');
    var draw = function () {
      w.textContent = ''; var p = pics[i], im = get('ng_img', {})[p.pic];
      if (im) { var g = document.createElement('img'); g.src = im; g.alt = p.title; w.appendChild(g); }
      var b = document.createElement('div'); b.className = 'ng-pop-t'; var t = document.createElement('b'); t.textContent = p.title; b.appendChild(t); if (p.text) { var d = document.createElement('p'); lines(d, p.text); b.appendChild(d); } w.appendChild(b);
      var f = document.createElement('div'); f.className = 'ng-pop-f';
      var btn = function (n, fn) { var x = document.createElement('button'); x.type = 'button'; x.textContent = n; x.onclick = fn; f.appendChild(x); };
      btn('하루 동안 보지 않기', function () { localStorage.setItem('ng_pop_off', today); w.remove(); });
      if (pics.length > 1) btn('다음 (' + (i + 1) + '/' + pics.length + ')', function () { i = (i + 1) % pics.length; draw(); });
      btn('닫기', function () { w.remove(); }); w.appendChild(f);
    };
    draw(); document.body.appendChild(w);
  }
  return {
    src: function () { var l = get('ng_last', null), hit = l && Date.now() - l.at < 30 * 864e5 ? get('ng_links', []).filter(function (x) { return x.code === l.code; })[0] : null; return hit ? '홍보 링크: ' + hit.name : sessionStorage.getItem('ng_src') || '직접'; },
    quoted: function () { bump('sent'); var l = get('ng_last', null); if (l && Date.now() - l.at < 30 * 864e5) { var a = get('ng_links', []); a.forEach(function (x) { if (x.code === l.code) x.q = (x.q || 0) + 1; }); set('ng_links', a); } }
  };
})();
