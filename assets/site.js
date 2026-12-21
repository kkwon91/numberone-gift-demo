// 작은 IndexedDB 보관함(파일을 쪽 사이로 넘길 때)
window.NGDB = (function () { if (!window.indexedDB) return null; var dbp;
  function open(cb) { if (dbp) return dbp.then(cb, function () {}); dbp = new Promise(function (ok, no) { var r = indexedDB.open('ng', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = no; }); dbp.then(cb, function () {}); }
  function tx(m, f) { open(function (db) { try { f(db.transaction('kv', m).objectStore('kv')); } catch (e) {} }); }
  return { set: function (k, v) { tx('readwrite', function (s) { s.put(v, k); }); }, del: function (k) { tx('readwrite', function (s) { s.delete(k); }); }, get: function (k, cb) { tx('readonly', function (s) { var r = s.get(k); r.onsuccess = function () { cb(r.result); }; r.onerror = function () { cb(null); }; }); } };
})();
// 넘버원기프트 미리보기 동작. 서버 없이 이 브라우저 localStorage 에만 저장(관리자 시연과 같은 저장소).
(function () {
  var LS = { get: function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  // 방문 기록(시연용 방문 분석)
  var v = LS.get('ng_visits', {}); var p = location.pathname.replace(/.*numberone-gift-demo/, '') || '/'; v[p] = (v[p] || 0) + 1; LS.set('ng_visits', v);

  // 휴대폰 메뉴
  var mnu = $('.mnu'); if (mnu) mnu.addEventListener('click', function () { var hd = $('.hd'); var o = hd.classList.toggle('open'); mnu.setAttribute('aria-expanded', o); });

  // 관리자에서 바꾼 문구(시연)
  var copy = LS.get('ng_copy', {});
  if (copy.heroSub) { var hs = $('.ht-s'); if (hs) hs.textContent = copy.heroSub; }

  // 계절 탭 — 관리자에서 고정한 계절이 먼저, 없으면 달로 고름(5~8 여름, 11~2 겨울, 3~4·9~10 사계절). 홈 첫 화면 달 표기와 같은 값.
  var m = new Date().getMonth() + 1;
  var auto = (m >= 5 && m <= 8) ? 'summer' : (m >= 11 || m <= 2) ? 'winter' : 'always';
  var pin = LS.get('ng_season_pin', '') || auto;
  $$('[data-season]').forEach(function (box) {
    function show(k) {
      $$('.stab', box).forEach(function (b) { b.setAttribute('aria-selected', b.dataset.s === k); });
      $$('.spane', box).forEach(function (pn) { pn.hidden = pn.dataset.s !== k; });
    }
    $$('.stab', box).forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.s); }); });
    show(pin);
  });

  // 지금 시기 표시
  $$('[data-months]').forEach(function (li) { if (li.dataset.months.split(',').indexOf(String(m)) >= 0) li.classList.add('now'); });


  // 납품 사례(관리자에서 붙여 넣은 기록) — 이름 공개 '예'가 아니면 갈래만, 금액은 싣지 않음
  var ct = $('.ct tbody'); var cs = LS.get('ng_cases', []).slice().sort(function (a, b) { var d = function (x) { var n = (String(x[0] || '').match(/\d+/g) || []).map(Number); if (n.length === 2) n.unshift(new Date().getFullYear()); if (n.length < 3) return 0; if (n[0] < 100) n[0] += 2000; return n[0] * 10000 + n[1] * 100 + n[2]; }; return d(b) - d(a); });
  if (ct && cs.length) {
    var e2 = function (t) { return String(t || '').replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
    ct.innerHTML = cs.map(function (c) { return '<tr><td>' + e2(c[0]) + '</td><td>' + (String(c[7]).trim() === '예' ? e2(c[1]) : e2(c[2] || '기관')) + '</td><td>' + e2(c[3]) + '</td><td>' + e2(c[4]) + '</td><td>' + e2(c[5]) + '</td></tr>'; }).join('');
  }

  // 견적 요청
  var qf = $('#quoteForm');
  if (qf) {
    var qs = new URLSearchParams(location.search), it = qs.get('item'); if (it && qf.item) qf.item.value = it;
    if (/^\d{3,7}$/.test(qs.get('code') || '') && qf.code) qf.code.value = qs.get('code');
    if (/^\d{1,6}$/.test(qs.get('qty') || '') && qf.qty) qf.qty.value = qs.get('qty');
    qf.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('.qmsg', qf); msg.hidden = false; msg.className = 'qmsg';
      var need = [['item', '무엇을'], ['qty', '몇 개'], ['due', '언제까지'], ['contact', '연락처']].filter(function (f) { return !qf[f[0]].value.trim(); });
      if (need.length) { msg.classList.add('err'); msg.textContent = need.map(function (f) { return f[1]; }).join(', ') + ' 칸을 적어 주세요.'; qf[need[0][0]].focus(); return; }
      if (!qf.agree.checked) { msg.classList.add('err'); msg.textContent = '[필수] 개인정보 수집·이용에 동의해 주세요. 동의하지 않으시면 전화로 상담하실 수 있습니다.'; return; }
      var go = function (lf) {
      var list = LS.get('ng_quotes', []);
      var d = new Date(); var ymd = String(d.getFullYear()).slice(2) + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
      var no = 'N-' + ymd + '-' + ('00' + (list.filter(function (q) { return q.no.indexOf('N-' + ymd) === 0; }).length + 1)).slice(-3);
      var sel = qf.item.options[qf.item.selectedIndex].text;
      list.unshift({ no: no, at: d.toISOString(), item: sel, qty: qf.qty.value, due: qf.due.value, contact: qf.contact.value, org: qf.org.value, name: qf.name.value, budget: qf.budget.value, code: qf.code.value, logo: qf.logo.value, memo: qf.memo.value, ad: qf.ad.checked, status: '새 문의', logoFile: lf || null });
      LS.set('ng_quotes', list);
      msg.innerHTML = '미리보기라 견적 내용은 실제로 보내지지 않았습니다.<br>이 브라우저의 관리자 시연 화면에 접수 번호 <b>' + no + '</b>로 들어갔습니다.' + (lf ? '<br>로고 파일(' + lf.name.replace(/[&<>]/g, '') + ')은 서버에 올라가 관리자 화면에서 받을 수 있습니다.' : '') + '<br>지금 견적은 02-936-○○○○ 이나 메일로 주세요.';
      qf.reset(); if (window.__ngClear) window.__ngClear();
      };
      var btn = qf.querySelector('[type=submit]');
      if (window.__ngUpload) { if (btn) btn.disabled = true; msg.textContent = '로고 파일을 보내는 중입니다…'; window.__ngUpload(function (lf, err) { if (btn) btn.disabled = false; if (err) { msg.classList.add('err'); msg.textContent = err; return; } go(lf); }); } else go(null);
    });
  }

  // 시안 확인
  var pf = $('#proofForm');
  if (pf) {
    var seed = { no: 'N-예시-001', pin: '1234', title: '노원○○재단 — 3단 우산 인쇄 시안 1차', item: 'umbrella', spec: '우산 원단 1도 인쇄, 로고 가로 9cm, 흰색', status: '확정', example: true, log: ['예시: 손님이 이대로 진행을 눌렀습니다'] };
    function proofs() { var l = LS.get('ng_proofs', []); if (!l.some(function (x) { return x.no === seed.no; })) l.push(seed); return l; }
    function render(pr) {
      var view = $('#proofView'); view.hidden = false;
      var ic = document.querySelector('.ib .ic') ? '' : '';
      var E = function (t) { return String(t || '').replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
      view.innerHTML = '<h2>' + E(pr.title) + '<span class="pv-st' + (pr.status === '확정' ? ' ok' : '') + '">' + pr.status + '</span></h2>' +
        (pr.example ? '<p class="muted">예시 시안입니다(실제 거래 아님).</p>' : '') +
        '<div class="pv-art"><svg class="ic" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 32 a24 22 0 0 1 48 0 z" fill="#CB2323"/><path d="M20 32 a12 22 0 0 1 12 -22 a12 22 0 0 1 12 22 z" fill="#fff"/><path d="M32 10 a6 22 0 0 1 0 22 a6 22 0 0 1 0 -22" fill="#CB2323"/><rect x="24" y="20" width="16" height="7" fill="none" stroke="#1F2A44" stroke-dasharray="2 2"/><path d="M32 32 v18 a5 5 0 0 1 -10 0" fill="none" stroke="#1F2A44" stroke-width="3.5" stroke-linecap="round"/></svg><div><b>시안 내용</b><p>' + E(pr.spec) + '</p><p class="muted">점선 칸이 로고 자리입니다. 실제 시안은 이 자리에 그림 파일로 보입니다.</p></div></div>' +
        (pr.status === '확정' ? '<p><b>확정하셨습니다.</b> 결제와 제작 일정을 연락드립니다.</p>' :
        '<div class="pv-btns"><button class="btn blue" data-a="ok">이대로 진행</button><button class="btn line" data-a="fix">고쳐 주세요</button></div><div class="fixbox" hidden><textarea rows="3" placeholder="고칠 곳을 적어 주세요(예: 로고를 조금 더 크게)"></textarea><button class="btn red" data-a="send">고칠 곳 보내기</button></div>') +
        (pr.log && pr.log.length ? '<p class="muted">' + pr.log.map(E).join('<br>') + '</p>' : '');
      $$('button[data-a]', view).forEach(function (b) {
        b.addEventListener('click', function () {
          var l = proofs(); var x = l.filter(function (y) { return y.no === pr.no; })[0]; var t = new Date().toLocaleString('ko-KR');
          if (b.dataset.a === 'ok') { x.status = '확정'; x.log = (x.log || []).concat(t + ' 손님이 이대로 진행을 눌렀습니다'); }
          if (b.dataset.a === 'fix') { $('.fixbox', view).hidden = false; return; }
          if (b.dataset.a === 'send') { var tx = $('textarea', view).value.trim(); if (!tx) return; x.status = '수정 요청'; x.log = (x.log || []).concat(t + ' 고칠 곳: ' + tx); }
          LS.set('ng_proofs', l); render(x);
        });
      });
    }
    pf.addEventListener('submit', function (e) {
      e.preventDefault();
      var no = pf.no.value.trim(), pin = pf.pin.value.trim();
      var f = proofs().filter(function (x) { return x.no === no && x.pin === pin; })[0];
      if (!f) { var view = $('#proofView'); view.hidden = false; view.innerHTML = '<p>접수 번호나 끝 네 자리가 맞지 않습니다. 다시 넣어 주시거나 전화로 문의해 주세요.</p>'; return; }
      render(f);
    });
  }
})();

