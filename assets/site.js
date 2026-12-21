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
      var list = LS.get('ng_quotes', []);
      var d = new Date(); var ymd = String(d.getFullYear()).slice(2) + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
      var no = 'N-' + ymd + '-' + ('00' + (list.filter(function (q) { return q.no.indexOf('N-' + ymd) === 0; }).length + 1)).slice(-3);
      var sel = qf.item.options[qf.item.selectedIndex].text;
      list.unshift({ no: no, at: d.toISOString(), item: sel, qty: qf.qty.value, due: qf.due.value, contact: qf.contact.value, org: qf.org.value, name: qf.name.value, budget: qf.budget.value, code: qf.code.value, logo: qf.logo.value, memo: qf.memo.value, ad: qf.ad.checked, status: '새 문의' });
      LS.set('ng_quotes', list);
      msg.innerHTML = '미리보기라 실제로 보내지지 않았습니다.<br>이 브라우저의 관리자 시연 화면에 접수 번호 <b>' + no + '</b>로 들어갔습니다.<br>지금 견적은 02-936-○○○○ 이나 메일로 주세요.';
      qf.reset();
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
