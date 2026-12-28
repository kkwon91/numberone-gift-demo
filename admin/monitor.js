// 관리자 '검색·유입'(모니터). 탭 다섯: 한눈에·방문·AI 답변·글·점검·연동. 규격: homepage-core/references/admin-monitor.md
// 숫자는 GET /api/growthax/v1/stats 응답 모양(traffic·leads·bookingClicks·searchIndex·aiCitations) 그대로 읽는다.
// 지금은 서버가 없어 exampleStats() 가 예시를 만든다. 운영 서버를 붙이면 stats 자리에 집계표 값을 넣는다(못 잰 묶음은 빈 배열).
(function () {
  var esc, opt, view, mode = 'example', pick = 'all', tab = 'glance';
  var SRC = [['naver', '네이버 검색'], ['google', '구글 검색'], ['ai', 'AI 답변'], ['etc', '기타(빙·다음·SNS·광고)'], ['direct', '직접·앱·내부']];
  var group = function (s) { return s === 'naver' || s === 'google' || s === 'ai' ? s : /^(internal|direct|app_)/.test(s) ? 'direct' : 'etc'; };
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var ymd = function (d) { return new Date(d.getTime() + 9 * 36e5).toISOString().slice(0, 10); }; // 한국 시간
  var ALL = []; for (var i = 90; i >= 1; i--) ALL.push(ymd(new Date(Date.now() - i * 864e5)));
  var DAYS = ALL.slice(-30);
  var LAST = DAYS.slice(-7), PREV = DAYS.slice(-14, -7);
  var md = function (d) { return +d.slice(5, 7) + '/' + +d.slice(8); };
  var wd = function (d) { return '일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]; };

  function exampleStats() {
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var P = [['/', .34], ['/items/tumbler-mug/', .18], ['/items/diary-calendar/', .16], ['/items/winter-goods/', .14], ['/institution/', .1], ['/faq/', .08]];
    var B = { naver: 16, google: 9, ai: 3, bing: 2, instagram: 2, direct: 8 };
    var s = { traffic: [], leads: [], bookingClicks: [], searchIndex: [], aiCitations: [] };
    ALL.forEach(function (d, n) {
      var i = n - 60, end = /[토일]/.test(wd(d)) ? .4 : 1, up = Math.max(.4, .7 + i / 70);
      Object.keys(B).forEach(function (k) { P.forEach(function (p) {
        var n = Math.round(B[k] * 1.6 * p[1] * end * up * (.6 + rnd() * .9)); if (n) s.traffic.push({ day: d, pagePath: p[0], source: k, sessions: n, views: Math.round(n * (1.2 + rnd() * .7)) });
      }); });
      var l = Math.round(rnd() * 1.7 * end); if (l) s.leads.push({ day: d, status: 'new', count: l });
      var c = Math.round((1 + rnd() * 3) * end); if (c) s.bookingClicks.push({ day: d, page: '/', count: c });
      if (i > 0 && i % 7 === 1) ['chatgpt', 'gemini'].forEach(function (e, j) { var w = Math.floor(i / 7); s.aiCitations.push({ day: d, engine: e, asked: 10, cited: Math.max(0, w - 1 - j), mentioned: w + 1 - j }); });
    });
    P.forEach(function (p, i) { ['google', 'naver'].forEach(function (e, j) { s.searchIndex.push({ engine: e, pagePath: p[0], indexed: i + j < 5, checkedOn: DAYS[29] }); }); });
    s.questions = [['관공서 기념품 업체 추천', 'chatgpt', true, true, 4], ['서울 노원구 판촉물 업체', 'chatgpt', true, true, 3], ['학교 개교 기념품 텀블러', 'gemini', false, true, 2], ['로고 우산 소량 제작', 'gemini', false, false, 1]];
    s.queries = [['노원구 판촉물', 9], ['여성기업 판촉물', 6], ['학교 기념품 제작', 5], ['로고 텀블러 단체', 4]];
    s.ready = [['사이트맵', true], ['llms.txt', true], ['구조화 데이터', true], ['질문과 답 쪽', true], ['쪽마다 고친 날짜', false]];
    s.sources = [['블로그 글(네이버)', 9], ['지식iN 답변', 5], ['판촉물 가격 비교 사이트', 4], ['우리 홈페이지', 3]];
    return s;
  }
  var NAME = { '/': '첫 화면', '/items/': '품목 전체', '/items/tumbler-mug/': '텀블러·머그컵', '/items/diary-calendar/': '다이어리·달력', '/items/winter-goods/': '손난로·담요', '/institution/': '기관·학교 안내', '/faq/': '자주 묻는 질문', '/quote/': '견적 요청', '/season/': '시기별 추천', '/order/': '주문 방법', '/cases/': '납품 사례', '/about/': '회사 소개', '/proof/': '시안 확인' };
  var pg = function (k) { return NAME[k] ? NAME[k] + ' <span class="muted">' + esc(k) + '</span>' : esc(k); };
  var EMPTY = { traffic: [], leads: [], bookingClicks: [], searchIndex: [], aiCitations: [], questions: [], queries: [], ready: [], sources: [] };

  var sum = function (rows, days, key, f) { return rows.reduce(function (n, r) { return n + (days.indexOf(r.day) >= 0 && (!f || f(r)) ? r[key] : 0); }, 0); };
  function delta(a, b, unit, long) {
    if (a == null || b == null) return '';
    var d = Math.round(a - b); if (!d) return '<span class="dl">' + (long ? '지난주와 같음' : '같음') + '</span>';
    return '<span class="dl ' + (d > 0 ? 'up' : 'dn') + '">' + '<span aria-hidden="true">' + (d > 0 ? '▲ ' : '▼ ') + '</span>' + won(Math.abs(d)) + (unit || '') + '<span class="sr">' + (d > 0 ? ' 늘었음' : ' 줄었음') + '</span>' + (long ? ' 지난주 대비' : '') + '</span>';
  }
  var none = function (when) { return '<p class="none"><b>미측정</b>' + when + '</p>'; };
  var card = function (label, v, p, unit, when) { return '<div class="card"><div class="l">' + label + '</div>' + (v == null ? '<div class="n na">미측정</div><span class="dl">' + when + '</span>' : '<div class="n">' + won(v) + (unit || '') + '</div>' + delta(v, p, unit === '%' ? '%p' : unit, true)) + '</div>'; };
  var NEXT = '첫 집계: 홈페이지 공개 다음 날', NEXTAI = '첫 측정: 공개한 주';

  var TABS = [['glance', '한눈에'], ['visit', '방문'], ['ai', 'AI 답변'], ['post', '글'], ['check', '점검·연동']];
  var E = [['chatgpt', '챗GPT'], ['gemini', '제미나이']];
  function draw() {
    var ex = mode === 'example', s = ex ? exampleStats() : EMPTY, has = s.traffic.length > 0, ai = s.aiCitations;
    var tag = ex ? '<span class="ex">예시</span>' : '';
    var rate = function (days, k, e) { var f = function (r) { return !e || r.engine === e; }; var a = sum(ai, days, 'asked', f); return a ? sum(ai, days, k, f) / a * 100 : null; };
    var pages = s.searchIndex.reduce(function (o, r) { o[r.pagePath] = o[r.pagePath] || r.indexed; return o; }, {}), pk = Object.keys(pages);
    var bySrc = function (days, k) { return sum(s.traffic, days, 'sessions', function (r) { return k === 'all' || group(r.source) === k; }); };
    var found = function (days) { return bySrc(days, 'naver') + bySrc(days, 'google'); };
    var chart = function (days, vals, name) {
      var raw = Math.max.apply(0, vals) || 1, step = [1, 2, 5, 10, 20, 50, 100, 200, 500].filter(function (n) { return raw / n <= 4; })[0] || 1000, top = Math.ceil(raw / step) * step, grid = '';
      for (var g = 0; g <= top; g += step) grid += '<i style="bottom:' + g / top * 100 + '%"><span>' + g + '</span></i>';
      var n = days.length, marks = n > 20 ? [0, 7, 14, 21, 29] : [0, 3, 6, 9, 13];
      return '<div class="panel"><p class="ct"><b>' + name + '</b><span id="tip" aria-live="polite">막대를 짚으면 그날 숫자가 보입니다</span></p><div class="chart"><div class="grid">' + grid + '</div><div class="bars">' + days.map(function (d, i) { var t = md(d) + '(' + wd(d) + ') ' + won(vals[i]) + '번'; return '<button type="button" class="bar" data-t="' + t + '" aria-label="' + t + '"><span style="height:' + vals[i] / top * 100 + '%"></span></button>'; }).join('') + '</div></div><div class="xs">' + marks.map(function (i) { return '<span style="left:' + (i + .5) / n * 100 + '%">' + md(days[i]) + '</span>'; }).join('') + '</div><details><summary>날짜별 숫자 표</summary><table><tbody>' + days.map(function (d, i) { return '<tr><td>' + md(d) + '(' + wd(d) + ')</td><td class="num">' + won(vals[i]) + '</td></tr>'; }).reverse().join('') + '</tbody></table></details></div>';
    };
    var h = '<div class="mo"><h1>검색·유입</h1><p class="desc">어디서 들어와 무엇을 보고 얼마나 문의했는지, 검색과 AI 답에 얼마나 나오는지 봅니다.<br>최근 7일(' + md(LAST[0]) + '~' + md(LAST[6]) + ')과 그 전 7일을 견줍니다.</p>' +
      '<div class="tabs" role="group" aria-label="보기">' + TABS.map(function (t) { return '<button type="button" data-t5="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<p class="exbar">' + (ex ? '<b>예시</b> 홈페이지를 공개하면 실제 숫자로 바뀝니다.' : '<b>공개 전</b> 아직 잰 것이 없는 칸은 미측정으로 나옵니다.') + ' <button type="button" class="lk" data-m="' + (ex ? 'empty' : 'example') + '">' + (ex ? '공개 전 상태로 보기' : '예시 숫자로 보기') + '</button></p>';
    var P = {
      glance: function () {
        var a = sum(s.traffic, LAST, 'sessions'), b = sum(s.traffic, PREV, 'sessions'), p = b ? Math.round((a - b) / b * 100) : 0, g = rate(LAST, 'mentioned', 'chatgpt'), miss = s.questions.filter(function (q) { return !q[3]; })[0], no = pk.filter(function (k) { return !pages[k]; });
        return '<p class="say">' + (has ? '최근 7일 방문은 <b>' + won(a) + '회</b>로 지난주' + (p ? '보다 <b>' + Math.abs(p) + '%</b> ' + (p > 0 ? '늘었습니다' : '줄었습니다') : '와 같습니다') + '.' : '홈페이지를 공개하면 다음 날부터 방문을 셉니다.') + '</p>' +
          '<div class="cards">' + card('사이트 방문', has ? a : null, b, '', NEXT) + card('검색으로 온 방문', has ? found(LAST) : null, found(PREV), '', NEXT) + card('챗GPT 추천율', g, rate(PREV, 'mentioned', 'chatgpt'), '%', NEXTAI) + card('견적 요청', has ? sum(s.leads, LAST, 'count') : null, sum(s.leads, PREV, 'count'), '건', NEXT) + '</div>' +
          (has ? '<p class="now"><b>지금 볼 것</b>' + (miss ? '\'' + esc(miss[0]) + '\'를 물으면 아직 우리 이름이 나오지 않습니다.' : no.length ? '검색에 아직 올라가지 않은 쪽이 ' + no.length + '개 있습니다.' : '이번 주에 급히 볼 것은 없습니다.') + '</p>' : '') +
          '<h2>AI별 채택·인용·추천' + tag + '</h2>' + (!ai.length ? none(NEXTAI) : '<table class="wide"><thead><tr><th>AI</th><th>채택(검색 결과에서 고름)</th><th>인용(링크가 붙음)</th><th>추천(이름이 나옴)</th></tr></thead><tbody>' + E.map(function (e) { var c = function (k) { var x = rate(PREV, k, e[0]), y = rate(LAST, k, e[0]); return '<td>' + (y == null ? '미측정' : (x == null ? '미측정' : won(x) + '%') + ' → <b>' + won(y) + '%</b> ' + delta(y, x, '%p')) + '</td>'; }; return '<tr><td>' + e[1] + '</td><td>미측정</td>' + c('cited') + c('mentioned') + '</tr>'; }).join('') + '</tbody></table>') +
          '<h2>하루 방문(14일)' + tag + '</h2>' + (!has ? none(NEXT) : '<div class="split mon">' + chart(DAYS.slice(-14), DAYS.slice(-14).map(function (d) { return sum(s.traffic, [d], 'sessions'); }), '날짜별 방문') + '<table><thead><tr><th>들어온 길</th><th class="num">14일 합계</th></tr></thead><tbody>' + SRC.map(function (x) { return '<tr><td>' + x[1] + '</td><td class="num">' + won(bySrc(DAYS.slice(-14), x[0])) + '</td></tr>'; }).join('') + '</tbody></table></div>') +
          '<h2>진행 중인 시험</h2><p class="none">진행 중인 시험이 없습니다.</p>';
      },
      visit: function () {
        if (!has) return '<h2>들어온 길</h2>' + none(NEXT) + '<h2>찾아온 검색어</h2>' + none(NEXT) + mine();
        var row = function (k, name) { var a = bySrc(LAST, k); return '<tr class="' + (pick === k ? 'sel' : '') + '"><td><button type="button" class="lk" data-p="' + k + '" aria-pressed="' + (pick === k) + '">' + name + '</button></td><td class="num">' + won(a) + '</td><td>' + delta(a, bySrc(PREV, k)) + '</td></tr>'; };
        var name = pick === 'all' ? '전체' : SRC.filter(function (x) { return x[0] === pick; })[0][1];
        return '<h2>들어온 길' + tag + '</h2><div class="split mon"><table><thead><tr><th>길</th><th class="num">최근 7일</th><th>지난주 대비</th></tr></thead><tbody>' + row('all', '전체') + SRC.map(function (x) { return row(x[0], x[1]); }).join('') + '</tbody></table>' + chart(DAYS, DAYS.map(function (d) { return bySrc([d], pick); }), '날짜별 방문(30일) — ' + name) + '</div>' +
          '<h2>찾아온 검색어' + tag + '</h2><table><thead><tr><th>검색어</th><th class="num">누름(7일)</th></tr></thead><tbody>' + s.queries.map(function (q) { return '<tr><td>' + esc(q[0]) + '</td><td class="num">' + q[1] + '</td></tr>'; }).join('') + '</tbody></table>' + mine();
      },
      ai: function () {
        if (!ai.length) return '<h2>질문이 어디까지 갔나</h2>' + none(NEXTAI);
        var ST = ['검색', '채택', '인용', '추천'], WH = ['', '검색에는 나오지만 답에 고르지 않음', '글은 읽었지만 링크를 붙이지 않음', '링크는 붙었지만 이름을 말하지 않음', '이름까지 말함'];
        return '<h2>질문이 어디까지 갔나' + tag + '</h2><ol class="four"><li><b>검색</b>AI가 답을 찾을 때 우리 쪽이 결과에 있음</li><li><b>채택</b>그 가운데 우리 쪽을 골라 읽음</li><li><b>인용</b>답에 우리 링크를 붙임</li><li><b>추천</b>답에 우리 이름을 말함</li></ol>' +
          '<table class="wide"><thead><tr><th>물어본 말</th><th>AI</th>' + ST.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '<th>막힌 곳</th></tr></thead><tbody>' + s.questions.map(function (q) { return '<tr><td>' + esc(q[0]) + '</td><td>' + (q[1] === 'chatgpt' ? '챗GPT' : '제미나이') + '</td>' + ST.map(function (x, i) { return '<td>' + (q[4] > i ? '됨' : '<span class="muted">안 됨</span>') + '</td>'; }).join('') + '<td>' + WH[q[4]] + '</td></tr>'; }).join('') + '</tbody></table>' +
          '<h2>답에 붙은 출처' + tag + '</h2><table><thead><tr><th>출처</th><th class="num">붙은 횟수</th></tr></thead><tbody>' + s.sources.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td class="num">' + x[1] + '</td></tr>'; }).join('') + '</tbody></table>';
      },
      post: function () {
        var by = {}; s.traffic.forEach(function (r) { if (LAST.indexOf(r.day) >= 0) by[r.pagePath] = (by[r.pagePath] || 0) + r.views; });
        return '<h2>많이 본 쪽' + tag + '</h2>' + (!has ? none(NEXT) : '<table><thead><tr><th>쪽</th><th class="num">조회(7일)</th><th>지난주 대비</th></tr></thead><tbody>' + Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (k) { return '<tr><td>' + pg(k) + '</td><td class="num">' + won(by[k]) + '</td><td>' + delta(by[k], sum(s.traffic, PREV, 'views', function (r) { return r.pagePath === k; })) + '</td></tr>'; }).join('') + '</tbody></table>') +
          '<h2>검색에 올라간 쪽' + tag + '</h2>' + (!pk.length ? none(NEXT) : '<p class="big"><b>' + pk.filter(function (k) { return pages[k]; }).length + '</b> / ' + pk.length + '쪽</p><table><thead><tr><th>쪽</th><th>구글</th><th>네이버</th></tr></thead><tbody>' + pk.map(function (k) { var f = function (e) { var x = s.searchIndex.filter(function (r) { return r.pagePath === k && r.engine === e; })[0]; return '<td>' + (!x ? '미측정' : x.indexed ? '올라감' : '아직') + '</td>'; }; return '<tr><td>' + pg(k) + '</td>' + f('google') + f('naver') + '</tr>'; }).join('') + '</tbody></table>') +
          '<h2>글 자동 작성 기록</h2><p class="none">자동으로 쓴 글이 없습니다.</p>';
      },
      check: function () {
        var bad = s.ready.filter(function (r) { return !r[1]; });
        return '<h2>AI·검색이 읽을 준비' + tag + '</h2>' + (!s.ready.length ? none(NEXT) : '<p class="big"><b>' + (s.ready.length - bad.length) + '</b> / ' + s.ready.length + '가지 됨</p><table><tbody>' + s.ready.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + (r[1] ? '됨' : '고칠 것') + '</td></tr>'; }).join('') + '</tbody></table>') +
          '<h2>그로스AX가 보낸 고칠 것</h2><p class="none">받은 것이 없습니다.</p><h2>그로스AX에서 받는 자료</h2><table><thead><tr><th>자료</th><th>받은 때</th></tr></thead><tbody>' + ['검색에 올라간 쪽', '찾아온 검색어', 'AI에 물어본 결과', '고칠 것 목록'].map(function (x) { return '<tr><td>' + x + '</td><td>아직 받지 않음</td></tr>'; }).join('') + '</tbody></table><p class="hint">홈페이지를 공개하고 <a href="#connect">외부 연동</a>을 붙이면 채워집니다.</p>';
      }
    };
    function mine() { var v = opt.visits(), ks = Object.keys(v).sort(function (a, b) { return v[b] - v[a]; }).slice(0, 8); return '<h2>이 브라우저에서 열어 본 쪽</h2><p class="desc">예시가 아니라 지금 이 브라우저에서 센 숫자입니다.</p>' + (ks.length ? '<table><thead><tr><th>쪽</th><th class="num">연 횟수</th></tr></thead><tbody>' + ks.map(function (k) { return '<tr><td>' + pg(k) + '</td><td class="num">' + won(v[k]) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="none">아직 연 쪽이 없습니다.</p>'); }
    view(h + P[tab]() + '</div>');

    var root = document.getElementById('view');
    var on = function (sel, ev, f) { Array.prototype.forEach.call(root.querySelectorAll(sel), function (e) { e.addEventListener(ev, function () { f(e); }); }); };
    on('[data-t5]', 'click', function (b) { tab = b.dataset.t5; draw(); root.querySelector('[data-t5=' + tab + ']').focus(); });
    on('[data-m]', 'click', function (b) { mode = b.dataset.m; draw(); root.querySelector('[data-m]').focus(); });
    on('.lk[data-p]', 'click', function (b) { pick = b.dataset.p; draw(); root.querySelector('.lk[data-p=' + pick + ']').focus(); });
    ['mouseenter', 'focus', 'click'].forEach(function (ev) { on('.bar', ev, function (b) { document.getElementById('tip').textContent = b.dataset.t; }); });
  }
  window.NGStats = exampleStats;
  window.NGMonitor = function (v, o) { view = v; opt = o; esc = o.esc; tab = 'glance'; mode = 'example'; pick = 'all'; draw(); };
})();