// ---------- 상품 쪽: 예상 금액 계산 + 로고 넣어 보기 (12-21, 비즈하우스 옵션 쪽을 본떠) ----------
(function () {
  var calc = document.getElementById('calc'); if (!calc) return;
  var D; try { D = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(calc.querySelector('.calc-d').value), function (c) { return c.charCodeAt(0); }))); } catch (e) { return; }
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var qin = calc.querySelector('.q-in'), pr = calc.querySelector('.c-pr'), pk = calc.querySelector('.c-pk');
  var tot = calc.querySelector('.c-tot'), br = calc.querySelector('.c-br'), warn = calc.querySelector('.c-warn'), go = document.querySelector('.c-go');
  var moq = D.t[0][0];
  var bx = calc.querySelector('.c-bx'); D.x = D.x || { per: [], lump: [], once: [], fee: [] };
  function lab(x, o) { var l = x.a === null && o.lump.filter(function (y) { return y.n === x.n; })[0]; return x.n + (x.a === null ? ' (' + (l ? won(l.u) + '개 미만 전체 ' + won(l.t) + '원' : '견적 때') + ')' : x.a ? ' (+' + won(x.a) + '원)' : ' (무료)') + (x.min ? ' · ' + won(x.min) + '개 이상' : ''); }
  function fill(sel, o, none, pickFirst) { if (!sel) return; sel.innerHTML = '<option value="-1">' + none + '</option>' + o.per.map(function (x, i) { return '<option value="' + i + '">' + lab(x, o) + '</option>'; }).join(''); var free = o.per.findIndex(function (x) { return x.a === 0; }); sel.value = pickFirst && o.per.length ? '0' : (free >= 0 ? String(free) : '-1'); }
  fill(pr, D.p, '인쇄 없음', true); fill(bx, D.x, '상자 없음'); fill(pk, D.b, '포장 없음');
  function q() { var v = parseInt(String(qin.value).replace(/[^\d]/g, ''), 10); return isNaN(v) ? 0 : v; }
  function unit(n) { var u = D.t[0][1]; D.t.forEach(function (r) { if (n >= r[0]) u = r[1]; }); return u; }
  function optCost(o, sel, n, lines) {
    if (!sel || sel.value === '-1') return 0; var x = o.per[+sel.value]; if (!x) return 0;
    if (x.min && n < x.min) { lines.push(x.n + '은(는) ' + won(x.min) + '개부터'); return 0; }
    var l = o.lump.filter(function (y) { return y.n === x.n && n < y.u; })[0], c;
    if (l) c = l.t; else if (x.a === null) { var l2 = o.lump.filter(function (y) { return y.n === x.n; })[0]; lines.push(x.n + ' 값은 ' + won(l2 ? l2.u : 0) + '개 이상이면 견적 때 알려 드립니다'); c = 0; } else c = x.a * n;
    o.once.forEach(function (y) { c += y.t; });
    (o.fee || []).forEach(function (y) { if (n < y.u) c += y.t; });
    return c;
  }
  function run() {
    var n = q(), w = [];
    if (!n) { tot.textContent = '-'; br.textContent = ''; return; }
    var u = unit(n), base = u * n, pc = optCost(D.p, pr, n, w), xc = optCost(D.x, bx, n, w), kc = optCost(D.b, pk, n, w), all = base + pc + xc + kc;
    tot.textContent = won(all) + '원';
    br.textContent = '상품 ' + won(u) + '원×' + won(n) + '개' + (pc ? ' + 인쇄 ' + won(pc) + '원' : '') + (xc ? ' + 상자 ' + won(xc) + '원' : '') + (kc ? ' + 포장 ' + won(kc) + '원' : '') + ' · 개당 약 ' + won(all / n) + '원';
    if (n < moq) w.unshift('기본 수량(' + won(moq) + '개)보다 적습니다. 가능한지와 금액은 견적 때 알려 드립니다');
    warn.hidden = !w.length; warn.textContent = w.join(' · ');
    if (go) { var u2 = new URL(go.href, location.href); u2.searchParams.set('qty', n); go.href = u2.pathname + u2.search; }
    var nm = function (o, sel) { return sel && sel.value !== '-1' ? o.per[+sel.value].n : ''; };
    try { localStorage.setItem('ng_pick', JSON.stringify({ code: (go && new URL(go.href, location.href).searchParams.get('code')) || '', qty: n, print: nm(D.p, pr), pack: [nm(D.x, bx), nm(D.b, pk)].filter(Boolean).join(', '), est: all, mock: (window.__ngMock || '') })); } catch (e) {}
  }
  calc.querySelector('.q-m').addEventListener('click', function () { qin.value = Math.max(1, q() - 10); run(); });
  calc.querySelector('.q-p').addEventListener('click', function () { qin.value = q() + 10; run(); });
  [qin, pr, bx, pk].forEach(function (e) { if (e) e.addEventListener('input', run); });
  if (go) go.addEventListener('click', run);
  run(); window.__ngRun = run;
})();
(function () {
  var stage = document.getElementById('mk'), tools = document.querySelector('.mk-tools'); if (!stage || !tools) return;
  var base = stage.querySelector('.mk-base'), file = tools.querySelector('input[type=file]'), txt = tools.querySelector('.mk-txt');
  var ctl = tools.querySelector('.mk-ctl'), size = tools.querySelector('.mk-size'), white = tools.querySelector('.mk-white'), mono = tools.querySelector('.mk-mono'), col = tools.querySelector('.mk-col');
  var src = null, kind = '', cv = document.createElement('canvas'); cv.className = 'mk-logo'; cv.hidden = true; stage.appendChild(cv);
  var pos = { x: 0.5, y: 0.5 };
  function draw() {
    if (!src && !kind) { cv.hidden = true; return; }
    var W = stage.clientWidth, px = Math.round(W * size.value / 100), ctx = cv.getContext('2d');
    if (kind === 'img') {
      var r = src.naturalHeight / src.naturalWidth; cv.width = px; cv.height = Math.max(1, Math.round(px * r));
      ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(src, 0, 0, cv.width, cv.height);
      if (white.checked || mono.checked) { var im = ctx.getImageData(0, 0, cv.width, cv.height), d = im.data, c = col.value, cr = parseInt(c.substr(1, 2), 16), cg = parseInt(c.substr(3, 2), 16), cb = parseInt(c.substr(5, 2), 16);
        for (var i = 0; i < d.length; i += 4) { var lum = (d[i] + d[i + 1] + d[i + 2]) / 3; if (white.checked && lum > 235) { d[i + 3] = 0; continue; } if (mono.checked && d[i + 3] > 40) { d[i] = cr; d[i + 1] = cg; d[i + 2] = cb; } }
        ctx.putImageData(im, 0, 0); }
    } else {
      var t = txt.value.trim(); if (!t) { cv.hidden = true; return; }
      var fs = Math.max(10, Math.round(px / Math.max(3, t.length) * 1.6)); ctx.font = '700 ' + fs + 'px "Pretendard Variable",Pretendard,sans-serif';
      var w = Math.ceil(ctx.measureText(t).width) + 8; cv.width = w; cv.height = Math.round(fs * 1.4);
      ctx.font = '700 ' + fs + 'px "Pretendard Variable",Pretendard,sans-serif'; ctx.fillStyle = col.value; ctx.textBaseline = 'middle'; ctx.fillText(t, 4, cv.height / 2);
    }
    cv.hidden = false; place(); save();
  }
  function place() { var bw = base.clientWidth, bh = base.clientHeight, ox = base.offsetLeft, oy = base.offsetTop;
    cv.style.left = (ox + pos.x * bw - cv.width / 2) + 'px'; cv.style.top = (oy + pos.y * bh - cv.height / 2) + 'px'; }
  function save() { try { var o = document.createElement('canvas'), n = 360, s = n / base.clientWidth; o.width = n; o.height = Math.round(base.clientHeight * s); var x = o.getContext('2d'); x.drawImage(base, 0, 0, o.width, o.height); x.drawImage(cv, (parseFloat(cv.style.left) - base.offsetLeft) * s, (parseFloat(cv.style.top) - base.offsetTop) * s, cv.width * s, cv.height * s); window.__ngMock = o.toDataURL('image/jpeg', .8); if (window.__ngRun) window.__ngRun(); } catch (e) {} }
  file.addEventListener('change', function () { var f = file.files[0]; if (!f) return; if (f.size > 8e6) { alert('8MB 보다 작은 파일을 올려 주세요.'); return; }
    if (window.NGDB) NGDB.set('logo', { blob: f, name: f.name, type: f.type });
    var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { src = im; kind = 'img'; txt.value = ''; ctl.hidden = false; white.closest('label').hidden = false; draw(); if (innerWidth < 900) stage.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; im.src = rd.result; }; rd.readAsDataURL(f); });
  txt.addEventListener('input', function () { kind = txt.value.trim() ? 'txt' : (src ? 'img' : ''); ctl.hidden = !kind; white.closest('label').hidden = kind === 'txt'; mono.closest('label').hidden = kind === 'txt'; if (kind === 'txt') src = null; draw(); });
  [size, white, mono, col].forEach(function (e) { e.addEventListener('input', draw); });
  tools.querySelector('.mk-reset').addEventListener('click', function () { src = null; kind = ''; txt.value = ''; file.value = ''; pos = { x: 0.5, y: 0.5 }; size.value = 26; ctl.hidden = true; cv.hidden = true; window.__ngMock = ''; if (window.NGDB) NGDB.del('logo'); if (window.__ngRun) window.__ngRun(); });
  var drag = null;
  cv.addEventListener('pointerdown', function (e) { drag = { sx: e.clientX, sy: e.clientY, px: pos.x, py: pos.y }; cv.setPointerCapture(e.pointerId); e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { if (!drag) return; pos.x = Math.min(1, Math.max(0, drag.px + (e.clientX - drag.sx) / base.clientWidth)); pos.y = Math.min(1, Math.max(0, drag.py + (e.clientY - drag.sy) / base.clientHeight)); place(); });
  cv.addEventListener('pointerup', function () { drag = null; save(); });
  window.addEventListener('resize', draw);
})();
// 견적 양식: 상품 쪽에서 고른 구성·로고 미리 보기 이어 받기
(function () {
  var qf = document.getElementById('quoteForm'); if (!qf) return;
  var p; try { p = JSON.parse(localStorage.getItem('ng_pick') || 'null'); } catch (e) { p = null; }
  var code = new URLSearchParams(location.search).get('code'); if (!p || !code || p.code !== code) return;
  var line = '고른 구성: ' + [p.print && '인쇄 ' + p.print, p.pack && '포장 ' + p.pack].filter(Boolean).join(', ') + (p.est ? ' · 예상 금액 ' + Math.round(p.est).toLocaleString('ko-KR') + '원(부가세·배송비 별도)' : '');
  if (qf.memo && !qf.memo.value) qf.memo.value = line;
  if (p.mock) { var box = document.createElement('div'); box.className = 'qmock'; box.innerHTML = '<img alt="상품 쪽에서 만들어 본 로고 미리 보기" width="180"><p><b>만들어 본 미리 보기</b>로고 파일과 함께 보내 주시면 이 그림을 보고 시안을 만들어 드립니다.</p>'; box.querySelector('img').src = p.mock; qf.insertBefore(box, qf.firstChild); if (qf.logo && !qf.logo.value) qf.logo.value = '상품 쪽에서 미리 보기 만듦'; }
})();

// 로고 파일 — 상품 쪽에서 고른 파일을 이 브라우저 안(IndexedDB)에 잠깐 두었다가, 견적을 보낼 때 운영 서버에 올린다
(function () {
  var qf = document.getElementById('quoteForm'); if (!qf) return;
  var meta = document.querySelector('meta[name=ng-ops]'), OPS = meta ? meta.content : '';
  var inp = qf.querySelector('input[name=logofile]'), nm = qf.querySelector('.qfile-n'), pend = null;
  function show() { nm.innerHTML = ''; if (!pend) { nm.textContent = '고른 파일 없음'; return; }
    var t = document.createElement('span'); t.textContent = pend.name + ' (' + Math.max(1, Math.round(pend.blob.size / 1024)) + 'KB)'; nm.appendChild(t);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'qfile-x'; x.textContent = '빼기'; x.onclick = function () { pend = null; inp.value = ''; if (window.NGDB) NGDB.del('logo'); show(); }; nm.appendChild(x); }
  if (inp) inp.addEventListener('change', function () { var f = inp.files[0]; if (!f) return; if (f.size > 10 * 1024 * 1024) { alert('10MB 보다 작은 파일을 골라 주세요. 큰 파일은 메일로 보내 주세요.'); inp.value = ''; return; } pend = { blob: f, name: f.name }; show(); });
  var p; try { p = JSON.parse(localStorage.getItem('ng_pick') || 'null'); } catch (e) { p = null; }
  var code = new URLSearchParams(location.search).get('code');
  if (window.NGDB && p && code && p.code === code) NGDB.get('logo', function (v) { if (v && v.blob && !pend) { pend = { blob: v.blob, name: v.name || '로고' }; show(); if (qf.logo && /원본은 메일로/.test(qf.logo.value)) qf.logo.value = ''; } });
  window.__ngClear = function () { pend = null; if (window.NGDB) NGDB.del('logo'); show(); };
  window.__ngUpload = function (done) {
    if (!pend) return done(null);
    if (!OPS) return done(null, '로고 파일을 보낼 곳이 정해지지 않았습니다. 메일로 보내 주세요.');
    var x = new XMLHttpRequest(); x.open('POST', OPS + 'up?site=numberone&name=' + encodeURIComponent(pend.name)); x.setRequestHeader('content-type', 'application/octet-stream'); x.timeout = 60000;
    x.onload = function () { var r; try { r = JSON.parse(x.responseText); } catch (e) { r = {}; }
      if (r.ok) return done({ name: r.name, size: r.size, type: r.type, url: OPS + r.url });
      done(null, { type: '로고 파일 종류를 읽지 못했습니다. 그림·PDF·AI·EPS·포토샵 파일로 보내 주세요.', big: '10MB 보다 작은 파일로 보내 주세요. 큰 파일은 메일로 받습니다.', rate: '잠시 뒤 다시 보내 주세요.' }[r.err] || '로고 파일을 보내지 못했습니다. 빼기를 누르고 견적만 보내신 뒤 메일로 보내 주세요.'); };
    x.onerror = x.ontimeout = function () { done(null, '로고 파일을 보내지 못했습니다. 빼기를 누르고 견적만 보내신 뒤 메일로 보내 주세요.'); };
    x.send(pend.blob);
  };
})();
// 첫 화면 배너: 이번 달에 맞는 것부터, 5초마다 넘김(마우스를 올리면 멈춤)
(function () {
  var box = document.querySelector('.bn'); if (!box) return;
  var sl = [].slice.call(box.querySelectorAll('.bn-s')), n = sl.length, cur = 0, t = null, m = new Date().getMonth() + 1;
  var bar = box.querySelector('.bn-bar i'), num = box.querySelector('.bn-n b');
  var fit = sl.map(function (s, i) { return s.dataset.months.split(',').indexOf(String(m)) >= 0 ? i : -1; }).filter(function (i) { return i >= 0; });
  // 이번 달에 맞지 않는 철 배너(여름에 겨울 등)는 빼고 돈다
  var on = sl.map(function (s, i) { return i; }).filter(function (i) { return !sl[i].dataset.months || fit.indexOf(i) >= 0; });
  sl.forEach(function (s, i) { if (on.indexOf(i) < 0) s.remove(); });
  n = on.length; box.querySelector('.bn-n').innerHTML = '<b>1</b> / ' + n;
  num = box.querySelector('.bn-n b');
  function show(k) { cur = (k + n) % n; on.forEach(function (idx, j) { sl[idx].hidden = j !== cur; sl[idx].setAttribute('aria-label', (j + 1) + ' / ' + n); }); num.textContent = cur + 1; bar.style.width = ((cur + 1) / n * 100) + '%'; }
  function go() { clearInterval(t); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) t = setInterval(function () { show(cur + 1); }, 5000); }
  box.querySelector('.bn-prev').addEventListener('click', function () { show(cur - 1); go(); });
  box.querySelector('.bn-next').addEventListener('click', function () { show(cur + 1); go(); });
  box.addEventListener('mouseenter', function () { clearInterval(t); }); box.addEventListener('mouseleave', go);
  var x0 = null; box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) { if (x0 === null) return; var d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) { show(cur + (d < 0 ? 1 : -1)); go(); } x0 = null; });
  show(0); go();
})();
// 상품 상세 펼치기
document.querySelectorAll('.dt-more button').forEach(function (b) {
  b.addEventListener('click', function () {
    var d = document.getElementById(b.getAttribute('aria-controls')); var open = !d.classList.contains('open');
    d.classList.toggle('open', open); b.setAttribute('aria-expanded', open); b.textContent = open ? '상세 접기' : '상세 모두 보기';
    if (!open) d.scrollIntoView({ block: 'start' });
  });
});
