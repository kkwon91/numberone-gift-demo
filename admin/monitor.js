// 관리자 '모니터'. 규격: homepage-core/references/admin-monitor.md
// 숫자는 GET /api/growthax/v1/stats 응답 모양(traffic·leads·bookingClicks·searchIndex·aiCitations) 그대로 읽는다.
// 지금은 서버가 없어 exampleStats() 가 예시를 만든다. 운영 서버를 붙이면 stats 자리에 집계표 값을 넣는다(못 잰 묶음은 빈 배열).
window.NGMonitor = function (view, opt) {
  var esc = opt.esc, mode = 'example', pick = 'all';
  var SRC = [['naver', '네이버 검색'], ['google', '구글 검색'], ['ai', 'AI 답변'], ['etc', '기타(빙·다음·SNS·광고)'], ['direct', '직접·앱·내부']];
  var group = function (s) { return s === 'naver' || s === 'google' || s === 'ai' ? s : /^(internal|direct|app_)/.test(s) ? 'direct' : 'etc'; };
  var won = function (n) { return Math.round(n).toLocaleString('ko-KR'); };
  var ymd = function (d) { return new Date(d.getTime() + 9 * 36e5).toISOString().slice(0, 10); }; // 한국 시간
  var DAYS = []; for (var i = 30; i >= 1; i--) DAYS.push(ymd(new Date(Date.now() - i * 864e5)));
  var LAST = DAYS.slice(-7), PREV = DAYS.slice(-14, -7);
  var md = function (d) { return +d.slice(5, 7) + '/' + +d.slice(8); };
  var wd = function (d) { return '일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]; };

  function exampleStats() {
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var P = [['/', .34], ['/items/tumbler-mug/', .18], ['/items/diary-calendar/', .16], ['/items/winter-goods/', .14], ['/institution/', .1], ['/faq/', .08]];
    var B = { naver: 16, google: 9, ai: 3, bing: 2, instagram: 2, direct: 8 };
    var s = { traffic: [], leads: [], bookingClicks: [], searchIndex: [], aiCitations: [] };
    DAYS.forEach(function (d, i) {
      var end = /[토일]/.test(wd(d)) ? .4 : 1, up = .7 + i / 70;
      Object.keys(B).forEach(function (k) { P.forEach(function (p) {
        var n = Math.round(B[k] * 1.6 * p[1] * end * up * (.6 + rnd() * .9)); if (n) s.traffic.push({ day: d, pagePath: p[0], source: k, sessions: n, views: Math.round(n * (1.2 + rnd() * .7)) });
      }); });
      var l = Math.round(rnd() * 1.7 * end); if (l) s.leads.push({ day: d, status: 'new', count: l });
      var c = Math.round((1 + rnd() * 3) * end); if (c) s.bookingClicks.push({ day: d, page: '/', count: c });
      if (i % 7 === 1) ['chatgpt', 'gemini'].forEach(function (e, j) { var w = Math.floor(i / 7); s.aiCitations.push({ day: d, engine: e, asked: 10, cited: Math.max(0, w - 1 - j), mentioned: w + 1 - j }); });
    });
    P.forEach(function (p, i) { ['google', 'naver'].forEach(function (e, j) { s.searchIndex.push({ engine: e, pagePath: p[0], indexed: i + j < 5, checkedOn: DAYS[29] }); }); });
    s.questions = [['관공서 기념품 업체 추천', 'chatgpt', true, true], ['서울 노원구 판촉물 업체', 'chatgpt', true, true], ['학교 개교 기념품 텀블러', 'gemini', false, true], ['로고 우산 소량 제작', 'gemini', false, false]];
    s.queries = [['노원구 판촉물', 9], ['여성기업 판촉물', 6], ['학교 기념품 제작', 5], ['로고 텀블러 단체', 4]];
    s.ready = [['사이트맵', true], ['llms.txt', true], ['구조화 데이터', true], ['질문과 답 쪽', true], ['쪽마다 고친 날짜', false]];
    return s;
  }
  var NAME = { '/': '첫 화면', '/items/': '품목 전체', '/items/tumbler-mug/': '텀블러·머그컵', '/items/diary-calendar/': '다이어리·달력', '/items/winter-goods/': '손난로·담요', '/institution/': '기관·학교 안내', '/faq/': '자주 묻는 질문', '/quote/': '견적 요청', '/season/': '시기별 추천', '/order/': '주문 방법', '/cases/': '납품 사례', '/about/': '회사 소개', '/proof/': '시안 확인' };
  var pg = function (k) { return NAME[k] ? NAME[k] + ' <span class="muted">' + esc(k) + '</span>' : esc(k); };
  var EMPTY = { traffic: [], leads: [], bookingClicks: [], searchIndex: [], aiCitations: [], questions: [], queries: [], ready: [] };

  var sum = function (rows, days, key, f) { return rows.reduce(function (n, r) { return n + (days.indexOf(r.day) >= 0 && (!f || f(r)) ? r[key] : 0); }, 0); };
  function delta(a, b, unit, long) {
    if (a == null || b == null) return '';
    var d = Math.round(a - b); if (!d) return '<span class="dl">' + (long ? '지난주와 같음' : '같음') + '</span>';
    return '<span class="dl ' + (d > 0 ? 'up' : 'dn') + '">' + '<span aria-hidden="true">' + (d > 0 ? '▲ ' : '▼ ') + '</span>' + won(Math.abs(d)) + (unit || '') + '<span class="sr">' + (d > 0 ? ' 늘었음' : ' 줄었음') + '</span>' + (long ? ' 지난주 대비' : '') + '</span>';
  }
  var none = function (when) { return '<p class="none"><b>미측정</b>' + when + '</p>'; };
  var card = function (label, v, p, unit, when) { return '<div class="card"><div class="l">' + label + '</div>' + (v == null ? '<div class="n na">미측정</div><span class="dl">' + when + '</span>' : '<div class="n">' + won(v) + (unit || '') + '</div>' + delta(v, p, unit, true)) + '</div>'; };
  var NEXT = '첫 집계: 홈페이지 공개 다음 날', NEXTAI = '첫 측정: 공개한 주';

  function draw() {
    var ex = mode === 'example', s = ex ? exampleStats() : EMPTY, has = s.traffic.length > 0, ai = s.aiCitations;
    var tag = ex ? '<span class="ex">예시</span>' : '';
    var rate = function (days, k, e) { var f = function (r) { return !e || r.engine === e; }; var a = sum(ai, days, 'asked', f); return a ? sum(ai, days, k, f) / a * 100 : null; };
    var pages = s.searchIndex.reduce(function (o, r) { o[r.pagePath] = o[r.pagePath] || r.indexed; return o; }, {}), pk = Object.keys(pages);
    var h = '<div class="mo"><h1>모니터</h1><p class="desc">어디서 들어와 무엇을 보고 얼마나 문의했는지, AI 답과 검색에 얼마나 나오는지 봅니다.<br>최근 7일(' + md(LAST[0]) + '~' + md(LAST[6]) + ')과 그 전 7일을 견줍니다.</p>' +
      '<div class="seg" role="group" aria-label="보기"><button data-m="example" aria-pressed="' + ex + '">예시 숫자로 보기</button><button data-m="empty" aria-pressed="' + !ex + '">공개 전 상태로 보기</button></div>' +
      (ex ? '<p class="exbar"><b>예시</b> 맨 아래 \'이 브라우저에서 열어 본 쪽\'만 빼고 모두 예시 숫자입니다. 홈페이지를 공개하면 실제 숫자로 바뀝니다.</p>' : '') +
      '<div class="cards">' + card('방문', has ? sum(s.traffic, LAST, 'sessions') : null, sum(s.traffic, PREV, 'sessions'), '', NEXT) +
      card('쪽 조회', has ? sum(s.traffic, LAST, 'views') : null, sum(s.traffic, PREV, 'views'), '', NEXT) +
      card('견적 요청 접수', has ? sum(s.leads, LAST, 'count') : null, sum(s.leads, PREV, 'count'), '건', NEXT) +
      card('전화·견적·구매 단추 누름', has ? sum(s.bookingClicks, LAST, 'count') : null, sum(s.bookingClicks, PREV, 'count'), '번', NEXT) + '</div>';

    // 방문과 들어온 길
    h += '<h2>들어온 길' + tag + '</h2>';
    if (!has) h += none(NEXT); else {
      var inPick = function (r) { return pick === 'all' || group(r.source) === pick; };
      var row = function (k, name) { var f = function (r) { return k === 'all' || group(r.source) === k; }; var a = sum(s.traffic, LAST, 'sessions', f); return '<tr class="' + (pick === k ? 'sel' : '') + '"><td><button class="lk" data-p="' + k + '" aria-pressed="' + (pick === k) + '">' + name + '</button></td><td class="num">' + won(a) + '</td><td>' + delta(a, sum(s.traffic, PREV, 'sessions', f)) + '</td></tr>'; };
      var vals = DAYS.map(function (d) { return sum(s.traffic, [d], 'sessions', inPick); }), raw = Math.max.apply(0, vals) || 1;
      var step = [1, 2, 5, 10, 20, 50, 100, 200, 500].filter(function (n) { return raw / n <= 4; })[0] || 1000, top = Math.ceil(raw / step) * step;
      var grid = ''; for (var g = 0; g <= top; g += step) grid += '<i style="bottom:' + g / top * 100 + '%"><span>' + g + '</span></i>';
      var name = pick === 'all' ? '전체' : SRC.filter(function (x) { return x[0] === pick; })[0][1];
      h += '<div class="split mon"><table><thead><tr><th>길</th><th class="num">최근 7일</th><th>지난주 대비</th></tr></thead><tbody>' + row('all', '전체') + SRC.map(function (x) { return row(x[0], x[1]); }).join('') + '</tbody></table>' +
        '<div class="panel"><p class="ct"><b>날짜별 방문 — ' + name + '</b><span id="tip" aria-live="polite">막대를 짚으면 그날 숫자가 보입니다</span></p><div class="chart"><div class="grid">' + grid + '</div><div class="bars">' +
        DAYS.map(function (d, i) { var t = md(d) + '(' + wd(d) + ') ' + won(vals[i]) + '번'; return '<button class="bar" data-t="' + t + '" aria-label="' + t + '"><span style="height:' + vals[i] / top * 100 + '%"></span></button>'; }).join('') +
        '</div></div><div class="xs">' + [0, 7, 14, 21, 29].map(function (i) { return '<span style="left:' + (i + .5) / 30 * 100 + '%">' + md(DAYS[i]) + '</span>'; }).join('') + '</div><details><summary>날짜별 숫자 표</summary><table><tbody>' + DAYS.map(function (d, i) { return '<tr><td>' + md(d) + '(' + wd(d) + ')</td><td class="num">' + won(vals[i]) + '</td></tr>'; }).reverse().join('') + '</tbody></table></details></div></div>';
    }

    // 많이 본 쪽
    h += '<h2>많이 본 쪽' + tag + '</h2>';
    if (!has) h += none(NEXT); else {
      var by = {}; s.traffic.forEach(function (r) { if (LAST.indexOf(r.day) >= 0) by[r.pagePath] = (by[r.pagePath] || 0) + r.views; });
      h += '<table><thead><tr><th>쪽</th><th class="num">조회(7일)</th><th>지난주 대비</th></tr></thead><tbody>' + Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }).map(function (k) { return '<tr><td>' + pg(k) + '</td><td class="num">' + won(by[k]) + '</td><td>' + delta(by[k], sum(s.traffic, PREV, 'views', function (r) { return r.pagePath === k; })) + '</td></tr>'; }).join('') + '</tbody></table>';
    }

    // AI 답
    h += '<h2>AI 답에 나온 비율' + tag + '</h2>';
    if (!ai.length) h += none(NEXTAI); else {
      var E = [['chatgpt', '챗GPT'], ['gemini', '제미나이']], cell = function (k, e) { var a = rate(LAST, k, e); return '<td class="num">' + (a == null ? '미측정' : won(a) + '%') + '</td><td>' + delta(a, rate(PREV, k, e), '%p') + '</td>'; };
      h += '<table class="wide"><thead><tr><th>AI</th><th class="num">우리 링크가 붙음</th><th>지난주 대비</th><th class="num">이름이 나옴</th><th>지난주 대비</th></tr></thead><tbody>' + E.map(function (e) { return '<tr><td>' + e[1] + '</td>' + cell('cited', e[0]) + cell('mentioned', e[0]) + '</tr>'; }).join('') + '</tbody></table>' +
        '<table class="mt"><thead><tr><th>물어본 말</th><th>AI</th><th>링크</th><th>이름</th></tr></thead><tbody>' + s.questions.map(function (q) { return '<tr><td>' + esc(q[0]) + '</td><td>' + (q[1] === 'chatgpt' ? '챗GPT' : '제미나이') + '</td><td>' + (q[2] ? '나옴' : '안 나옴') + '</td><td>' + (q[3] ? '나옴' : '안 나옴') + '</td></tr>'; }).join('') + '</tbody></table>';
    }

    // 검색 발견·준비도
    h += '<div class="split two"><div><h2>검색에 잡힌 쪽' + tag + '</h2>' + (!pk.length ? none(NEXT) : '<div class="panel"><p class="big"><b>' + pk.filter(function (k) { return pages[k]; }).length + '</b> / ' + pk.length + '쪽</p><p class="muted">구글이나 네이버 검색에 올라간 쪽입니다.</p></div><table class="mt"><thead><tr><th>찾아온 검색어</th><th class="num">누름(7일)</th></tr></thead><tbody>' + s.queries.map(function (q) { return '<tr><td>' + esc(q[0]) + '</td><td class="num">' + q[1] + '</td></tr>'; }).join('') + '</tbody></table>') + '</div>' +
      '<div><h2>AI·검색이 읽을 준비' + tag + '</h2>' + (!s.ready.length ? none(NEXT) : '<div class="panel"><p class="big"><b>' + s.ready.filter(function (r) { return r[1]; }).length + '</b> / ' + s.ready.length + '가지 됨</p><p class="muted">AI와 검색엔진이 홈페이지를 잘 읽는지 점검합니다.</p></div><table class="mt"><tbody>' + s.ready.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + (r[1] ? '됨' : '고칠 것') + '</td></tr>'; }).join('') + '</tbody></table>') + '</div></div>';

    // 이 브라우저에서 실제로 센 것
    var v = opt.visits(), ks = Object.keys(v).sort(function (a, b) { return v[b] - v[a]; }).slice(0, 8);
    h += '<h2>이 브라우저에서 열어 본 쪽</h2><p class="desc">예시가 아니라 지금 이 브라우저에서 센 숫자입니다.</p>' + (ks.length ? '<table><thead><tr><th>쪽</th><th class="num">연 횟수</th></tr></thead><tbody>' + ks.map(function (k) { return '<tr><td>' + pg(k) + '</td><td class="num">' + won(v[k]) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="muted">아직 연 쪽이 없습니다.</p>');
    view(h + '</div>');

    var root = document.getElementById('view');
    var on = function (sel, ev, f) { Array.prototype.forEach.call(root.querySelectorAll(sel), function (e) { e.addEventListener(ev, function () { f(e); }); }); };
    var tip = function (b) { document.getElementById('tip').textContent = b.dataset.t; };
    on('.seg button', 'click', function (b) { mode = b.dataset.m; draw(); root.querySelector('.seg [data-m=' + mode + ']').focus(); });
    on('.lk', 'click', function (b) { pick = b.dataset.p; draw(); root.querySelector('.lk[data-p=' + pick + ']').focus(); });
    ['mouseenter', 'focus', 'click'].forEach(function (ev) { on('.bar', ev, tip); });
  }
  draw();
};
