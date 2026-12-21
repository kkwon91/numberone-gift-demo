// 넘버원기프트 관리자 시연. 서버 없이 localStorage(홈페이지 미리보기와 같은 저장소).
// 베이직 범위: 문구 수정·문의함(견적 요청)·변경 기록·방문 분석 + 운영에 맞춘 시안·계절 진열·납품 사례.
(function () {
  var LS = { get: function (k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, set: function (k, v) { localStorage.setItem(k, JSON.stringify(v)); } };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var STEPS = ['새 문의', '견적 보냄', '시안 보냄', '확정', '제작', '발송', '끝'];
  var SEASON = { '': '자동(달에 따라)', winter: '겨울', summer: '여름', always: '사계절' };
  var EX = [
    { no: 'N-예시-003', at: '2026-12-21T09:10:00', item: '텀블러·머그컵', qty: '120', due: '2027-01-09', contact: '010-○○○○-1234', org: '예시 — ○○고등학교', name: '○○○ 선생님', budget: '개당 1만 원 안쪽', code: '', logo: '학교 로고, 개교 50주년 문구', memo: '후불, 견적서 필요', status: '새 문의', example: true },
    { no: 'N-예시-002', at: '2026-12-19T14:30:00', item: '다이어리·달력', qty: '500', due: '2026-12-30', contact: 'team○○@○○.or.kr', org: '예시 — ○○복지재단', name: '○○○ 주임', budget: '', code: '', logo: '', memo: '탁상 달력', status: '시안 보냄', example: true },
    { no: 'N-예시-001', at: '2026-12-15T11:00:00', item: '우산', qty: '300', due: '2026-12-24', contact: '02-○○○-1234', org: '예시 — 노원○○재단', name: '○○○ 대리', budget: '', code: '372301', logo: '재단 로고 1도', memo: '', status: '확정', example: true },
  ];
  function quotes() { var mine = LS.get('ng_quotes', []); var st = LS.get('ng_qstatus', {}); return mine.concat(EX).map(function (q) { if (st[q.no]) q.status = st[q.no]; return q; }); }
  function log(t) { var l = LS.get('ng_log', []); l.unshift({ at: new Date().toLocaleString('ko-KR'), who: '관리자', t: t }); LS.set('ng_log', l.slice(0, 200)); }

  // 로그인(시연 계정)
  if (sessionStorage.getItem('ng_admin') === '1') setTimeout(boot); // V 가 아래에서 정해진 뒤에
  $('#lf').addEventListener('submit', function (e) {
    e.preventDefault();
    if (this.id.value === 'numberone' && this.pw.value === 'demo1234') { sessionStorage.setItem('ng_admin', '1'); boot(); } else $('.err', this).hidden = false;
  });
  $('#logout').addEventListener('click', function (e) { e.preventDefault(); sessionStorage.removeItem('ng_admin'); location.reload(); });

  function boot() {
    $('#login').hidden = true; $('#app').hidden = false;
    $$('#menu a').forEach(function (a) { a.addEventListener('click', function () { $$('#menu a').forEach(function (b) { b.classList.remove('on'); }); a.classList.add('on'); V[a.dataset.v](); }); });
    V.today();
  }
  function count() { var n = quotes().filter(function (q) { return q.status === '새 문의'; }).length; $('#cntNew').textContent = n || ''; }
  var view = function (h) { $('#view').innerHTML = h; count(); };
  var stC = function (s) { return s === '새 문의' ? 'new' : (s === '확정' || s === '끝' || s === '발송') ? 'done' : ''; };

  var V = {
    today: function () {
      var q = quotes(); var pr = LS.get('ng_proofs', []);
      var soon = q.filter(function (x) { return x.status !== '끝' && x.due; }).sort(function (a, b) { return a.due < b.due ? -1 : 1; }).slice(0, 5);
      view('<h1>오늘</h1><p class="desc">새로 들어온 견적 요청과 받으실 날짜가 가까운 주문부터 보입니다.</p>' +
        '<div class="cards"><div class="card hot"><div class="n">' + q.filter(function (x) { return x.status === '새 문의'; }).length + '</div><div class="l">새 견적 요청</div></div>' +
        '<div class="card"><div class="n">' + q.filter(function (x) { return x.status === '시안 보냄'; }).length + '</div><div class="l">시안 답 기다림</div></div>' +
        '<div class="card"><div class="n">' + pr.filter(function (x) { return x.status === '수정 요청'; }).length + '</div><div class="l">시안 수정 요청</div></div>' +
        '<div class="card"><div class="n">' + q.filter(function (x) { return x.status === '제작'; }).length + '</div><div class="l">제작 중</div></div></div>' +
        '<h2>받으실 날짜가 가까운 순서</h2><table><thead><tr><th>받을 날</th><th>접수 번호</th><th>기관·회사</th><th>품목·수량</th><th>단계</th></tr></thead><tbody>' +
        soon.map(function (x) { return '<tr><td>' + esc(x.due) + '</td><td>' + esc(x.no) + (x.example ? '<span class="ex">예시</span>' : '') + '</td><td>' + esc(x.org || '-') + '</td><td>' + esc(x.item) + ' ' + esc(x.qty) + '개</td><td><span class="st ' + stC(x.status) + '">' + esc(x.status) + '</span></td></tr>'; }).join('') + '</tbody></table>');
    },
    quotes: function (sel) {
      var q = quotes();
      var cur = q.filter(function (x) { return x.no === sel; })[0] || q[0];
      view('<h1>견적 요청</h1><p class="desc">홈페이지 견적 요청이 바로 들어옵니다. 단계를 바꾸면 변경 기록에 남습니다.</p><div class="split"><table><thead><tr><th>접수</th><th>기관·회사</th><th>품목·수량</th><th>받을 날</th><th>단계</th></tr></thead><tbody>' +
        q.map(function (x, i) { return '<tr data-i="' + esc(x.no) + '"' + (cur && x.no === cur.no ? ' class="sel"' : '') + '><td>' + esc(x.no) + (x.example ? '<span class="ex">예시</span>' : '') + '<br><span class="muted">' + new Date(x.at).toLocaleDateString('ko-KR') + '</span></td><td>' + esc(x.org || '-') + '</td><td>' + esc(x.item) + '<br>' + esc(x.qty) + '개</td><td>' + esc(x.due) + '</td><td><span class="st ' + stC(x.status) + '">' + esc(x.status) + '</span></td></tr>'; }).join('') +
        '</tbody></table>' + (cur ? '<div class="panel"><h2 style="margin-top:0">' + esc(cur.no) + '</h2><dl>' +
        [['기관·회사', cur.org], ['담당자', cur.name], ['연락처', cur.contact], ['품목', cur.item], ['수량', cur.qty + '개'], ['받을 날', cur.due], ['예산', cur.budget], ['몰 상품 번호', cur.code], ['로고·문구', cur.logo], ['남길 말', cur.memo], ['소식 받기', cur.ad ? '동의' : '-']].map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1] || '-') + '</dd>'; }).join('') +
        (cur.logoFile && /^https:\/\/|^http:\/\/127\.0\.0\.1/.test(cur.logoFile.url) ? '<dt>로고 파일</dt><dd class="lfile">' + (/^image\/(png|jpeg|gif|webp)$/.test(cur.logoFile.type) ? '<img src="' + esc(cur.logoFile.url) + '" alt="손님이 보낸 로고" width="140"><br>' : '') + '<a href="' + esc(cur.logoFile.url) + '" target="_blank" rel="noopener">' + esc(cur.logoFile.name) + ' 받기</a> <span class="muted">' + Math.max(1, Math.round(cur.logoFile.size / 1024)) + 'KB</span></dd>' : '') +
        '</dl><label>단계<select id="stSel">' + STEPS.map(function (s) { return '<option' + (s === cur.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label><div class="row"><button class="btn blue sm" id="mkProof">시안 올리기</button><span class="muted">손님은 접수 번호와 연락처 끝 네 자리로 시안을 봅니다</span></div><p id="pmsg" class="ok"></p></div>' : '') + '</div>');
      $$('tr[data-i]').forEach(function (tr) { tr.addEventListener('click', function () { V.quotes(tr.dataset.i); }); });
      if (!cur) return;
      $('#stSel').addEventListener('change', function () { var st = LS.get('ng_qstatus', {}); st[cur.no] = this.value; LS.set('ng_qstatus', st); log(cur.no + ' 단계: ' + cur.status + ' → ' + this.value); V.quotes(cur.no); });
      $('#mkProof').addEventListener('click', function () {
        var pr = LS.get('ng_proofs', []); var pin = (String(cur.contact).match(/\d/g) || []).slice(-4).join('') || '0000';
        if (!pr.some(function (x) { return x.no === cur.no; })) pr.unshift({ no: cur.no, pin: pin, title: (cur.org || '손님') + ' — ' + cur.item + ' 인쇄 시안 1차', item: 'umbrella', spec: cur.logo || '로고 자리 확인', status: '확인 기다림', log: [] });
        LS.set('ng_proofs', pr); var st = LS.get('ng_qstatus', {}); st[cur.no] = '시안 보냄'; LS.set('ng_qstatus', st); log(cur.no + ' 시안 올림');
        V.quotes(cur.no); $('#pmsg').textContent = '시안을 올렸습니다. 손님께 보낼 말: 접수 번호 ' + cur.no + ', 끝 네 자리 ' + pin;
      });
    },
    proofs: function () {
      var pr = LS.get('ng_proofs', []);
      view('<h1>시안</h1><p class="desc">손님이 \'이대로 진행\'이나 \'고쳐 주세요\'를 누르면 여기 바로 보입니다. 지금 몰의 인쇄교정자료실 글은 옮기지 않습니다.</p>' +
        (pr.length ? '<table><thead><tr><th>접수 번호</th><th>시안</th><th>상태</th><th>손님 답</th></tr></thead><tbody>' + pr.map(function (x) { return '<tr><td>' + esc(x.no) + '</td><td>' + esc(x.title) + '</td><td><span class="st ' + (x.status === '확정' ? 'done' : x.status === '수정 요청' ? 'new' : '') + '">' + esc(x.status) + '</span></td><td>' + (x.log || []).map(esc).join('<br>') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted">아직 올린 시안이 없습니다. 견적 요청에서 \'시안 올리기\'를 눌러 보세요.</p>'));
    },
    season: function () {
      var pin = LS.get('ng_season_pin', '');
      view('<h1>계절 진열</h1><p class="desc">홈페이지 첫 화면 \'계절별 대표 상품\'에 먼저 보일 계절을 고릅니다. 대표님이 계절마다 바꾸시던 일을 여기서 한 번에 합니다.</p><div class="panel radios" style="max-width:520px">' +
        Object.keys(SEASON).map(function (k) { return '<label><input type="radio" name="ss" value="' + k + '"' + (k === pin ? ' checked' : '') + '> ' + SEASON[k] + '</label>'; }).join('') +
        '<p class="muted">자동: 6~8월 여름, 9~2월 가을·겨울, 3~5월 사계절</p><p id="smsg" class="ok"></p></div>');
      $$('input[name=ss]').forEach(function (r) { r.addEventListener('change', function () { LS.set('ng_season_pin', r.value); log('계절 진열: ' + SEASON[r.value]); $('#smsg').textContent = '바꿨습니다. 홈페이지를 새로 고치면 보입니다.'; }); });
    },
    cases: function () {
      var cs = LS.get('ng_cases', []);
      view('<h1>납품 사례</h1><p class="desc">엑셀에서 납품 기록을 그대로 복사해 붙여 넣으세요. 칸 순서: 납품일 · 납품처 · 기관 갈래 · 품목 · 수량 · 인쇄 · 금액 · 이름 공개(예/아니오) · 금액 공개(예/아니오) · 메모</p>' +
        '<textarea id="paste" rows="7" placeholder="여기에 붙여 넣기"></textarea><div class="row"><button class="btn blue" id="pBtn">표로 읽기</button><button class="btn line" id="cBtn">모두 지우기</button><span class="muted">이름 공개가 \'아니오\'면 홈페이지에는 기관 갈래만 보입니다. 금액은 홈페이지에 싣지 않습니다.</span></div>' +
        '<h2>들어간 기록 ' + cs.length + '건</h2><table><thead><tr><th>납품일</th><th>납품처</th><th>갈래</th><th>품목</th><th>수량</th><th>인쇄</th><th>이름 공개</th></tr></thead><tbody>' +
        cs.map(function (c) { return '<tr><td>' + esc(c[0]) + '</td><td>' + esc(c[1]) + '</td><td>' + esc(c[2]) + '</td><td>' + esc(c[3]) + '</td><td>' + esc(c[4]) + '</td><td>' + esc(c[5]) + '</td><td>' + esc(c[7]) + '</td></tr>'; }).join('') + '</tbody></table>');
      $('#pBtn').addEventListener('click', function () {
        var rows = $('#paste').value.split(/\r?\n/).map(function (l) { return l.split('\t'); }).filter(function (r) { return r.length >= 5 && /\d/.test(r[0]); });
        LS.set('ng_cases', rows.concat(cs)); log('납품 사례 ' + rows.length + '건 넣음'); V.cases();
      });
      $('#cBtn').addEventListener('click', function () { if (confirm('넣은 납품 기록을 모두 지울까요?')) { LS.set('ng_cases', []); log('납품 사례 모두 지움'); V.cases(); } });
    },
    copy: function () {
      var c = LS.get('ng_copy', {});
      var def = '로고와 문구를 넣은 판촉물·기념품을 만들어 보내 드립니다. 견적부터 시안, 제작, 택배 발송까지 한 곳에서 챙깁니다.';
      view('<h1>문구 수정</h1><p class="desc">홈페이지 글을 고치면 바로 바뀌고, 무엇을 바꿨는지 변경 기록에 남습니다. 시연에서는 첫 화면 소개 문장만 고칠 수 있습니다.</p><div class="panel" style="max-width:720px"><label>첫 화면 소개 문장<textarea id="hs" rows="3">' + esc(c.heroSub || def) + '</textarea></label><div class="row"><button class="btn blue" id="sv">저장</button><button class="btn line" id="rs">처음 문장으로</button></div><p id="cmsg" class="ok"></p></div>');
      $('#sv').addEventListener('click', function () { c.heroSub = $('#hs').value.trim(); LS.set('ng_copy', c); log('첫 화면 소개 문장 고침'); $('#cmsg').textContent = '저장했습니다. 홈페이지를 새로 고치면 보입니다.'; });
      $('#rs').addEventListener('click', function () { delete c.heroSub; LS.set('ng_copy', c); log('첫 화면 소개 문장 처음으로'); V.copy(); });
    },
    visits: function () {
      var v = LS.get('ng_visits', {}); var rows = Object.keys(v).sort(function (a, b) { return v[b] - v[a]; });
      view('<h1>방문 분석</h1><p class="desc">시연에서는 이 브라우저에서 연 쪽만 셉니다. 공개 뒤에는 방문자 전체, 들어온 곳(검색·AI 답·몰), 전화·견적 요청 누름을 봅니다.</p><table><thead><tr><th>쪽</th><th>열어 본 횟수</th></tr></thead><tbody>' + rows.map(function (k) { return '<tr><td>' + esc(k) + '</td><td>' + v[k] + '</td></tr>'; }).join('') + '</tbody></table>');
    },
    log: function () {
      var l = LS.get('ng_log', []);
      view('<h1>변경 기록</h1><p class="desc">누가 언제 무엇을 바꿨는지 남습니다.</p>' + (l.length ? '<table><thead><tr><th>때</th><th>누가</th><th>무엇을</th></tr></thead><tbody>' + l.map(function (x) { return '<tr><td>' + esc(x.at) + '</td><td>' + esc(x.who) + '</td><td>' + esc(x.t) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted">아직 바꾼 것이 없습니다.</p>'));
    },
    scope: function () {
      view('<h1>입금·세금계산서·고객 관리</h1><div class="scope"><p>입금 확인, 세금계산서, 거래처별 주문 이력을 한 화면에서 보는 기능은 지금 계약(베이직)에 들어 있지 않습니다.</p><p>범위와 비용은 따로 말씀드린 뒤 정합니다. 기획안은 준비해 두었습니다.</p></div>');
    },
  };
})();
