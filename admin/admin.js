// 넘버원기프트 관리자 시연. 서버 없이 localStorage(홈페이지 미리보기와 같은 저장소).
// 묶음·이름·순서는 관리자 기준(견적형). 입금·계산서와 거래처는 계약 범위가 정해진 뒤에 넣는다.
(function () {
  var D = window.NG_DEF, ROOT = document.body.dataset.root;
  var LS = { get: function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { alert('이 브라우저의 저장 공간이 찼습니다. 쓰지 않는 사진을 지운 뒤 다시 저장해 주세요.'); return false; } } };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var br = function (t) { return esc(t).replace(/\n/g, '<br>'); };
  var won = function (n) { return Number(n || 0).toLocaleString('ko-KR'); };
  var day = function (o) { return new Date(Date.now() + 9 * 36e5 + (o || 0) * 864e5).toISOString().slice(0, 10); };
  var when = function (t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('ko-KR') + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
  var clone = function (x) { return JSON.parse(JSON.stringify(x)); };
  var role = function () { return sessionStorage.getItem('ng_role') === 'editor' ? 'editor' : 'admin'; };
  var WHO = { admin: '관리자', editor: '편집자' };
  var STEPS = ['새 문의', '견적 보냄', '시안 보냄', '확정', '제작', '발송', '끝', '스팸'];
  var SEASON = { '': '자동(달에 따라)', winter: '겨울', summer: '여름', always: '사계절' };
  var EXTAG = '<span class="ex">예시</span>';

  // ── 저장과 변경 기록: 전·후 값을 남기고 되돌릴 수 있게
  var site = function () { return LS.get('ng_site', {}); };
  function read(k) { if (k === 'season') return LS.get('ng_season_pin', ''); if (k === 'cases') return LS.get('ng_cases', []); var p = k.split('.'), o = site()[p[0]]; return (p[1] ? (o || {})[p[1]] : o); }
  function put(k, v) {
    if (k === 'season') return LS.set('ng_season_pin', v || ''); if (k === 'cases') return LS.set('ng_cases', v || []);
    var s = site(), p = k.split('.'); if (p[1]) { s[p[0]] = s[p[0]] || {}; if (v == null) delete s[p[0]][p[1]]; else s[p[0]][p[1]] = v; } else if (v == null) delete s[k]; else s[k] = v; return LS.set('ng_site', s);
  }
  function log(t, b, a, undo) { var l = LS.get('ng_log', []); l.unshift({ id: Date.now().toString(36) + l.length, at: new Date().toISOString(), who: WHO[role()], t: t, b: b, a: a, undo: undo }); LS.set('ng_log', l.slice(0, 200)); }
  function save(k, v, t, b, a) { var prev = read(k); if (JSON.stringify(prev) === JSON.stringify(v)) return false; prev = prev == null ? null : clone(prev); if (!put(k, v)) return false; log(t, b, a, { k: k, prev: prev, next: v == null ? null : clone(v) }); return true; }

  // ── 사진: 폭 900px 로 줄여 보관함에 둔다
  function photo(file, cb) {
    if (!file) return; if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) { alert('그림 파일(PNG·JPG·WEBP)을 골라 주세요.'); return; }
    var u = URL.createObjectURL(file), im = new Image();
    im.onerror = function () { alert('그림 파일을 읽지 못했습니다.'); };
    im.onload = function () { var r = Math.min(1, 900 / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * r); c.height = Math.round(im.naturalHeight * r); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); var all = LS.get('ng_img', {}), id = 'i' + Date.now().toString(36); all[id] = c.toDataURL('image/jpeg', .82); if (LS.set('ng_img', all)) cb(id); };
    im.src = u;
  }
  var img = function (id) { return LS.get('ng_img', {})[id] || ''; };

  // ── 견적 요청
  var EX = [
    { no: 'N-예시-003', at: day(-1) + 'T09:10:00', item: '텀블러·머그컵', qty: '120', due: day(12), contact: '010-○○○○-1234', org: '○○고등학교', name: '○○○ 선생님', budget: '개당 1만 원 안쪽', code: '', logo: '학교 로고, 개교 50주년 문구', memo: '후불, 견적서 필요', status: '새 문의', src: '네이버', example: true },
    { no: 'N-예시-002', at: day(-3) + 'T14:30:00', item: '다이어리·달력', qty: '500', due: day(5), contact: 'team○○@○○.or.kr', org: '○○복지재단', name: '○○○ 주임', budget: '', code: '', logo: '', memo: '탁상 달력', status: '시안 보냄', src: '직접', example: true },
    { no: 'N-예시-001', at: day(-8) + 'T11:00:00', item: '우산', qty: '300', due: day(2), contact: '02-○○○-1234', org: '노원○○재단', name: '○○○ 대리', budget: '', code: '372301', logo: '재단 로고 1도', memo: '', status: '확정', src: 'AI 답변', example: true },
  ];
  function quotes() { var st = LS.get('ng_qstatus', {}), gone = LS.get('ng_qgone', []), nt = LS.get('ng_qnotes', {}); return LS.get('ng_quotes', []).concat(clone(EX)).filter(function (q) { return gone.indexOf(q.no) < 0; }).map(function (q) { if (st[q.no]) q.status = st[q.no]; q.notes = nt[q.no] || []; return q; }); }
  function setStep(q, to) { if (q.status === to) return; var st = LS.get('ng_qstatus', {}); st[q.no] = to; LS.set('ng_qstatus', st); log(q.no + ' 단계', q.status, to); }
  var proofs = function () { return LS.get('ng_proofs', []).filter(function (p) { return !p.example; }); };
  var pending = function () { return LS.get('ng_pending', []); };
  var stC = function (s) { return s === '새 문의' || s === '수정 요청' ? 'new' : (s === '확정' || s === '끝' || s === '발송') ? 'done' : ''; };
  var badge = function (s) { return '<span class="st ' + stC(s) + '">' + esc(s) + '</span>'; };

  // ── 메뉴
  var MENU = [['', [['dash', '대시보드']]], ['고객', [['quotes', '견적 요청'], ['notify', '알림 설정']]], ['견적', [['proofs', '시안']]], ['콘텐츠', [['cases', '납품 사례'], ['faq', '자주 묻는 질문']]], ['분석', [['monitor', '검색·유입'], ['convert', '견적 전환'], ['links', '홍보 링크']]], ['홈페이지 설정', [['products', '상품·카탈로그'], ['slides', '메인 슬라이드'], ['popups', '팝업·공지'], ['hours', '상담 시간'], ['biz', '사업자 정보'], ['connect', '외부 연동(그로스AX)'], ['copy', '문구 수정'], ['log', '변경 기록']]]];
  var EDITOR = ['faq'];
  var cur = '', page = 0;
  function menu() {
    var n = { quotes: quotes().filter(function (q) { return q.status === '새 문의'; }).length, proofs: proofs().filter(function (p) { return p.status === '수정 요청'; }).length, faq: role() === 'admin' ? pending().length : 0 };
    $('#menu').innerHTML = MENU.map(function (g) {
      var it = g[1].filter(function (m) { return role() === 'admin' || EDITOR.indexOf(m[0]) >= 0; }); if (!it.length) return '';
      return (g[0] ? '<p class="grp">' + g[0] + '</p>' : '') + it.map(function (m) { return '<a href="#' + m[0] + '" data-v="' + m[0] + '"' + (m[0] === cur ? ' class="on" aria-current="page"' : '') + '>' + m[1] + (n[m[0]] ? ' <span class="cnt" aria-label="처리할 일 ' + n[m[0]] + '건">' + n[m[0]] + '</span>' : '') + '</a>'; }).join('');
    }).join('') + '<div class="side-f"><p>' + (role() === 'admin' ? '관리자' : '편집자') + '로 보는 중</p><button type="button" id="roleB">' + (role() === 'admin' ? '편집자 화면 보기' : '관리자 화면 보기') + '</button><button type="button" id="logout">로그아웃</button></div>';
    $('#roleB').onclick = function () { sessionStorage.setItem('ng_role', role() === 'admin' ? 'editor' : 'admin'); go(role() === 'admin' ? 'dash' : 'faq'); };
    $('#logout').onclick = function () { sessionStorage.removeItem('ng_admin'); sessionStorage.removeItem('ng_role'); location.reload(); };
  }
  function go(v) { if (location.hash === '#' + v) show(v); else location.hash = v; }
  function show(v, arg) { if (!V[v] || (role() === 'editor' && EDITOR.indexOf(v) < 0)) v = role() === 'editor' ? 'faq' : 'dash'; if (v !== cur) page = 0; cur = v; V[v](arg); menu(); fold(false); }
  function fold(o) { $('.side').classList.toggle('open', o); $('#mbtn').setAttribute('aria-expanded', o); }
  $('#mbtn').onclick = function () { fold(!$('.side').classList.contains('open')); };
  var view = function (h) { $('#view').innerHTML = h; };
  var head = function (t, d) { return '<h1>' + t + '</h1><p class="desc">' + d + '</p>'; };
  var ok = function (t) { var m = $('#msg'); if (m) m.textContent = t; };
  var MSG = '<p id="msg" class="ok" role="status"></p>';
  var SAVED = '저장했습니다. 홈페이지를 새로 고치면 보입니다.';
  var on = function (sel, ev, f) { $$(sel, $('#view')).forEach(function (e) { e.addEventListener(ev, function (x) { f(e, x); }); }); };
  var pager = function (n) { var c = Math.ceil(n / 20); if (c < 2) return ''; var h = ''; for (var i = 0; i < c; i++) h += '<button type="button" data-pg="' + i + '"' + (i === page ? ' aria-current="page"' : '') + '>' + (i + 1) + '</button>'; return '<div class="pager">' + h + '</div>'; };
  var tabs = function (list, sel) { return '<div class="tabs" role="group">' + list.map(function (t) { return '<button type="button" data-tab="' + esc(t[0]) + '" aria-pressed="' + (t[0] === sel) + '">' + esc(t[1]) + (t[2] == null ? '' : ' <span>' + t[2] + '</span>') + '</button>'; }).join('') + '</div>'; };
  var arrows = function (i, n) { return '<button type="button" class="mv" data-up="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="위로">▲</button><button type="button" class="mv" data-dn="' + i + '"' + (i < n - 1 ? '' : ' disabled') + ' aria-label="아래로">▼</button>'; };
  var swap = function (l, i, j) { l = clone(l); var x = l[i]; l[i] = l[j]; l[j] = x; return l; };
  var S = { qtab: '전체', prod: D.items[0][0], range: 7, edit: null };

  // ── 로그인(시연 계정)
  $('#lf').addEventListener('submit', function (e) { e.preventDefault(); if (this.id.value === 'numberone' && this.pw.value === 'demo1234') { sessionStorage.setItem('ng_admin', '1'); boot(); } else $('.err', this).hidden = false; });
  function boot() {
    $('#login').hidden = true; $('#app').hidden = false;
    if (LS.get('ng_copy', {}).heroSub) localStorage.removeItem('ng_copy'); // 없어진 첫 화면 문장
    window.addEventListener('hashchange', function () { show(location.hash.slice(1)); $('#view').focus({ preventScroll: true }); scrollTo(0, 0); });
    show(location.hash.slice(1) || (/\/monitor\/?$/.test(location.pathname) ? 'monitor' : 'dash'));
  }

  // ── 이 브라우저에서 실제로 센 것
  function counted(days) { var e = LS.get('ng_ev', {}), o = {}; Object.keys(e).forEach(function (d) { if (d >= day(1 - days)) Object.keys(e[d]).forEach(function (k) { o[k] = (o[k] || 0) + e[d][k]; }); }); return o; }
  var counts = function (o, pre) { return Object.keys(o).filter(function (k) { return k.indexOf(pre + '|') === 0; }).map(function (k) { return [k.slice(pre.length + 1), o[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); };
  var small = function (rows, h1, h2, empty) { return rows.length ? '<table><thead><tr><th>' + h1 + '</th><th class="num">' + h2 + '</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="num">' + won(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="none">' + empty + '</p>'; };

  var V = {
    dash: function () {
      var q = quotes(), pr = proofs(), nw = q.filter(function (x) { return x.status === '새 문의'; }), fix = pr.filter(function (x) { return x.status === '수정 요청'; }), pd = pending();
      var todo = function (n, t, sub, v) { return '<div class="card' + (n ? ' hot' : '') + '"><div class="l">' + t + '</div><div class="n">' + n + '건</div><p>' + sub + '</p><a href="#' + v + '">전체 보기</a></div>'; };
      var soon = q.filter(function (x) { return ['끝', '스팸', '발송'].indexOf(x.status) < 0 && x.due; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; }).slice(0, 5);
      var s = window.NGStats(), R = [['0', '오늘'], ['1', '어제'], ['7', '7일'], ['30', '30일'], ['90', '90일'], ['all', '전체']], r = String(S.range);
      var inR = function (d) { return r === 'all' || (r === '0' ? d === day() : r === '1' ? d === day(-1) : d >= day(-r) && d < day()); };
      var sum = function (rows, k) { return rows.reduce(function (n, x) { return n + (inR(x.day) ? x[k] : 0); }, 0); };
      var c = counted(7), sr = LS.get('ng_search', {});
      view(head('대시보드', '새로 들어온 견적 요청과 답을 기다리는 시안부터 보입니다.') +
        '<h2>처리할 일</h2><div class="cards three">' + todo(nw.length, '견적 연락 대기', nw.length ? '가장 오래된 요청은 ' + when(nw[nw.length - 1].at) + '에 들어왔습니다' : '새로 들어온 요청이 없습니다', 'quotes') + todo(fix.length, '시안 고치기', '손님이 고쳐 달라고 하신 시안', 'proofs') + todo(pd.length, '글 승인 대기', '편집자가 고친 자주 묻는 질문', 'faq') + '</div>' +
        '<h2>받으실 날짜가 가까운 순서</h2>' + (soon.length ? '<table class="wide"><thead><tr><th>받을 날</th><th>접수 번호</th><th>기관·회사</th><th>품목·수량</th><th>단계</th></tr></thead><tbody>' + soon.map(function (x) { return '<tr><td>' + esc(x.due) + '</td><td><button class="lk" data-q="' + esc(x.no) + '">' + esc(x.no) + '</button>' + (x.example ? EXTAG : '') + '</td><td>' + esc(x.org || '-') + '</td><td>' + esc(x.item) + ' ' + esc(x.qty) + '개</td><td>' + badge(x.status) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="none">진행 중인 요청이 없습니다.</p>') +
        '<h2>이용 현황' + EXTAG + '</h2>' + tabs(R, r) + '<div class="cards">' + [['방문', sum(s.traffic, 'sessions'), ''], ['쪽 조회', sum(s.traffic, 'views'), ''], ['견적 요청', sum(s.leads, 'count'), '건'], ['전화·견적·쇼핑몰 단추 누름', sum(s.bookingClicks, 'count'), '번']].map(function (x) { return '<div class="card"><div class="l">' + x[0] + '</div><div class="n">' + won(x[1]) + x[2] + '</div></div>'; }).join('') + '</div><p class="hint">홈페이지를 공개하면 실제 숫자로 바뀝니다. 예시는 90일 치까지 있습니다.</p>' +
        '<div class="split two"><div><h2>누른 단추와 자리(7일)</h2>' + small(counts(c, 'btn').slice(0, 8), '단추와 자리', '누름', '아직 누른 단추가 없습니다. 홈페이지에서 견적 요청 단추를 눌러 보세요.') + '</div><div><h2>상품 찾기에 넣은 말</h2>' + small(Object.keys(sr).map(function (k) { return [k, sr[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8), '찾은 말', '횟수', '아직 찾은 말이 없습니다.') + '</div></div><p class="hint">위 두 표는 이 브라우저에서 실제로 센 숫자입니다. 상품 찾기 결과는 쇼핑몰에서 보여 주므로 답이 있었는지는 알 수 없습니다.</p>' +
        '<h2>홈페이지 고치기</h2><p class="jump">' + [['products', '상품·카탈로그'], ['slides', '메인 슬라이드'], ['popups', '팝업·공지'], ['hours', '상담 시간'], ['biz', '사업자 정보']].map(function (x) { return '<a href="#' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</p>');
      on('[data-tab]', 'click', function (b) { S.range = b.dataset.tab; V.dash(); $('[data-tab="' + S.range + '"]').focus(); });
      on('[data-q]', 'click', function (b) { S.edit = b.dataset.q; S.qtab = '전체'; go('quotes'); });
    },

    quotes: function () {
      var all = quotes(), tab = S.qtab, q = all.filter(function (x) { return tab === '전체' || x.status === tab; }), c = all.filter(function (x) { return x.no === S.edit; })[0];
      if (page * 20 >= q.length) page = 0;
      view(head('견적 요청', '홈페이지에서 보낸 견적 요청이 들어옵니다. 번호를 누르면 자세한 내용과 처리 메모가 열립니다.') +
        tabs([['전체', '전체', all.length]].concat(STEPS.map(function (s) { return [s, s, all.filter(function (x) { return x.status === s; }).length]; })), tab) +
        (c ? detail(c) : '') +
        (q.length ? '<table class="wide"><thead><tr><th><input type="checkbox" id="ckAll" aria-label="모두 고르기"></th><th>접수</th><th>신청자</th><th>품목·수량</th><th>받을 날</th><th>유입</th><th>단계</th><th>메모</th></tr></thead><tbody>' + q.slice(page * 20, page * 20 + 20).map(function (x) { return '<tr' + (c && x.no === c.no ? ' class="sel"' : '') + '><td><input type="checkbox" class="ck" value="' + esc(x.no) + '" aria-label="' + esc(x.no) + ' 고르기"></td><td><button class="lk" data-q="' + esc(x.no) + '">' + esc(x.no) + '</button>' + (x.example ? EXTAG : '') + '<br><span class="muted">' + when(x.at) + '</span></td><td>' + esc(x.org || '-') + '<br><span class="muted">' + esc(x.name) + '</span></td><td>' + esc(x.item) + '<br>' + esc(x.qty) + '개</td><td>' + esc(x.due) + '</td><td>' + esc(x.src || '직접') + '</td><td>' + badge(x.status) + '</td><td class="num">' + (x.notes.length || '-') + '</td></tr>'; }).join('') + '</tbody></table>' + pager(q.length) + '<div class="row"><button type="button" class="btn line sm" id="del">고른 것 지우기</button><button type="button" class="btn line sm" id="csv">엑셀로 받기</button></div>' : '<p class="none">이 단계의 견적 요청이 없습니다.</p>'));
      on('[data-tab]', 'click', function (b) { S.qtab = b.dataset.tab; page = 0; V.quotes(); });
      on('[data-pg]', 'click', function (b) { page = +b.dataset.pg; V.quotes(); });
      on('button[data-q]', 'click', function (b) { S.edit = b.dataset.q; V.quotes(); $('.panel.q').scrollIntoView({ block: 'nearest' }); });
      if ($('#ckAll')) $('#ckAll').onchange = function () { var v = this.checked; $$('.ck').forEach(function (x) { x.checked = v; }); };
      if ($('#del')) $('#del').onclick = function () { var ids = $$('.ck:checked').map(function (x) { return x.value; }); if (!ids.length) { alert('지울 요청을 먼저 골라 주세요.'); return; } if (!confirm(ids.length + '건을 지울까요? 지운 요청은 되돌릴 수 없습니다.')) return; LS.set('ng_quotes', LS.get('ng_quotes', []).filter(function (x) { return ids.indexOf(x.no) < 0; })); LS.set('ng_qgone', LS.get('ng_qgone', []).concat(ids.filter(function (x) { return /예시/.test(x); }))); ['ng_qnotes', 'ng_qstatus'].forEach(function (k) { var o = LS.get(k, {}); ids.forEach(function (i) { delete o[i]; }); LS.set(k, o); }); LS.set('ng_proofs', LS.get('ng_proofs', []).filter(function (x) { return x.example || ids.indexOf(x.no) < 0; })); log('견적 요청 ' + ids.length + '건 지움', ids.join(', '), ''); if (ids.indexOf(S.edit) >= 0) S.edit = null; show('quotes'); };
      if ($('#csv')) $('#csv').onclick = function () { var H = [['no', '접수 번호'], ['at', '접수한 때'], ['status', '단계'], ['org', '기관·회사'], ['name', '담당자'], ['contact', '연락처'], ['item', '품목'], ['qty', '수량'], ['due', '받을 날'], ['budget', '예산'], ['code', '상품 번호'], ['logo', '로고·문구'], ['memo', '남긴 말'], ['src', '유입']]; var cell = function (v) { v = String(v == null ? '' : v); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }; var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + [H.map(function (h) { return h[1]; })].concat(q.map(function (x) { return H.map(function (h) { return x[h[0]]; }); })).map(function (r) { return r.map(cell).join(','); }).join('\r\n')], { type: 'text/csv' })); a.download = '견적요청_' + day() + '.csv'; a.click(); log('견적 요청 ' + q.length + '건 엑셀로 받음', '', ''); };
      if (!c) return;
      $('#stSel').onchange = function () { setStep(c, this.value); show('quotes'); };
      $('#addN').onclick = function () { var t = $('#note').value.trim(); if (!t) return; var o = LS.get('ng_qnotes', {}); o[c.no] = (o[c.no] || []).concat({ at: new Date().toISOString(), who: WHO[role()], t: t }); LS.set('ng_qnotes', o); log(c.no + ' 처리 메모', '', t); show('quotes'); };
      $('#closeQ').onclick = function () { S.edit = null; V.quotes(); };
      $('#pfile').onchange = function () { photo(this.files[0], function (id) { mkProof(c, id, $('#pspec').value.trim()); }); };
    },

    proofs: function () {
      var pr = proofs();
      view(head('시안', '손님이 \'이대로 진행\'이나 \'고쳐 주세요\'를 누르면 여기에 보입니다. 시안은 견적 요청 상세에서 올립니다.') +
        (pr.length ? '<table class="wide"><thead><tr><th>접수 번호</th><th>시안</th><th>손님 확인 번호</th><th>상태</th><th>손님 답</th></tr></thead><tbody>' + pr.map(function (x) { return '<tr><td><button class="lk" data-q="' + esc(x.no) + '">' + esc(x.no) + '</button></td><td>' + (img(x.img) ? '<img class="th" src="' + img(x.img) + '" alt="올린 시안">' : '') + esc(x.title) + '</td><td>' + esc(x.pin) + '</td><td>' + badge(x.status) + '</td><td>' + ((x.log || []).map(esc).join('<br>') || '-') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="none">아직 올린 시안이 없습니다. 견적 요청에서 접수 번호를 누르고 시안 그림을 올려 주세요.</p>') +
        '<p class="hint">쇼핑몰의 인쇄교정자료실 글은 그대로 두고, 새 시안부터 여기로 받습니다.</p>');
      on('[data-q]', 'click', function (b) { S.edit = b.dataset.q; S.qtab = '전체'; go('quotes'); });
    },

    notify: function () {
      var n = Object.assign({ staff: false, guest: false, way: '문자', to: '', text: '견적 요청을 받았습니다. 접수 번호는 {번호}입니다. 확인하고 연락드리겠습니다.' }, LS.get('ng_notify', {})), h = LS.get('ng_sent', []);
      view(head('알림 설정', '견적 요청이 들어오면 담당자에게 알리고, 손님께 접수 안내를 보냅니다.') +
        '<div class="panel form"><label class="ck1"><input type="checkbox" id="nS"' + (n.staff ? ' checked' : '') + '> 새 견적 요청이 들어오면 담당자에게 알림</label><label>담당자에게 알리는 방법<select id="nW">' + ['문자', '카카오 알림톡', '메일'].map(function (x) { return '<option' + (x === n.way ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label><label>받을 번호나 메일<input id="nT" value="' + esc(n.to) + '" autocomplete="off"></label><label class="ck1"><input type="checkbox" id="nG"' + (n.guest ? ' checked' : '') + '> 손님께 접수 안내 보내기</label><label>손님께 보내는 글<textarea id="nX" rows="3">' + esc(n.text) + '</textarea></label><p class="hint">{번호}는 접수 번호로 바뀝니다.</p><div class="row"><button type="button" class="btn blue" id="nSave">저장</button><button type="button" class="btn line" data-test="담당자 알림">담당자 알림 테스트</button><button type="button" class="btn line" data-test="손님 접수 안내">손님 안내 테스트</button></div>' + MSG + '</div>' +
        '<h2>최근 발송 기록</h2>' + (h.length ? '<table><thead><tr><th>때</th><th>종류</th><th>받는 곳</th><th>결과</th></tr></thead><tbody>' + h.map(function (x) { return '<tr><td>' + when(x.at) + '</td><td>' + esc(x.k) + '</td><td>' + esc(x.to) + '</td><td>' + esc(x.r) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="none">아직 보낸 알림이 없습니다.</p>') + '<p class="hint">시연에서는 문자나 메일이 나가지 않습니다. 실제 발송은 운영 서버와 발송 계정을 붙인 뒤부터 됩니다.</p>');
      var grab = function () { return { staff: $('#nS').checked, guest: $('#nG').checked, way: $('#nW').value, to: $('#nT').value.trim(), text: $('#nX').value.trim() }; };
      $('#nSave').onclick = function () { var v = grab(), f = function (x) { return '담당자 ' + (x.staff ? x.way : '끔') + ', 손님 ' + (x.guest ? '보냄' : '끔'); }; LS.set('ng_notify', v); log('알림 설정', f(n), f(v)); n = v; ok('저장했습니다.'); menu(); };
      on('[data-test]', 'click', function (b) { var v = grab(), to = b.dataset.test === '담당자 알림' ? v.to : '시험 손님'; if (!to) { ok('받을 번호나 메일을 먼저 적어 주세요.'); return; } h.unshift({ at: new Date().toISOString(), k: b.dataset.test, to: to === '시험 손님' ? to : to.replace(/^(.{3}).*(.{2})$/, '$1****$2'), r: '보내지 않음(시연)' }); LS.set('ng_sent', h.slice(0, 20)); V.notify(); ok('시연이라 보내지 않고 기록만 남겼습니다.'); });
    },

    cases: function () {
      var cs = read('cases');
      view(head('납품 사례', '엑셀의 납품 기록을 복사해 붙여 넣으면 홈페이지 납품 사례 쪽에 표로 보입니다.') +
        '<div class="panel form wide1"><p class="hint">칸 순서: 납품일 · 납품처 · 기관 갈래 · 품목 · 수량 · 인쇄 · 금액 · 이름 공개(예/아니오) · 금액 공개(예/아니오) · 메모</p><textarea id="paste" rows="6" aria-label="납품 기록 붙여 넣기" placeholder="여기에 붙여 넣기"></textarea><div class="row"><button type="button" class="btn blue" id="pBtn">기록 넣기</button><span class="muted">이름 공개가 \'예\'가 아니면 홈페이지에는 기관 갈래만 보입니다. 금액은 홈페이지에 싣지 않습니다.</span></div>' + MSG + '</div>' +
        '<h2>들어간 기록 ' + cs.length + '건</h2>' + (cs.length ? '<table class="wide"><thead><tr><th>납품일</th><th>납품처</th><th>갈래</th><th>품목</th><th>수량</th><th>인쇄</th><th>이름 공개</th><th>관리</th></tr></thead><tbody>' + cs.slice(page * 20, page * 20 + 20).map(function (c, i) { return '<tr>' + [0, 1, 2, 3, 4, 5].map(function (k) { return '<td>' + esc(c[k]) + '</td>'; }).join('') + '<td>' + (String(c[7]).trim() === '예' ? '예' : '아니오') + '</td><td><button type="button" class="lk" data-del="' + (page * 20 + i) + '">지우기</button></td></tr>'; }).join('') + '</tbody></table>' + pager(cs.length) : '<p class="none">아직 넣은 납품 기록이 없습니다.</p>'));
      $('#pBtn').onclick = function () { var raw = $('#paste').value.split(/\r?\n/).filter(function (l) { return l.trim(); }), rows = raw.map(function (l) { return l.split('\t'); }).filter(function (r) { return r.length >= 5 && /\d/.test(r[0]); }); if (!rows.length) { ok('읽을 수 있는 줄이 없습니다. 엑셀에서 칸째 복사해 주세요.'); return; } save('cases', rows.concat(cs), '납품 기록 ' + rows.length + '건 넣음', cs.length + '건', cs.length + rows.length + '건'); show('cases'); ok(rows.length + '건을 넣었습니다.' + (raw.length > rows.length ? ' 날짜가 없거나 칸이 모자란 ' + (raw.length - rows.length) + '줄은 뺐습니다.' : '')); };
      on('[data-del]', 'click', function (b) { var c = cs[+b.dataset.del]; if (confirm('이 납품 기록을 지울까요? 변경 기록에서 되돌릴 수 있습니다.')) { save('cases', cs.filter(function (x, i) { return i !== +b.dataset.del; }), '납품 기록 지움', [c[0], c[3], c[4]].join(' '), ''); show('cases'); } });
      on('[data-pg]', 'click', function (b) { page = +b.dataset.pg; V.cases(); });
    },

    faq: function () {
      var f = site().faq || {}, pd = pending(), ed = role() === 'editor', now = function (x) { return f[x.k] || { q: x.q, a: x.a }; };
      var c = D.faq.filter(function (x) { return x.k === S.faq; })[0];
      view(head('자주 묻는 질문', ed ? '고친 글은 승인 대기로 들어가고, 관리자가 승인하면 홈페이지에 보입니다.' : '저장하면 홈페이지에 반영됩니다. 편집자가 고친 글은 승인해야 나갑니다.') +
        (pd.length ? '<h2>승인 대기 ' + pd.length + '건</h2>' + pd.map(function (p, i) { return '<div class="panel pend"><p><b>' + esc(p.v.q) + '</b><span class="muted">' + when(p.at) + ' 편집자</span></p><div class="ba"><div><span>지금</span>' + br(p.b.a) + '</div><div><span>고친 글</span>' + br(p.v.a) + '</div></div>' + (ed ? '' : '<div class="row"><button type="button" class="btn blue sm" data-ok="' + i + '">승인</button><button type="button" class="btn line sm" data-no="' + i + '">돌려보내기</button></div>') + '</div>'; }).join('') : '') +
        (c ? '<div class="panel form" id="fe"><label>질문<input id="fq" value="' + esc(now(c).q) + '"></label><label>답<textarea id="fa" rows="5">' + esc(now(c).a) + '</textarea></label>' + (ed ? '' : '<label class="ck1"><input type="checkbox" id="fh"' + (now(c).hide ? ' checked' : '') + '> 홈페이지에서 숨기기</label>') + '<div class="row"><button type="button" class="btn blue" id="fs">' + (ed ? '승인 요청' : '저장') + '</button><button type="button" class="btn line" id="fc">닫기</button></div></div>' : '') + MSG +
        '<table><thead><tr><th>보이는 곳</th><th>질문</th><th>상태</th><th>관리</th></tr></thead><tbody>' + D.faq.map(function (x) { var v = now(x); return '<tr' + (x.k === S.faq ? ' class="sel"' : '') + '><td class="nowrap">' + esc(x.at) + '</td><td>' + esc(v.q) + '</td><td class="nowrap">' + (v.hide ? '숨김' : '보임') + '</td><td class="nowrap"><button type="button" class="lk" data-e="' + x.k + '">고치기</button></td></tr>'; }).join('') + '</tbody></table>');
      on('[data-e]', 'click', function (b) { S.faq = b.dataset.e; V.faq(); $('#fe').scrollIntoView({ block: 'nearest' }); $('#fq').focus(); });
      on('[data-ok]', 'click', function (b) { var p = pd.splice(+b.dataset.ok, 1)[0]; save('faq.' + p.k, p.v, '질문 답 승인', p.b.q + '\n' + p.b.a, p.v.q + '\n' + p.v.a); LS.set('ng_pending', pd); show('faq'); ok('승인했습니다. 홈페이지를 새로 고치면 보입니다.'); });
      on('[data-no]', 'click', function (b) { var p = pd.splice(+b.dataset.no, 1)[0]; LS.set('ng_pending', pd); log('질문 답 돌려보냄', p.v.a, p.b.a); show('faq'); });
      if (!c) return;
      $('#fc').onclick = function () { S.faq = null; V.faq(); };
      $('#fs').onclick = function () { var b = now(c), v = { q: $('#fq').value.trim(), a: $('#fa').value.trim() }; if ($('#fh') && $('#fh').checked) v.hide = true; if (!v.q || !v.a) { ok('질문과 답을 모두 적어 주세요.'); return; }
        if (ed) { LS.set('ng_pending', pd.filter(function (p) { return p.k !== c.k; }).concat({ k: c.k, b: b, v: v, at: new Date().toISOString() })); log('질문 답 승인 요청', b.a, v.a); } else save('faq.' + c.k, v, '질문 답', b.q + '\n' + b.a + (b.hide ? '\n(숨김)' : ''), v.q + '\n' + v.a + (v.hide ? '\n(숨김)' : ''));
        S.faq = null; show('faq'); ok(ed ? '승인 요청을 보냈습니다.' : SAVED); };
    },

    monitor: function () { window.NGMonitor(view, { esc: esc, visits: function () { return LS.get('ng_visits', {}); } }); },

    convert: function () {
      var c = counted(30), views = counts(c, 'visit').reduce(function (n, x) { return n + x[1]; }, 0), mine = LS.get('ng_quotes', []), all = quotes().filter(function (q) { return !q.example; }), at = function (i) { return all.filter(function (q) { var k = STEPS.indexOf(q.status); return k >= i && k < 7; }).length; };
      var row = function (l) { return l.map(function (x, i) { var p = i ? l[i - 1][1] : 0; return '<tr><th scope="row">' + x[0] + '</th><td class="num">' + won(x[1]) + '</td><td>' + (i && p ? Math.round(x[1] / p * 100) + '%' : '-') + '</td><td class="fb"><i style="width:' + (l[0][1] ? Math.min(100, x[1] / l[0][1] * 100) : 0) + '%"></i></td></tr>'; }).join(''); };
      var tbl = function (l) { return '<table class="fn"><thead><tr><th>단계</th><th class="num">횟수</th><th>앞 단계에서</th><th></th></tr></thead><tbody>' + row(l) + '</tbody></table>'; };
      var N = ['방문', '상품 보기', '견적 쪽 열기', '견적 요청 보냄', '견적 보냄', '시안 보냄', '확정'], ex = [1680, 980, 146, 22, 20, 15, 11];
      view(head('견적 전환', '방문한 손님이 어느 단계에서 멈추는지, 보낸 견적이 얼마나 확정되는지 봅니다.') + '<h2>한 달 흐름' + EXTAG + '</h2>' + tbl(N.map(function (n, i) { return [n, ex[i]]; })) +
        '<h2>이 브라우저에서 센 흐름(30일)</h2>' + tbl([[N[0], views], [N[1], c.item || 0], [N[2], c.form || 0], [N[3], c.sent || 0], [N[4], at(1)], [N[5], at(2)], [N[6], at(3)]]) + '<p class="hint">상품과 견적 쪽은 연 횟수를 세므로 방문보다 많을 수 있습니다. 확정은 확정·제작·발송·끝 단계를 합한 값입니다.</p>' +
        '<h2>들어온 길별 견적 요청</h2>' + small(counts(mine.reduce(function (o, q) { var k = 's|' + (q.src || '직접'); o[k] = (o[k] || 0) + 1; return o; }, {}), 's'), '들어온 길', '요청', '아직 이 브라우저에서 보낸 견적 요청이 없습니다.'));
    },

    links: function () {
      var l = LS.get('ng_links', []), base = new URL(ROOT, location.href).href, url = function (x) { return base + x.to + '?pl=' + x.code; };
      view(head('홍보 링크', '블로그, 인스타그램, 문자에 걸 링크를 만듭니다. 그 링크로 온 방문과 30일 안에 들어온 견적 요청을 셉니다.') +
        '<div class="panel form"><label>링크 이름<input id="lN" maxlength="30" placeholder="예: 12월 블로그 글"></label><label>들어갈 쪽<select id="lP">' + D.pages.filter(function (p) { return p[0] !== 'proof/'; }).map(function (p) { return '<option value="' + p[0] + '">' + esc(p[0] === 'about/' ? '회사 소개' : p[1]) + '</option>'; }).join('') + '</select></label><div class="row"><button type="button" class="btn blue" id="lB">링크 만들기</button></div>' + MSG + '</div>' +
        '<h2>만든 링크 ' + l.length + '개</h2>' + (l.length ? '<table class="wide"><thead><tr><th>이름</th><th>주소</th><th class="num">방문</th><th class="num">견적 요청</th><th>관리</th></tr></thead><tbody>' + l.map(function (x, i) { return '<tr><td>' + esc(x.name) + '</td><td class="url">' + esc(url(x)) + '</td><td class="num">' + (x.v || 0) + '</td><td class="num">' + (x.q || 0) + '</td><td class="nowrap"><button type="button" class="lk" data-cp="' + i + '">복사</button> <button type="button" class="lk" data-del="' + i + '">지우기</button></td></tr>'; }).join('') + '</tbody></table>' : '<p class="none">아직 만든 링크가 없습니다.</p>') + '<p class="hint">시연에서는 이 브라우저에서 연 것만 셉니다.</p>');
      $('#lB').onclick = function () { var n = $('#lN').value.trim(); if (!n) { ok('링크 이름을 적어 주세요.'); $('#lN').focus(); return; } l.unshift({ code: Math.random().toString(36).slice(2, 8).padEnd(4, 'x'), name: n, to: $('#lP').value, v: 0, q: 0 }); LS.set('ng_links', l); log('홍보 링크 만듦', '', n); show('links'); ok('링크를 만들었습니다.'); };
      on('[data-cp]', 'click', function (b) { navigator.clipboard.writeText(url(l[+b.dataset.cp])).then(function () { ok('주소를 복사했습니다.'); }, function () { ok('복사하지 못했습니다. 주소를 끌어서 복사해 주세요.'); }); });
      on('[data-del]', 'click', function (b) { var x = l[+b.dataset.del]; if (confirm('\'' + x.name + '\' 링크를 지울까요? 방문 숫자도 함께 지워집니다.')) { l.splice(+b.dataset.del, 1); LS.set('ng_links', l); log('홍보 링크 지움', x.name, ''); show('links'); } });
    },

    products: function () {
      var p = site().products || {}, list = D.products.filter(function (x) { return x.item === S.prod; });
      view(head('상품·카탈로그', '홈페이지에 보일 상품을 고르고 이름을 고칩니다. 가격은 쇼핑몰 값을 그대로 보여 주므로 여기서 고치지 않습니다.') +
        tabs(D.items.map(function (i) { return [i[0], i[1], D.products.filter(function (x) { return x.item === i[0]; }).length]; }), S.prod) + MSG +
        '<table class="wide"><thead><tr><th>상품 번호</th><th>홈페이지에 보이는 이름</th><th class="num">개당 가격</th><th>보이기</th><th>관리</th></tr></thead><tbody>' + list.map(function (x) { var v = p[x.id] || {}; return '<tr data-id="' + x.id + '"' + (v.hide ? ' class="off"' : '') + '><td><a href="' + ROOT + 'p/' + x.id + '/" target="_blank">' + x.id + '</a></td><td><input class="pn" value="' + esc(v.name || x.name) + '" aria-label="' + x.id + ' 이름"></td><td class="num nowrap">' + won(x.price) + '원<br><span class="muted">' + won(x.q) + '개 기준</span></td><td><input type="checkbox" class="ps" aria-label="' + x.id + ' 보이기"' + (v.hide ? '' : ' checked') + '></td><td><button type="button" class="btn line sm" data-sv>저장</button></td></tr>'; }).join('') + '</tbody></table>');
      on('[data-tab]', 'click', function (b) { S.prod = b.dataset.tab; V.products(); });
      on('[data-sv]', 'click', function (b) { var tr = b.closest('tr'), x = D.products.filter(function (y) { return y.id === tr.dataset.id; })[0], v = {}, o = p[x.id] || {}, n = $('.pn', tr).value.trim(); if (n && n !== x.name) v.name = n; if (!$('.ps', tr).checked) v.hide = true; var f = function (y) { return (y.name || x.name) + (y.hide ? ' (숨김)' : ''); }; var done = save('products.' + x.id, Object.keys(v).length ? v : null, '상품 ' + x.id, f(o), f(v)); show('products'); ok(done ? SAVED : '바뀐 내용이 없습니다.'); });
    },

    slides: function () {
      var l = site().slides || D.slides, i = S.slide, c = l[i], ss = read('season'), M = function (m) { return m ? m.split(',').join('·') + '월' : '항상'; };
      view(head('메인 슬라이드', '첫 화면 맨 위 배너의 순서와 글, 보일 달을 정합니다. 달을 고르면 그 달에만 보입니다.') + MSG +
        (c ? '<div class="panel form" id="se"><label>작은 글<input id="s_k" value="' + esc(c.k) + '"></label><label>큰 글 첫 줄<input id="s_t1" value="' + esc(c.t1) + '"></label><label>큰 글 둘째 줄<input id="s_t2" value="' + esc(c.t2) + '"></label><label>설명<input id="s_sub" value="' + esc(c.sub) + '"></label><fieldset><legend>보일 달(고르지 않으면 항상)</legend><div class="mon12">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) { return '<label><input type="checkbox" class="mm" value="' + m + '"' + (c.months.split(',').indexOf(String(m)) >= 0 ? ' checked' : '') + '>' + m + '월</label>'; }).join('') + '</div></fieldset><div class="lab">사진<div class="lib"><button type="button" data-pic="" aria-pressed="' + !c.pic + '"><img src="' + ROOT + 'assets/p/' + c.img + '.webp" alt="처음 사진"></button>' + Object.keys(LS.get('ng_img', {})).map(function (k) { return '<button type="button" data-pic="' + k + '" aria-pressed="' + (c.pic === k) + '"><img src="' + img(k) + '" alt="올린 사진"></button>'; }).join('') + '</div><label class="btn line sm file">사진 올리기<input type="file" id="s_f" accept="image/*"></label></div><div class="row"><button type="button" class="btn blue" id="sSave">저장</button><button type="button" class="btn line" id="sClose">닫기</button></div></div>' : '') +
        '<table class="wide"><thead><tr><th>순서</th><th>사진</th><th>글</th><th>보일 달</th><th>보이기</th><th>관리</th></tr></thead><tbody>' + l.map(function (s, n) { return '<tr' + (s.hide ? ' class="off"' : '') + '><td class="nowrap">' + arrows(n, l.length) + '</td><td><img class="th" src="' + (img(s.pic) || ROOT + 'assets/p/' + s.img + '.webp') + '" alt=""></td><td><b>' + esc(s.t1) + '</b><br>' + esc(s.t2) + '</td><td>' + M(s.months) + '</td><td><input type="checkbox" data-hide="' + n + '" aria-label="' + esc(s.t1) + ' 보이기"' + (s.hide ? '' : ' checked') + '></td><td><button type="button" class="lk" data-e="' + n + '">고치기</button></td></tr>'; }).join('') + '</tbody></table>' +
        '<h2>계절 진열</h2><div class="panel form"><p class="hint">배너 아래 상품 줄에 먼저 보일 계절입니다.</p><div class="radios">' + Object.keys(SEASON).map(function (k) { return '<label><input type="radio" name="ss" value="' + k + '"' + (k === ss ? ' checked' : '') + '> ' + SEASON[k] + '</label>'; }).join('') + '</div><p class="hint">자동이면 5~8월은 여름, 11~2월은 겨울, 나머지는 사계절 상품이 보입니다.</p></div>');
      var sv = function (v, t, b, a) { if (save('slides', v, t, b, a)) { show('slides'); ok(SAVED); } };
      on('[data-up]', 'click', function (b) { var n = +b.dataset.up; S.slide = null; sv(swap(l, n, n - 1), '슬라이드 순서', l[n].t1 + ' ' + (n + 1) + '번째', n + '번째'); });
      on('[data-dn]', 'click', function (b) { var n = +b.dataset.dn; S.slide = null; sv(swap(l, n, n + 1), '슬라이드 순서', l[n].t1 + ' ' + (n + 1) + '번째', n + 2 + '번째'); });
      on('[data-hide]', 'change', function (b) { var v = clone(l), n = +b.dataset.hide; if (b.checked) delete v[n].hide; else v[n].hide = true; if (!v.some(function (s) { return !s.hide; })) { b.checked = true; ok('배너는 하나 이상 보여야 합니다.'); return; } sv(v, '슬라이드 ' + l[n].t1, b.checked ? '숨김' : '보임', b.checked ? '보임' : '숨김'); });
      on('[data-e]', 'click', function (b) { S.slide = +b.dataset.e; V.slides(); $('#s_k').focus(); });
      on('input[name=ss]', 'change', function (r) { save('season', r.value, '계절 진열', SEASON[ss], SEASON[r.value]); show('slides'); ok(SAVED); });
      if (!c) return;
      var pic = c.pic || ''; on('[data-pic]', 'click', function (b) { pic = b.dataset.pic; $$('[data-pic]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); });
      $('#s_f').onchange = function () { photo(this.files[0], function (id) { var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<img alt="올린 사진" src="' + img(id) + '">'; $$('[data-pic]').forEach(function (x) { x.setAttribute('aria-pressed', false); }); b.setAttribute('aria-pressed', true); $('.lib').appendChild(b); pic = id; }); };
      $('#sClose').onclick = function () { S.slide = null; V.slides(); };
      $('#sSave').onclick = function () { var v = clone(l), s = v[i]; ['k', 't1', 't2', 'sub'].forEach(function (k) { s[k] = $('#s_' + k).value.trim(); }); if (!s.t1) { ok('큰 글 첫 줄을 적어 주세요.'); return; } s.months = $$('.mm:checked').map(function (x) { return x.value; }).join(','); if (pic) s.pic = pic; else delete s.pic; var f = function (x) { return [x.k, x.t1, x.t2, x.sub, M(x.months)].join(' / '); }; S.slide = null; sv(v, '슬라이드 고침', f(c), f(s)); };
    },

    popups: function () {
      var l = site().popups || [], i = S.pop, c = i === 'new' ? { kind: 'photo', on: true, title: '', text: '', from: day(), to: '' } : l[i];
      var state = function (p) { return !p.on ? '꺼짐' : p.from && p.from > day() ? '예정' : p.to && p.to < day() ? '끝남' : '보이는 중'; };
      view(head('팝업·공지', '첫 화면에 뜨는 사진 팝업과, 모든 쪽 맨 위에 보이는 한 줄 띠입니다. 사진 팝업은 세 장까지 보입니다.') + MSG + (c ? '<div class="panel form" id="pe"><label>종류<select id="p_kind"><option value="photo"' + (c.kind === 'photo' ? ' selected' : '') + '>사진 팝업</option><option value="band"' + (c.kind === 'band' ? ' selected' : '') + '>한 줄 띠</option></select></label><label>제목<input id="p_title" value="' + esc(c.title) + '"></label><label>내용<textarea id="p_text" rows="3">' + esc(c.text) + '</textarea></label><div class="two2"><label>보이기 시작<input type="date" id="p_from" value="' + esc(c.from) + '"></label><label>마지막 날<input type="date" id="p_to" value="' + esc(c.to) + '"></label></div><div class="lab">사진(사진 팝업)<div id="p_pic">' + (img(c.pic) ? '<img class="th big" src="' + img(c.pic) + '" alt="고른 사진">' : '<span class="muted">고른 사진 없음</span>') + '</div><label class="btn line sm file">사진 올리기<input type="file" id="p_f" accept="image/*"></label></div><label class="ck1"><input type="checkbox" id="p_on"' + (c.on ? ' checked' : '') + '> 켜기</label><div class="row"><button type="button" class="btn blue" id="pSave">저장</button><button type="button" class="btn line" id="pClose">닫기</button></div></div>' : '<div class="row top"><button type="button" class="btn blue" id="pNew">새 팝업·공지</button></div>') +
        (l.length ? '<table class="wide"><thead><tr><th>번호</th><th>제목</th><th>종류</th><th>기간</th><th>상태</th><th>순서</th><th>관리</th></tr></thead><tbody>' + l.map(function (p, n) { return '<tr><td>' + (n + 1) + '</td><td>' + esc(p.title) + '</td><td>' + (p.kind === 'band' ? '한 줄 띠' : '사진 팝업') + '</td><td class="nowrap">' + esc(p.from || '바로') + ' ~ ' + esc(p.to || '계속') + '</td><td>' + state(p) + '</td><td class="nowrap">' + arrows(n, l.length) + '</td><td class="nowrap"><button type="button" class="lk" data-e="' + n + '">고치기</button> <button type="button" class="lk" data-del="' + n + '">지우기</button></td></tr>'; }).join('') + '</tbody></table>' : '<p class="none">아직 만든 팝업이 없습니다.</p>'));
      var sv = function (v, t, b, a) { if (save('popups', v, t, b, a)) { show('popups'); ok(SAVED); } };
      if ($('#pNew')) $('#pNew').onclick = function () { S.pop = 'new'; V.popups(); $('#p_title').focus(); };
      on('[data-e]', 'click', function (b) { S.pop = +b.dataset.e; V.popups(); });
      on('[data-del]', 'click', function (b) { var n = +b.dataset.del; if (confirm('\'' + l[n].title + '\'을 지울까요? 변경 기록에서 되돌릴 수 있습니다.')) { S.pop = null; sv(l.filter(function (x, k) { return k !== n; }), '팝업 지움', l[n].title, ''); } });
      on('[data-up]', 'click', function (b) { var n = +b.dataset.up; S.pop = null; sv(swap(l, n, n - 1), '팝업 순서', l[n].title + ' ' + (n + 1) + '번째', n + '번째'); });
      on('[data-dn]', 'click', function (b) { var n = +b.dataset.dn; S.pop = null; sv(swap(l, n, n + 1), '팝업 순서', l[n].title + ' ' + (n + 1) + '번째', n + 2 + '번째'); });
      if (!c) return;
      var pic = c.pic; $('#p_f').onchange = function () { photo(this.files[0], function (id) { pic = id; $('#p_pic').innerHTML = '<img class="th big" src="' + img(id) + '" alt="고른 사진">'; }); };
      $('#pClose').onclick = function () { S.pop = null; V.popups(); };
      $('#pSave').onclick = function () { var p = { kind: $('#p_kind').value, title: $('#p_title').value.trim(), text: $('#p_text').value.trim(), from: $('#p_from').value, to: $('#p_to').value, on: $('#p_on').checked }; if (pic) p.pic = pic; if (!p.title) { ok('제목을 적어 주세요.'); return; } if (p.to && p.from > p.to) { ok('마지막 날이 시작보다 빠릅니다.'); return; } var v = clone(l); if (i === 'new') v.push(p); else v[i] = p; if (v.filter(function (x) { return x.kind === 'photo' && /보이는|예정/.test(state(x)); }).length > 3) { ok('사진 팝업은 세 장까지 켤 수 있습니다. 다른 팝업을 끄고 저장해 주세요.'); return; } var f = function (x) { return x.title + ' (' + state(x) + ')'; }, nw = i === 'new'; S.pop = null; sv(v, nw ? '팝업 만듦' : '팝업 고침', nw ? '' : f(c), f(p)); };
    },

    hours: function () {
      var h = site().hours || { rows: [{ name: '사무실', days: '평일', time: '09:00~18:00', memo: '점심 12:00~13:00' }, { name: '휴대전화', days: '주말·공휴일', time: '', memo: '사무실 상담은 쉼' }], notice: '' };
      var F = [['name', '표시 이름'], ['days', '요일'], ['time', '시간'], ['memo', '메모']], txt = function (x) { return x.rows.map(function (r) { return F.map(function (f) { return r[f[0]]; }).filter(Boolean).join(' '); }).concat(x.notice || []).join('\n'); };
      var line = function (r) { return '<tr>' + F.map(function (f) { return '<td><input data-k="' + f[0] + '" aria-label="' + f[1] + '" value="' + esc(r[f[0]]) + '"></td>'; }).join('') + '<td><button type="button" class="lk" data-rm>빼기</button></td></tr>'; };
      view(head('상담 시간', '바닥글과 회사 소개에 보이는 상담 시간입니다.') + '<table class="wide" id="ht"><thead><tr>' + F.map(function (f) { return '<th>' + f[1] + '</th>'; }).join('') + '<th>관리</th></tr></thead><tbody>' + h.rows.map(line).join('') + '</tbody></table><div class="row"><button type="button" class="btn line sm" id="hAdd">줄 추가</button></div><div class="panel form gap"><label>쉬는 날 안내<input id="hN" value="' + esc(h.notice) + '" placeholder="예: 설 연휴 2월 6일~9일은 쉽니다"></label><p class="warn">손님이 이 시간을 보고 전화합니다. 저장하기 전에 요일과 시간을 한 번 더 확인해 주세요. <a href="#faq">자주 묻는 질문</a>의 상담 시간 답도 함께 고쳐 주세요.</p><div class="row"><button type="button" class="btn blue" id="hS">저장</button></div>' + MSG + '</div>');
      $('#hAdd').onclick = function () { $('#ht tbody').insertAdjacentHTML('beforeend', line({})); $('#ht tbody tr:last-child input').focus(); };
      $('#ht').addEventListener('click', function (e) { if (e.target.matches('[data-rm]')) e.target.closest('tr').remove(); });
      $('#hS').onclick = function () { var v = { rows: $$('#ht tbody tr').map(function (tr) { var r = {}; $$('input', tr).forEach(function (i) { r[i.dataset.k] = i.value.trim(); }); return r; }).filter(function (r) { return r.name || r.days || r.time; }), notice: $('#hN').value.trim() }; if (!v.rows.length) { ok('한 줄은 있어야 합니다.'); return; } if (txt(v) === txt(h)) { ok('바뀐 내용이 없습니다.'); return; } save('hours', v, '상담 시간', txt(h), txt(v)); show('hours'); ok(SAVED); };
    },

    biz: function () {
      var o = site().biz || {}, F = [['name', '상호'], ['ceo', '대표'], ['bizno', '사업자등록번호'], ['mailorder', '통신판매업 신고'], ['addr', '주소'], ['tel', '대표 전화'], ['mobile', '휴대전화'], ['fax', '팩스'], ['email', '메일'], ['privacy', '개인정보 보호책임자'], ['healthfood', '건강식품 영업신고'], ['meddevice', '의료기기판매업 신고']];
      view(head('사업자 정보', '홈페이지 맨 아래와 회사 소개에 보이는 정보입니다. 전화번호는 홈페이지 전체에 함께 바뀝니다.') + '<div class="panel form">' + F.map(function (f) { return '<label>' + f[1] + '<input data-k="' + f[0] + '" value="' + esc(o[f[0]] || D.biz[f[0]]) + '"></label>'; }).join('') + '<p class="warn">법으로 꼭 적어야 하는 정보입니다. 저장하기 전에 등록증과 한 번 더 맞춰 주세요.</p><div class="row"><button type="button" class="btn blue" id="bS">저장</button></div>' + MSG + '</div>');
      $('#bS').onclick = function () { var v = {}, b = [], a = [], miss = ''; F.forEach(function (f) { var n = $('[data-k=' + f[0] + ']').value.trim(), was = o[f[0]] || D.biz[f[0]]; if (!n) miss = miss || f[1]; if (n !== D.biz[f[0]]) v[f[0]] = n; if (n !== was) { b.push(f[1] + ': ' + was); a.push(f[1] + ': ' + n); } }); if (miss) { ok(miss + ' 칸이 비어 있습니다.'); return; } if (!a.length) { ok('바뀐 내용이 없습니다.'); return; } save('biz', Object.keys(v).length ? v : null, '사업자 정보', b.join('\n'), a.join('\n')); show('biz'); ok(SAVED); };
    },

    connect: function () {
      view(head('외부 연동(그로스AX)', '그로스AX가 방문과 견적 요청 숫자를 읽어 갈 때 쓰는 열쇠를 관리합니다. 손님 이름과 연락처는 보내지 않습니다.') +
        '<h2>열쇠</h2><table class="wide"><thead><tr><th>번호</th><th>이름</th><th>권한</th><th>상태</th><th>마지막 사용</th><th>만든 날</th><th>관리</th></tr></thead><tbody><tr><td colspan="7" class="muted">아직 만든 열쇠가 없습니다.</td></tr></tbody></table><div class="row"><button type="button" class="btn blue" disabled>새 열쇠 만들기</button><span class="muted">홈페이지를 공개하고 운영 서버를 붙이면 여기서 직접 만드실 수 있습니다.</span></div>' +
        '<h2>보내는 숫자</h2><table><tbody>' + [['방문과 쪽 조회', '날짜, 쪽, 들어온 길별 횟수'], ['견적 요청', '날짜와 단계별 건수'], ['단추 누름', '전화·견적 요청·쇼핑몰 단추를 누른 횟수'], ['검색에 올라간 쪽', '구글·네이버에 올라갔는지'], ['AI 답변', '물어본 횟수, 링크와 이름이 나온 횟수']].map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table><h2>최근 그로스AX 변경 기록</h2><p class="none">아직 그로스AX가 바꾼 것이 없습니다.</p>');
    },

    copy: function () {
      var o = site().texts || {}, N = { use: '용도별 추천 소개 글', season: '시기별 추천 소개 글', order: '주문 방법 소개 글', institution: '기관·학교 안내 소개 글', cases: '납품 사례 소개 글', callH: '전화·견적 안내 칸 제목', callS: '전화·견적 안내 칸 설명' };
      view(head('문구 수정', '쪽마다 맨 위에 보이는 소개 글과, 아래쪽 전화·견적 안내 칸의 글을 고칩니다. 줄을 바꾸면 홈페이지에서도 줄이 바뀝니다.') + MSG + Object.keys(N).map(function (k) { return '<div class="panel form tx"><label>' + N[k] + '<textarea rows="2" data-k="' + k + '">' + esc(o[k] || D.texts[k]) + '</textarea></label><div class="row"><button type="button" class="btn blue sm" data-s="' + k + '">저장</button>' + (o[k] ? '<button type="button" class="btn line sm" data-r="' + k + '">처음 글로</button>' : '') + '</div></div>'; }).join('') + '<p class="hint">첫 화면 맨 위 글은 <a href="#slides">메인 슬라이드</a>에서 고칩니다.</p>');
      var sv = function (k, v) { var b = o[k] || D.texts[k]; if (save('texts.' + k, v === D.texts[k] ? null : v, N[k], b, v)) { show('copy'); ok(SAVED); } else ok('바뀐 내용이 없습니다.'); };
      on('[data-s]', 'click', function (b) { var v = $('[data-k=' + b.dataset.s + ']').value.trim(); if (!v) { ok('글을 적어 주세요.'); return; } sv(b.dataset.s, v); });
      on('[data-r]', 'click', function (b) { sv(b.dataset.r, D.texts[b.dataset.r]); });
    },

    log: function () {
      var l = LS.get('ng_log', []);
      view(head('변경 기록', '누가 언제 무엇을 바꿨는지 남습니다. 홈페이지 내용은 바꾸기 전으로 되돌릴 수 있습니다.') + MSG + (l.length ? '<table class="wide"><thead><tr><th>때</th><th>누가</th><th>무엇을</th><th>바꾸기 전</th><th>바꾼 뒤</th><th>관리</th></tr></thead><tbody>' + l.slice(page * 20, page * 20 + 20).map(function (x) { return '<tr><td class="nowrap">' + (when(x.at) || esc(x.at)) + '</td><td class="nowrap">' + esc(x.who) + '</td><td>' + esc(x.t) + '</td><td class="cut">' + (br(x.b) || '-') + '</td><td class="cut">' + (br(x.a) || '-') + '</td><td class="nowrap">' + (x.undo ? x.done ? '되돌림' : '<button type="button" class="lk" data-u="' + x.id + '">되돌리기</button>' : '-') + '</td></tr>'; }).join('') + '</tbody></table>' + pager(l.length) : '<p class="none">아직 바꾼 것이 없습니다.</p>'));
      on('[data-pg]', 'click', function (b) { page = +b.dataset.pg; V.log(); });
      on('[data-u]', 'click', function (b) { var x = l.filter(function (y) { return y.id === b.dataset.u; })[0], c = read(x.undo.k); if (JSON.stringify(c == null ? null : c) !== JSON.stringify(x.undo.next)) { ok('그 뒤에 같은 곳을 또 바꿔서 되돌릴 수 없습니다. 더 나중 기록부터 되돌려 주세요.'); return; } put(x.undo.k, x.undo.prev); x.done = true; LS.set('ng_log', l); log(x.t + ' 되돌림', x.a, x.b, { k: x.undo.k, prev: x.undo.next, next: x.undo.prev }); show('log'); ok('되돌렸습니다. 홈페이지를 새로 고치면 보입니다.'); });
    },
  };

  function detail(c) {
    var lf = c.logoFile && /^https:\/\/|^http:\/\/127\.0\.0\.1/.test(c.logoFile.url) ? c.logoFile : null, pr = proofs().filter(function (p) { return p.no === c.no; })[0];
    return '<div class="panel q"><div class="qh"><h2>' + esc(c.no) + (c.example ? EXTAG : '') + '</h2><button type="button" class="lk" id="closeQ">닫기</button></div><div class="split two"><dl>' +
      [['기관·회사', c.org], ['담당자', c.name], ['연락처', c.contact], ['품목', c.item], ['수량', c.qty + '개'], ['받을 날', c.due], ['예산', c.budget], ['쇼핑몰 상품 번호', c.code], ['로고·문구', c.logo], ['남긴 말', c.memo], ['유입', c.src || '직접'], ['소식 받기', c.ad ? '동의' : '-']].map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1] || '-') + '</dd>'; }).join('') +
      (lf ? '<dt>로고 파일</dt><dd class="lfile">' + (/^image\/(png|jpeg|gif|webp)$/.test(lf.type) ? '<img src="' + esc(lf.url) + '" alt="손님이 보낸 로고" width="140"><br>' : '') + '<a href="' + esc(lf.url) + '" target="_blank" rel="noopener">' + esc(lf.name) + ' 받기</a> <span class="muted">' + Math.max(1, Math.round(lf.size / 1024)) + 'KB</span></dd>' : '') + '</dl><div>' +
      '<label>단계<select id="stSel">' + STEPS.map(function (s) { return '<option' + (s === c.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
      '<label>처리 메모<textarea id="note" rows="2" placeholder="예: 12월 28일 통화, 견적서 메일로 보냄"></textarea></label><div class="row"><button type="button" class="btn line sm" id="addN">메모 남기기</button></div>' + (c.notes.length ? '<ul class="notes">' + c.notes.slice().reverse().map(function (n) { return '<li>' + br(n.t) + '<span class="muted">' + when(n.at) + ' ' + esc(n.who) + '</span></li>'; }).join('') + '</ul>' : '') +
      '<label>시안 설명<input id="pspec" placeholder="예: 로고 가로 5cm, 흰색 1도 인쇄" value="' + esc(pr ? pr.spec : c.logo) + '"></label><div class="row"><label class="btn blue sm file">' + (pr ? '고친 시안 올리기' : '시안 그림 올리기') + '<input type="file" id="pfile" accept="image/*"></label></div>' + (pr ? '<p class="ok">' + esc(pr.title.replace(/^.* — /, '')) + ' — ' + esc(pr.status) + '<br>손님께 알려 드릴 말: 접수 번호 ' + esc(pr.no) + ', 확인 번호 ' + esc(pr.pin) + '</p>' : '<p class="hint">손님은 시안 확인 쪽에서 접수 번호와 연락처 끝 네 자리를 넣고 봅니다.</p>') + '</div></div></div>';
  }
  function mkProof(c, id, spec) {
    var l = LS.get('ng_proofs', []), p = l.filter(function (x) { return x.no === c.no; })[0], digits = (String(c.contact).match(/\d/g) || []);
    if (!p) { p = { no: c.no, pin: digits.length >= 4 && !/@/.test(c.contact) ? digits.slice(-4).join('') : String(1000 + Math.floor(Math.random() * 9000)), round: 0, log: [] }; l.unshift(p); }
    p.round = (p.round || 0) + 1; p.title = (c.org || '손님') + ' — ' + c.item + ' 인쇄 시안 ' + p.round + '차'; p.img = id; p.spec = spec || '로고 자리와 크기를 확인해 주세요'; p.status = '확인 기다림';
    LS.set('ng_proofs', l); setStep(c, '시안 보냄'); log(c.no + ' 시안 ' + p.round + '차 올림', '', p.spec); show('quotes');
  }
  if (sessionStorage.getItem('ng_admin') === '1') boot();
})();
