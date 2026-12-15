/* =========================================================================
 * app.js — 화면 로직 (입력 · 매칭 · 결과 렌더 · 공유 · 아카이브 필터)
 * 모든 계산은 브라우저 안에서만 이루어지며 서버로 전송되지 않습니다.
 * ========================================================================= */
(function () {
  'use strict';

  var ELES = ['목', '화', '토', '금', '수'];
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };
  var GAN_PAIR = { 목: '갑·을', 화: '병·정', 토: '무·기', 금: '경·신', 수: '임·계' };
  var GAN_NAME = { 목: '목(木)', 화: '화(火)', 토: '토(土)', 금: '금(金)', 수: '수(水)' };
  var EL_VAR = { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' };
  var ORGAN = {
    목: '간·담·눈·근육', 화: '심장·혈관·수면', 토: '위·소화·근육의 안정',
    금: '폐·기도·피부', 수: '신장·방광·허리·관절'
  };
  var CARE = {
    목: '눈을 자주 감고 목·어깨를 길게 늘여 주세요. 화면을 오래 보는 근무 뒤 5분 스트레칭이 가장 효과적입니다.',
    화: '손발이 차고 잠이 얕아지기 쉬워요. 야간 근무 뒤 미지근한 물로 씻고 발을 식히는 루틴이 도움이 됩니다.',
    토: '식사 시간이 무너지면 바로 소화가 흔들립니다. 교대 사이에 따뜻한 물 한 잔과 정해진 식사 시간을 지켜 주세요.',
    금: '환기가 나쁜 병동에서 기침과 피부 트러블이 잦아질 수 있어요. 하루 두 번 창문을 열고 길게 내쉬는 호흡을 해 보세요.',
    수: '물을 적게 마시고 소변을 오래 참는 습관이 허리와 신장에 부담을 줍니다. 근무 중 물병을 눈에 보이는 곳에 두세요.'
  };
  var HEALING = {
    목: ['새벽 공원 산책 20분', '화분 하나 키우기', '아침 스트레칭 10분', '손으로 쓰는 일기'],
    화: ['햇빛 아래 15분 걷기', '사우나·반신욕', '좋아하는 사람과 짧은 약속', '웃음 나오는 영상 보기'],
    토: ['정해진 시간에 세 끼', '맨발로 잔디 걷기', '방 한 칸 정리하기', '따뜻한 죽·국물 요리'],
    금: ['4초 들이쉬고 8초 내쉬는 호흡', '창문 열고 환기', '손 씻고 보습까지 한 세트', '서랍 하나 비우기'],
    수: ['물 1.5L 마시기', '잠드는 시간 고정', '반신욕 10분', '조용한 음악 듣기']
  };
  var HOSPITAL_STYLE = {
    목: '설명을 잘해 주는 곳을 선호합니다. 진료 시간이 길고 상담이 친절한 의원이 잘 맞아요.',
    화: '증상이 생기면 미루지 않고 바로 갑니다. 다만 급할수록 큰 병원부터 찾기보다 가까운 곳에서 시작해 보세요.',
    토: '한 번 정한 병원을 오래 다닙니다. 단골 의원을 하나 정해 두면 관리가 훨씬 편해집니다.',
    금: '장비와 리뷰를 꼼꼼히 봅니다. 검진 항목을 미리 정리해 가면 만족도가 높아요.',
    수: '증상을 오래 검색하고 늦게 갑니다. 2주 이상 이어지면 검색을 멈추고 진료를 받는 규칙을 두세요.'
  };
  var REGIONS = [
    { v: 'seoul', label: '서울·경기', off: -32 },
    { v: 'incheon', label: '인천', off: -33 },
    { v: 'daejeon', label: '대전·충청', off: -30 },
    { v: 'daegu', label: '대구·경북', off: -26 },
    { v: 'busan', label: '부산·울산·경남', off: -24 },
    { v: 'gwangju', label: '광주·전라', off: -32 },
    { v: 'gangwon', label: '강원', off: -28 },
    { v: 'jeju', label: '제주', off: -34 },
    { v: 'none', label: '보정 안 함 (표준시 135°E)', off: 0 },
    { v: 'custom', label: '직접 입력 (경도)', off: null }
  ];
  var JIN = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var JIN_HOURS = [23, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];

  /* ---------------- 유틸 ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pseudo(hash, id) {
    var h = hash;
    for (var i = 0; i < id.length; i++) h = (h * 131 + id.charCodeAt(i) * 17) % 99991;
    return ((h % 1000) / 1000) * 2 - 1;
  }
  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }
  function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(n) + '분'; }
  // 받침에 따라 조사를 고른다 (은/는, 이/가, 을/를)
  function josa(word, withBatchim, withoutBatchim) {
    var w = String(word || '').trim();
    if (!w) return withBatchim;
    var c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return withoutBatchim;
    return ((c - 0xAC00) % 28) ? withBatchim : withoutBatchim;
  }

  var state = { mode: 'nurse', calendar: 'solar', gender: 'male', region: 'seoul', offset: -32, hour12: null };
  var yearSel, monthSel, daySel, hourSel, minSel, regionSel, lonInput;

  /* ---------------- 폼 ---------------- */
  function buildSelects() {
    var y = new Date().getFullYear(), s = '';
    for (var yy = y; yy >= 1930; yy--) s += '<option value="' + yy + '">' + yy + '년</option>';
    yearSel.innerHTML = s;
    s = '';
    for (var m = 1; m <= 12; m++) s += '<option value="' + m + '">' + m + '월</option>';
    monthSel.innerHTML = s;
    s = '<option value="">시 선택</option>';
    for (var h = 0; h < 24; h++) {
      var zhi = JIN[Math.floor(((h + 1) % 24) / 2)];
      s += '<option value="' + h + '">' + SajuEngine.pad2(h) + '시 (' + zhi + '시)</option>';
    }
    hourSel.innerHTML = s;
    s = '<option value="0">00분</option>';
    for (var i = 10; i < 60; i += 10) s += '<option value="' + i + '">' + i + '분</option>';
    minSel.innerHTML = s;

    regionSel.innerHTML = REGIONS.map(function (r) {
      return '<option value="' + r.v + '">' + r.label + (r.off !== null && r.off !== 0 ? ' (' + signed(r.off) + ')' : '') + '</option>';
    }).join('');

    var chips = '';
    for (var k = 0; k < 12; k++) {
      chips += '<button type="button" class="zhi-chip" data-hour="' + JIN_HOURS[k] + '">' + JIN[k] + '시<small>'
        + SajuEngine.pad2(JIN_HOURS[k]) + '–</small></button>';
    }
    $('#zhiChips').innerHTML = chips;
    $$('.zhi-chip').forEach(function (b) {
      b.addEventListener('click', function () {
        hourSel.value = b.getAttribute('data-hour');
        minSel.value = 0;
        markZhi();
      });
    });
  }
  function markZhi() {
    var h = +hourSel.value;
    var idx = Math.floor(((h + 1) % 24) / 2);
    $$('.zhi-chip').forEach(function (b) {
      b.setAttribute('aria-pressed', +b.getAttribute('data-hour') === JIN_HOURS[idx] ? 'true' : 'false');
    });
  }
  function fillDays(keep) {
    var prev = keep ? daySel.value : null;
    var y = +yearSel.value, m = +monthSel.value, days = 31;
    if (state.calendar === 'lunar') {
      days = SajuEngine.lunarMonthDays(y, m) || 30;
      var leap = SajuEngine.leapMonthOf(y);
      var lw = $('#leapWrap');
      if (lw) lw.style.display = 'inline-flex';
      if (leap !== m && $('#leapMonth') && $('#leapMonth').checked) $('#leapMonth').checked = false;
      if (leap !== m && $('#leapMonth')) $('#leapMonth').disabled = true;
      else if ($('#leapMonth')) $('#leapMonth').disabled = false;
    } else {
      days = new Date(y, m, 0).getDate();
    }
    var s = '';
    for (var d = 1; d <= days; d++) s += '<option value="' + d + '">' + d + '일</option>';
    daySel.innerHTML = s;
    if (prev && +prev <= days) daySel.value = prev;
    updateLunarNote();
  }
  function updateLunarNote() {
    var n = $('#lunarNote');
    if (!n) return;
    if (state.calendar !== 'lunar') { n.textContent = '양력 입력 시 음력 생일은 자동 변환되어 함께 표시됩니다.'; return; }
    var y = +yearSel.value, m = +monthSel.value;
    var leap = SajuEngine.leapMonthOf(y);
    var sol = SajuEngine.lunarToSolar(y, m, +daySel.value, $('#leapMonth') && $('#leapMonth').checked);
    n.textContent = '음력 ' + y + '.' + m + '.' + ($('#leapMonth') && $('#leapMonth').checked ? '윤' : '') + daySel.value
      + (leap === m ? ' (이 해 윤' + leap + '월 있음)' : '')
      + (sol ? ' → 양력 ' + sol.y + '.' + sol.m + '.' + sol.d : ' (날짜 확인 필요)');
  }

  /* ---------------- 매칭 ---------------- */
  function dominantEl(d) {
    var best = '화', v = -1;
    Object.keys(d.el).forEach(function (k) { if (d.el[k] > v) { v = d.el[k]; best = k; } });
    return best;
  }
  function scoreDepts(saju) {
    var p = saju.pct;
    var list = window.DEPTS.map(function (d) {
      var base = 0;
      ELES.forEach(function (e) { base += (p[e] / 100) * (d.el[e] || 0); });
      var dom = dominantEl(d);
      var rel = SajuEngine.relation(saju.dayMaster.el, dom);
      var adj = 0;
      if (rel.key === 'in') adj += 0.030;
      else if (rel.key === 'same') adj += 0.022;
      else if (rel.key === 'saeng') adj += 0.014;
      else if (rel.key === 'geuk') adj -= 0.006;
      else adj -= 0.026;
      adj += ((saju.supportRatio - 50) / 100) * ((d.intensity - 65) / 100) * 0.06;
      adj += (((p['목'] + p['화']) / 100) - 0.42) * (d.people - 3) * 0.012;
      adj += pseudo(saju.hash, d.id) * 0.006;
      return { dept: d, dom: dom, rel: rel, raw: base + adj };
    });
    var raws = list.map(function (x) { return x.raw; });
    var mn = Math.min.apply(null, raws), mx = Math.max.apply(null, raws);
    list.forEach(function (x) { x.score = Math.round(46 + ((x.raw - mn) / (mx - mn || 1)) * 52); });
    list.sort(function (a, b) { return b.score - a.score; });
    return list;
  }
  function shiftFit(saju) {
    var p = saju.pct;
    var night = 42 + (p['수'] * 0.85 + p['금'] * 0.6 + p['토'] * 0.35) / 100 * 70
      - (p['화'] * 0.7 + p['목'] * 0.55) / 100 * 45 + (saju.supportRatio - 50) * 0.28;
    var day = 42 + (p['화'] * 0.8 + p['목'] * 0.7 + p['토'] * 0.5) / 100 * 70
      - (p['수'] * 0.5) / 100 * 40 + (50 - saju.supportRatio) * 0.18;
    return { night: Math.round(clamp(night, 8, 96)), day: Math.round(clamp(day, 8, 96)) };
  }
  function reasonFor(x, saju, mode) {
    return x.dept.name + josa(x.dept.name, '은', '는') + ' ' + x.dom + '(' + EL_HANJA[x.dom] + ') 기운이 중심인 곳이라, '
      + saju.dayMaster.label + ' 일간인 당신에게 ' + x.rel.tone + ' 자리예요. '
      + (mode === 'nurse' ? x.dept.nurse : x.dept.general);
  }

  /* ---------------- 결과 ---------------- */
  function renderResult(saju, mode) {
    var ranking = scoreDepts(saju);
    var top = ranking.slice(0, 3);
    var worst = ranking[ranking.length - 1];
    var shift = shiftFit(saju);
    state.ranking = ranking;

    var sortedEls = ELES.slice().sort(function (a, b) { return saju.counts[b] - saju.counts[a]; });
    var elBars = sortedEls.map(function (e) {
      return '<div class="el-bar"><div class="name" style="color:var(--' + EL_VAR[e] + ')">' + EL_HANJA[e] + ' ' + e + '</div>'
        + '<div class="track"><div class="fill el-' + e + '" style="width:0%" data-w="' + saju.pct[e] + '"></div></div>'
        + '<div class="val">' + saju.pct[e].toFixed(1) + '%</div></div>';
    }).join('');

    var pillarCells = [0, 1, 2, 3].map(function (i) {
      var pos = ['년', '월', '일', '시'][i];
      var g = saju.pillars.gan[i], z = saju.pillars.zhi[i];
      if (g === null || g === undefined) {
        return '<div class="pillar empty ' + (i === 2 ? 'day' : '') + '"><div class="pos">' + pos + '주</div>'
          + '<div class="han">··</div><div class="kr">시간 모름</div><div class="el">2글자 제외</div></div>';
      }
      return '<div class="pillar ' + (i === 2 ? 'day' : '') + '"><div class="pos">' + pos + '주' + (i === 2 ? ' · 일간' : '') + '</div>'
        + '<div class="han">' + SajuEngine.GAN_CN[g] + SajuEngine.ZHI_CN[z] + '</div>'
        + '<div class="kr">' + SajuEngine.GAN_KR[g] + SajuEngine.ZHI_KR[z] + '</div>'
        + '<div class="el">' + ELES[SajuEngine.GAN_EL[g]] + ' · ' + ELES[SajuEngine.ZHI_EL[z]] + '</div></div>';
    }).join('');

    var topCards = top.map(function (x, i) {
      var d = x.dept;
      return '<div class="match-card r' + (i + 1) + (i === 0 ? ' top' : '') + '">'
        + '<div class="rank">' + (i + 1) + '</div>'
        + '<div class="rc-main"><div class="rc-name"><span class="rc-emoji">' + d.emoji + '</span>' + esc(d.name)
        + '<small>' + esc(d.short) + ' · ' + esc(d.keyTag) + '</small></div>'
        + '<div class="rc-desc">' + esc(d.desc) + '</div></div>'
        + '<div class="rc-score">' + x.score + '<span>%</span></div></div>';
    }).join('');

    var reg = REGIONS.filter(function (r) { return r.v === state.region; })[0] || REGIONS[0];
    saju.regionLabel = reg.v === 'custom' ? '직접 입력' : reg.label;
    var shifted = saju.timeKnown && saju.trueSolar.dayShift !== 0;
    var trueSolarLine = saju.timeKnown
      ? '<div class="ts-line">📍 ' + esc(reg.v === 'custom' ? '직접 입력' : reg.label) + ' 출생 · 경도 '
        + signed(saju.trueSolar.offset) + ' 보정 → <b>진태양시 ' + saju.trueSolar.label + '</b>'
        + ' <span>(표준시 ' + saju.timeLabel + ')</span>'
        + (shifted ? '<br><span>경도 보정으로 날짜가 ' + (saju.trueSolar.dayShift < 0 ? '전날' : '다음날') + '로 넘어가 일주도 그 기준으로 계산했어요.</span>' : '')
        + '</div>'
      : '<div class="ts-line">📍 ' + esc(reg.label) + ' · 태어난 시간을 몰라 시주는 제외하고 6글자로 계산했어요.</div>';

    var dw = saju.daewoon;
    var nowYear = new Date().getFullYear();
    var myAge = nowYear - saju.solar.y;
    var dwHtml = '';
    if (dw) {
      dwHtml = '<div class="card"><h3 class="section-title">대운 흐름</h3>'
        + '<p class="section-sub">' + (dw.forward ? '순행(順行)' : '역행(逆行)') + ' · 대운수 ' + dw.startAge
        + ' · ' + (saju.gender === 'female' ? '여' : '남') + ' · 10년 단위</p>'
        + '<div class="dw-row">'
        + dw.list.map(function (x) {
          var cur = myAge >= x.age && myAge < x.age + 10;
          return '<div class="dw-item' + (cur ? ' now' : '') + '">'
            + '<div class="dw-age">' + x.age + '세</div>'
            + '<div class="dw-han">' + x.hanja + '</div>'
            + '<div class="dw-kr">' + x.ganji + '</div>'
            + '<div class="dw-yr">' + x.year + '</div></div>';
        }).join('')
        + '</div>';
      var curDw = dw.list.filter(function (x) { return myAge >= x.age && myAge < x.age + 10; })[0];
      if (curDw) {
        var dwEl = ELES[SajuEngine.GAN_EL[curDw.gan]];
        dwHtml += '<p class="dw-note">지금은 <b>' + curDw.ganji + '</b> 대운 — '
          + dwEl + '(' + EL_HANJA[dwEl] + ') 기운이 강해지는 10년입니다. '
          + dwEl + ' 기운을 쓰는 자리(아래 랭킹 상위 부서)에서 특히 힘이 나요.</p>';
      }
      dwHtml += '</div>';
    }

    var modeBlock;
    if (mode === 'nurse') {
      var myEl = saju.dayMaster.el;
      var inEl = ELES[(SajuEngine.EL_IDX[myEl] + 4) % 5];
      var gwanEl = ELES[(SajuEngine.EL_IDX[myEl] + 2) % 5];
      var saengEl = ELES[(SajuEngine.EL_IDX[myEl] + 1) % 5];
      modeBlock =
        '<div class="card">'
        + '<h3 class="section-title">프리셉터·동료 궁합</h3>'
        + '<p class="section-sub">' + esc(saju.dayMaster.label) + ' 일간 기준 상생·상극으로 본 관계의 결</p>'
        + '<p class="rline"><b>잘 맞는 선생님</b> — ' + GAN_PAIR[inEl] + ' (' + GAN_NAME[inEl] + ') 기운. '
        + '교육이 술술 흡수되고 같은 지적도 덜 아프게 남습니다. '
        + GAN_PAIR[saju.dayMaster.el] + ' (' + GAN_NAME[saju.dayMaster.el] + ') 기운의 동기와는 편하지만 은근한 경쟁이 생깁니다.</p>'
        + '<p class="rline"><b>긴장되는 선생님</b> — ' + GAN_PAIR[gwanEl] + ' (' + GAN_NAME[gwanEl] + ') 기운. '
        + '실수를 두려워하게 만드는 관계예요. 나쁜 인연이 아니라 훈련이 되는 인연이니 배울 것만 정확히 가져오는 태도가 필요합니다.</p>'
        + '<p class="rline" style="margin-bottom:0"><b>같이 일하면 편한 동료</b> — ' + GAN_PAIR[saengEl] + ' (' + GAN_NAME[saengEl] + ') 기운. '
        + '내가 베푸는 쪽이 되지만 손발이 잘 맞습니다.</p>'
        + '</div>'
        + '<div class="card">'
        + '<h3 class="section-title">3교대 vs 데이근무</h3>'
        + '<p class="section-sub">수·금은 밤, 화·목은 낮에 강한 기운입니다</p>'
        + '<div class="shift">'
        + '<div class="shift-row"><div class="sh-top"><b>🌙 3교대·야간 적성</b><span>' + shift.night + '점</span></div>'
        + '<div class="track"><div class="fill" style="width:0%;background:linear-gradient(90deg,#C7D8FB,#8FAEEF)" data-w="' + shift.night + '"></div></div></div>'
        + '<div class="shift-row"><div class="sh-top"><b>☀️ 데이근무 적성</b><span>' + shift.day + '점</span></div>'
        + '<div class="track"><div class="fill" style="width:0%;background:linear-gradient(90deg,#FFE0B8,#FFA97C)" data-w="' + shift.day + '"></div></div></div>'
        + '</div>'
        + '<div class="shift-verdict">'
        + (shift.night > shift.day
          ? '밤의 기운이 더 강한 사주예요. 교대 근무가 오히려 집중을 올려 줍니다. 다만 야간 2회 연속 뒤에는 하루를 온전히 비워 두세요.'
          : '낮의 기운이 더 강한 사주예요. 데이 전담이나 외래·검진 쪽이 몸에 편합니다. 교대가 불가피하다면 야간 뒤 회복 시간을 먼저 확보하세요.')
        + '</div></div></div>';
    } else {
      var weak = saju.lacking[0], strongest = sortedEls[0];
      modeBlock =
        '<div class="card">'
        + '<h3 class="section-title">내 사주로 본 건강 관리</h3>'
        + '<p class="section-sub">가장 약한 ' + weak + '(' + EL_HANJA[weak] + ') 기운을 채우는 방식</p>'
        + '<p class="rline">사주에서 ' + weak + ' 기운이 ' + saju.pct[weak].toFixed(1) + '%로 가장 적습니다. 이 기운은 '
        + ORGAN[weak] + '과 연결돼요. ' + CARE[weak] + '</p>'
        + '<p class="rline">반대로 ' + strongest + '(' + EL_HANJA[strongest] + ') 기운이 ' + saju.pct[strongest].toFixed(1)
        + '%로 가장 강합니다. 넘치는 기운은 ' + ORGAN[strongest] + ' 쪽에 부담으로 몰리기 쉬워요.</p>'
        + '<div class="chips" style="justify-content:flex-start">'
        + HEALING[weak].map(function (h) { return '<span class="chip green">🌱 ' + h + '</span>'; }).join('')
        + '</div></div>'
        + '<div class="card">'
        + '<h3 class="section-title">병원에 가는 나의 스타일</h3>'
        + '<p class="section-sub">' + esc(saju.dayMaster.label) + ' · ' + esc(saju.strength) + ' 기준</p>'
        + '<p class="rline" style="margin-bottom:0">' + HOSPITAL_STYLE[strongest] + ' '
        + (saju.supportRatio >= 58
          ? '기운이 강한 편이라 아픈 것을 참고 미루는 경향이 있어요. 증상이 2주를 넘기면 진료를 받는 규칙을 두세요.'
          : '기운이 여린 편이라 작은 증상도 크게 느껴질 수 있어요. 검진으로 확인하면 마음이 놓입니다.')
        + '</p></div>';
    }

    var rankItems = ranking.map(function (x, i) {
      return '<div class="rank-item"><div class="no">' + (i + 1) + '</div>'
        + '<div class="nm">' + esc(x.dept.name) + '<small>' + esc(x.dept.keyTag) + '</small></div>'
        + '<div class="bar"><i style="width:' + x.score + '%"></i></div>'
        + '<div class="pc">' + x.score + '%</div></div>';
    }).join('');

    var html =
      '<div class="result-head">'
      + '<div class="eyebrow">' + (mode === 'nurse' ? '💉 간호사·보건계열 모드' : '🏥 일반인 재미 모드') + '</div>'
      + '<div class="who">내 사주에 <span>찰떡인 자리</span></div>'
      + '<div class="when">' + esc(saju.solarLabel) + ' ' + esc(saju.timeLabel)
      + ' · ' + (saju.gender === 'female' ? '여' : '남') + ' · ' + esc(saju.zodiac) + '띠'
      + (saju.calendar === 'lunar' ? ' · 음력 ' + saju.lunar.y + '.' + saju.lunar.m + '.' + saju.lunar.d + (saju.lunar.leap ? ' (윤달)' : '') : '')
      + '</div></div>'

      + '<div class="card" style="margin-top:14px">'
      + trueSolarLine
      + '<div class="saju-table">' + pillarCells + '</div>'
      + '<div class="daymaster"><div class="big">' + saju.dayMaster.kr + saju.dayMaster.el + ' (' + saju.dayMaster.cn + ')</div>'
      + '<div class="cap">일간 · ' + saju.dayMaster.yinYang + ' · ' + esc(saju.strength) + ' · 월지 ' + esc(saju.jie.monthName) + '</div></div>'
      + '<div class="el-bars">' + elBars + '</div>'
      + '<div class="chips">'
      + '<span class="chip">부족한 기운 <strong>' + saju.lacking.join('·') + '</strong></span>'
      + '<span class="chip">강한 기운 <strong>' + sortedEls[0] + '</strong></span>'
      + '<span class="chip">절입 <strong>' + esc(saju.jie.name) + '</strong> ' + esc(saju.jie.at.slice(5)) + '</span>'
      + (saju.timeKnown ? '' : '<span class="chip">시주 제외 · 6글자 계산</span>')
      + '</div></div>'

      + '<div class="card">'
      + '<h3 class="section-title">' + (mode === 'nurse' ? '찰떡인 근무 부서 Top 3' : '내가 의료인이었다면 Top 3') + '</h3>'
      + '<p class="section-sub">오행 비율 · 일간 관계 · 업무 강도 적성을 함께 계산한 결과</p>'
      + topCards
      + '<div class="match-reason">① ' + reasonFor(top[0], saju, mode) + '</div>'
      + '<div class="worst"><div class="w-head"><span>' + worst.dept.emoji + '</span>워스트 케미 · ' + esc(worst.dept.name)
      + '<span style="margin-left:auto;font-size:13px;color:var(--ink-3)">' + worst.score + '%</span></div>'
      + '<p>' + esc(worst.dept.name) + josa(worst.dept.name, '은', '는') + ' 강도 '
      + worst.dept.intensity + ', 사람 상대 ' + worst.dept.people + '/5인데 사주에 그 기운이 모자라요. '
      + esc(worst.dept.caution) + '</p></div>'
      + '<details class="ranking"><summary>33개 부서 전체 랭킹 보기</summary><div class="rank-list">' + rankItems + '</div></details>'
      + '</div>'

      + modeBlock
      + dwHtml

      + '<div class="card">'
      + '<h3 class="section-title">결과 공유하기</h3>'
      + '<p class="section-sub">카드로 저장하거나 링크를 보내면 같은 결과가 열립니다</p>'
      + '<div id="cardPreview"></div>'
      + '<div class="share">'
      + '<button class="primary" id="btnCard">🖼️ 결과 카드 저장</button>'
      + '<button id="btnShare">💬 공유하기</button>'
      + '<button id="btnLink">🔗 링크 복사</button>'
      + '<button id="btnText">📋 문구 복사</button>'
      + '</div>'
      + '<p class="share-note">생년월일은 서버에 저장되지 않고 브라우저 안에서만 계산됩니다.</p>'
      + '</div>';

    var box = $('#result');
    box.innerHTML = html;
    box.classList.add('show');
    requestAnimationFrame(function () {
      $$('#result .fill').forEach(function (f) { f.style.width = (f.getAttribute('data-w') || 0) + '%'; });
    });

    $('#btnCard').addEventListener('click', function () { saveCard(saju, mode, top); });
    $('#btnShare').addEventListener('click', function () { shareResult(saju, mode, top); });
    $('#btnLink').addEventListener('click', function () { copyLink(saju, mode); });
    $('#btnText').addEventListener('click', function () { copyText(saju, mode, top); });

    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------------- 공유 ---------------- */
  function shareUrl(saju, mode) {
    var i = state.input;
    var q = ['y=' + i.y, 'm=' + i.m, 'd=' + i.d, 'c=' + i.calendar];
    if (i.calendar === 'lunar' && i.leap) q.push('l=1');
    if (i.timeKnown) { q.push('h=' + i.hour); q.push('mi=' + i.minute); }
    q.push('g=' + state.gender);
    q.push('rg=' + state.region);
    q.push('of=' + state.offset);
    q.push('md=' + mode);
    return location.origin + location.pathname + '?' + q.join('&');
  }
  function shareText(saju, mode, top) {
    var lines = [];
    lines.push('🔮 사주로 본 ' + (mode === 'nurse' ? '찰떡 근무 부서' : '찰떡 진료과'));
    lines.push(saju.dayMaster.label + ' · ' + saju.solarLabel + (saju.timeKnown ? ' ' + saju.trueSolar.label + ' (진태양시)' : ' · 시간 모름'));
    top.forEach(function (x, i) { lines.push((i + 1) + '위 ' + x.dept.name + ' ' + x.score + '%'); });
    lines.push('내 사주에 맞는 병원·진료과 테스트');
    lines.push(shareUrl(saju, mode));
    return lines.join('\n');
  }
  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); resolve(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }
  function copyLink(saju, mode) {
    copyToClipboard(shareUrl(saju, mode)).then(function () { toast('링크를 복사했어요'); })
      .catch(function () { toast('복사가 안 되면 주소창의 링크를 복사해 주세요'); });
  }
  function copyText(saju, mode, top) {
    copyToClipboard(shareText(saju, mode, top)).then(function () { toast('공유 문구를 복사했어요 · 카카오톡에 붙여넣기'); })
      .catch(function () { toast('복사에 실패했어요'); });
  }
  function shareResult(saju, mode, top) {
    var text = shareText(saju, mode, top);
    if (navigator.share) {
      navigator.share({ title: '사주로 보는 병원·진료과 테스트', text: text }).catch(function () { });
    } else copyText(saju, mode, top);
  }
  function saveCard(saju, mode, top) {
    try {
      var dataUrl = window.SajuCard.render(saju, mode, null, top);
      var prev = $('#cardPreview');
      prev.innerHTML = '<img alt="결과 카드 미리보기" src="' + dataUrl + '">';
      prev.classList.add('show');
      var a = document.createElement('a');
      a.href = dataUrl;
      a.download = '사주병원적성_' + saju.solarLabel.replace(/[^0-9]/g, '') + '.png';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      toast('카드를 저장했어요 · 길게 눌러 저장도 가능');
    } catch (e) {
      toast('카드 저장에 실패했어요. 화면 캡처를 이용해 주세요.');
    }
  }

  /* ---------------- 실행 ---------------- */
  function readForm() {
    var timeKnown = !$('#unknownTime').checked && hourSel.value !== '';
    return {
      y: +yearSel.value, m: +monthSel.value, d: +daySel.value,
      hour: timeKnown ? +hourSel.value : null,
      minute: timeKnown ? +minSel.value : 0,
      calendar: state.calendar,
      leap: !!(state.calendar === 'lunar' && $('#leapMonth') && $('#leapMonth').checked),
      timeKnown: timeKnown,
      gender: state.gender,
      lonOffset: state.offset
    };
  }
  function run() {
    var f = readForm();
    if (!f.y || !f.m || !f.d) { toast('생년월일을 선택해 주세요'); return; }
    if (state.calendar === 'lunar' && !SajuEngine.lunarToSolar(f.y, f.m, f.d, f.leap)) {
      toast('음력 날짜를 확인해 주세요 (없는 날짜예요)'); return;
    }
    var btn = $('#btnRun'), label = btn.innerHTML;
    btn.innerHTML = '만세력 계산 중…'; btn.disabled = true;
    setTimeout(function () {
      try {
        var saju = SajuEngine.analyze(f);
        if (saju.error) { toast('날짜를 다시 확인해 주세요'); btn.innerHTML = label; btn.disabled = false; return; }
        state.input = f;
        renderResult(saju, state.mode);
        history.replaceState(null, '', shareUrl(saju, state.mode));
      } catch (e) {
        console.error(e);
        toast('계산 중 문제가 생겼어요. 생년월일을 다시 확인해 주세요.');
      }
      btn.innerHTML = label; btn.disabled = false;
    }, 130);
  }

  /* ---------------- 초기화 ---------------- */
  function init() {
    yearSel = $('#year'); monthSel = $('#month'); daySel = $('#day');
    hourSel = $('#hour'); minSel = $('#minute');
    regionSel = $('#region'); lonInput = $('#lon');
    buildSelects();
    yearSel.value = 1998; monthSel.value = 3; fillDays(false); daySel.value = 21;
    hourSel.value = 10; markZhi();

    monthSel.addEventListener('change', function () { fillDays(false); });
    yearSel.addEventListener('change', function () { fillDays(false); });
    daySel.addEventListener('change', updateLunarNote);
    hourSel.addEventListener('change', markZhi);

    $$('.mode-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.mode = b.getAttribute('data-mode');
        $$('.mode-btn').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      });
    });
    $$('.gen-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.gender = b.getAttribute('data-gender');
        $$('.gen-btn').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      });
    });
    $$('.cal-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.calendar = b.getAttribute('data-cal');
        $$('.cal-btn').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        var lw = $('#leapWrap');
        if (lw) lw.style.display = state.calendar === 'lunar' ? 'inline-flex' : 'none';
        fillDays(true);
      });
    });
    regionSel.addEventListener('change', function () {
      var r = REGIONS.filter(function (x) { return x.v === regionSel.value; })[0];
      state.region = r.v;
      var wrap = $('#manualLon');
      if (r.v === 'custom') { wrap.style.display = 'flex'; if (!lonInput.value) lonInput.value = 128.6; state.offset = Math.round(((+lonInput.value) - 135) * 4); }
      else { wrap.style.display = 'none'; state.offset = r.off; }
      updateOffsetNote();
    });
    lonInput.addEventListener('input', function () {
      var lon = parseFloat(lonInput.value);
      if (!isNaN(lon)) { state.offset = Math.round((lon - 135) * 4); updateOffsetNote(); }
    });
    $('#unknownTime').addEventListener('change', function () {
      var off = $('#unknownTime').checked;
      hourSel.disabled = off; minSel.disabled = off;
      hourSel.style.opacity = off ? .4 : 1; minSel.style.opacity = off ? .4 : 1;
      $$('.zhi-chip').forEach(function (b) { b.disabled = off; b.style.opacity = off ? .4 : 1; });
    });
    $('#btnRun').addEventListener('click', run);
    updateOffsetNote();

    // 공유 링크 복원
    var q = new URLSearchParams(location.search);
    if (q.get('y') && q.get('m') && q.get('d')) {
      yearSel.value = q.get('y'); monthSel.value = q.get('m');
      state.calendar = q.get('c') === 'lunar' ? 'lunar' : 'solar';
      $$('.cal-btn').forEach(function (o) { o.setAttribute('aria-pressed', o.getAttribute('data-cal') === state.calendar ? 'true' : 'false'); });
      if ($('#leapWrap')) $('#leapWrap').style.display = state.calendar === 'lunar' ? 'inline-flex' : 'none';
      fillDays(false); daySel.value = q.get('d');
      if (q.get('l') === '1' && $('#leapMonth')) $('#leapMonth').checked = true;
      if (q.get('h') !== null && q.get('h') !== '') { hourSel.value = q.get('h'); minSel.value = q.get('mi') || 0; markZhi(); }
      else { $('#unknownTime').checked = true; hourSel.disabled = minSel.disabled = true; }
      if (q.get('g') === 'female') {
        state.gender = 'female';
        $$('.gen-btn').forEach(function (o) { o.setAttribute('aria-pressed', o.getAttribute('data-gender') === 'female' ? 'true' : 'false'); });
      }
      if (q.get('rg')) {
        state.region = q.get('rg'); regionSel.value = q.get('rg');
        if (state.region === 'custom') { $('#manualLon').style.display = 'flex'; if (q.get('of')) { lonInput.value = (135 + (+q.get('of') / 4)).toFixed(1); } }
      }
      state.offset = q.get('of') !== null ? +q.get('of') : (REGIONS.filter(function (r) { return r.v === state.region; })[0] || {}).off || 0;
      updateOffsetNote();
      if (q.get('md') === 'general') {
        state.mode = 'general';
        $$('.mode-btn').forEach(function (o) { o.setAttribute('aria-pressed', o.getAttribute('data-mode') === 'general' ? 'true' : 'false'); });
      }
      setTimeout(run, 80);
    }

    // 모달 / 아카이브
    $$('[data-modal]').forEach(function (b) {
      b.addEventListener('click', function () {
        var m = $('#' + b.getAttribute('data-modal'));
        if (m) m.classList.add('show');
      });
    });
    $$('.modal-back').forEach(function (m) {
      m.addEventListener('click', function (e) { if (e.target === m) m.classList.remove('show'); });
    });
    $$('.modal .close').forEach(function (c) {
      c.addEventListener('click', function () { c.closest('.modal-back').classList.remove('show'); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') $$('.modal-back.show').forEach(function (m) { m.classList.remove('show'); });
    });
    initArchive();
  }

  function updateOffsetNote() {
    var n = $('#offsetNote');
    if (!n) return;
    n.innerHTML = '진태양시 보정 <b>' + signed(state.offset) + '</b> · 한국 표준자오선 135°E 기준'
      + (state.offset === 0 ? ' (보정 없음)' : '');
  }

  function initArchive() {
    var tabs = $$('.cat-tab'), search = $('#artSearch'), arts = $$('details.art'), cur = 'all';
    function apply() {
      var kw = ((search && search.value) || '').trim().toLowerCase();
      var shown = 0;
      arts.forEach(function (a) {
        var ok = (cur === 'all' || a.getAttribute('data-cat') === cur)
          && (!kw || a.textContent.toLowerCase().indexOf(kw) > -1);
        a.classList.toggle('hidden', !ok);
        if (ok) shown++;
      });
      // 카테고리 묶음 제목은 보이는 항목이 없으면 함께 숨긴다
      $$('.art-group').forEach(function (g) {
        var n = g.nextElementSibling, any = false;
        while (n && !n.classList.contains('art-group')) {
          if (n.classList.contains('art') && !n.classList.contains('hidden')) any = true;
          n = n.nextElementSibling;
        }
        g.classList.toggle('hidden', !any);
      });
      var c = $('#artCount');
      if (c) c.textContent = shown + '편';
    }
    // #dept-er 같은 링크로 들어오면 해당 글을 펼친다
    if (location.hash) {
      var el = document.getElementById(location.hash.slice(1));
      if (el && el.tagName === 'DETAILS') {
        el.open = true;
        setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 150);
      }
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        cur = t.getAttribute('data-cat');
        tabs.forEach(function (o) { o.setAttribute('aria-pressed', o === t ? 'true' : 'false'); });
        apply();
      });
    });
    if (search) search.addEventListener('input', apply);
    apply();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
