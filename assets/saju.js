/* =========================================================================
 * saju.js — 사주(四柱) 계산 엔진 (브라우저 전용, 외부 전송 없음)
 * -------------------------------------------------------------------------
 *  · 음력→양력 변환 : 한국천문연구원 음양력 데이터 기반 korean-lunar-calendar (vendor/)
 *  · 절기(節氣) 시각 : lunar-javascript(6tail) 계산값(북경시) + 1시간 = 한국표준시
 *  · 일주(日柱)      : 율리우스적일(Julian Day Number) 기반 60갑자 순환
 *  · 년주/월주       : 입춘·12절 절입 시각 기준 (한국표준시 = 물리적 시각)
 *  · 시주(時柱)      : 출생지 경도 보정 진태양시(眞太陽時)의 시지 + 일간으로 산출
 *  · 대운(大運)      : 성별·년간 음양으로 순행/역행, 절입까지 일수 ÷ 3
 * ========================================================================= */
var SajuEngine = (function () {
  'use strict';

  var GAN_KR = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var GAN_CN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var ZHI_KR = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var ZHI_CN = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ZHI_ANIMAL = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  var ELES = ['목', '화', '토', '금', '수'];
  var GAN_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];            // 목 화 토 금 수
  var ZHI_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];      // 자축인묘진사오미신유술해

  var ZHI_HIDDEN = [
    [9], [5, 7, 4], [0, 2, 4], [1], [1, 9, 4], [2, 4, 6],
    [3, 5], [1, 3, 5], [4, 6, 8], [7], [6, 3, 4], [8, 0]
  ];

  var JIE = [
    { cn: '立春', ko: '입춘', zhi: 2, monthName: '인월' },
    { cn: '惊蛰', ko: '경칩', zhi: 3, monthName: '묘월' },
    { cn: '清明', ko: '청명', zhi: 4, monthName: '진월' },
    { cn: '立夏', ko: '입하', zhi: 5, monthName: '사월' },
    { cn: '芒种', ko: '망종', zhi: 6, monthName: '오월' },
    { cn: '小暑', ko: '소서', zhi: 7, monthName: '미월' },
    { cn: '立秋', ko: '입추', zhi: 8, monthName: '신월' },
    { cn: '白露', ko: '백로', zhi: 9, monthName: '유월' },
    { cn: '寒露', ko: '한로', zhi: 10, monthName: '술월' },
    { cn: '立冬', ko: '입동', zhi: 11, monthName: '해월' },
    { cn: '大雪', ko: '대설', zhi: 0, monthName: '자월' },
    { cn: '小寒', ko: '소한', zhi: 1, monthName: '축월' }
  ];

  function mod(n, m) { return ((n % m) + m) % m; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- 1. 율리우스적일 ---------- */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy +
      Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  /* ---------- 2. 음력 ↔ 양력 ---------- */
  function lunarToSolar(y, m, d, leap) {
    try {
      var cal = new KoreanLunarCalendar();
      if (!cal.setLunarDate(y, m, d, !!leap)) return null;
      var s = cal.getSolarCalendar();
      return { y: s.year, m: s.month, d: s.day };
    } catch (e) { return null; }
  }
  function lunarMonthDays(y, m) {
    try {
      var cal = new KoreanLunarCalendar();
      if (!cal.setLunarDate(y, m, 29, false)) return 0;
      return cal.setLunarDate(y, m, 30, false) ? 30 : 29;
    } catch (e) { return 0; }
  }
  function leapMonthOf(y) {
    var found = 0;
    try {
      var cal = new KoreanLunarCalendar();
      for (var mm = 1; mm <= 12; mm++) {
        if (cal.setLunarDate(y, mm, 1, true)) {
          var l = cal.getLunarCalendar();
          if (l.intercalation) { found = mm; break; }
        }
      }
    } catch (e) { }
    return found;
  }

  /* ---------- 3. 절기 시각 (한국표준시) ---------- */
  var jieCache = {};
  function jieQiTime(solarYear, jie) {
    var key = solarYear + '|' + jie.cn;
    if (jieCache[key] !== undefined) return jieCache[key];
    var val = null;
    try {
      var lun = Solar.fromYmd(solarYear, 6, 1).getLunar();
      var s = lun._getJieQiSolar(jie.cn);
      if (s) {
        // 북경시(UTC+8) → 한국표준시(UTC+9) = +1시간
        var utc = Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute(), s.getSecond());
        var t = new Date(utc + 3600 * 1000);
        val = {
          y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(),
          h: t.getUTCHours(), mi: t.getUTCMinutes(),
          epoch: utc + 3600 * 1000,
          label: jie.ko
        };
      }
    } catch (e) { val = null; }
    jieCache[key] = val;
    return val;
  }

  function epochOf(y, m, d, h, mi) { return Date.UTC(y, m - 1, d, h || 0, mi || 0, 0); }

  /* ---------- 4. 사주 계산 ---------- */
  function analyze(opt) {
    var y = opt.y, m = opt.m, d = opt.d;
    var minute = opt.minute || 0;
    var calendar = opt.calendar || 'solar';
    var isLunar = calendar === 'lunar';
    var timeKnown = opt.timeKnown !== false && opt.hour !== null && opt.hour !== undefined;
    var gender = opt.gender === 'female' ? 'female' : 'male';
    var offsetMin = Math.round(opt.lonOffset || 0);

    var solar = isLunar ? lunarToSolar(y, m, d, opt.leap) : { y: y, m: m, d: d };
    if (!solar) return { error: 'INVALID_LUNAR' };
    var sy = solar.y, sm = solar.m, sd = solar.d;

    var stdHour = timeKnown ? opt.hour : 12;
    var birthEpoch = epochOf(sy, sm, sd, stdHour, minute);

    /* --- 진태양시(경도 보정) --- */
    var corrMin = timeKnown ? (stdHour * 60 + minute + offsetMin) : null;
    var dayShift = 0, trueHour = stdHour, trueMinute = minute;
    if (timeKnown) {
      trueHour = Math.floor(corrMin / 60); trueMinute = ((corrMin % 60) + 60) % 60;
      while (trueHour < 0) { trueHour += 24; dayShift -= 1; }
      while (trueHour >= 24) { trueHour -= 24; dayShift += 1; }
    }

    /* --- 년주: 입춘 --- */
    var lichun = jieQiTime(sy, JIE[0]);
    var sajuYear = sy;
    if (lichun && birthEpoch < lichun.epoch) sajuYear = sy - 1;
    var yGan = mod(sajuYear - 4, 10), yZhi = mod(sajuYear - 4, 12);

    /* --- 월주: 12절 중 출생 직전 절입 --- */
    var candidates = [];
    [sy - 1, sy, sy + 1].forEach(function (yy) {
      JIE.forEach(function (j) {
        var t = jieQiTime(yy, j);
        if (t) candidates.push({ j: j, t: t });
      });
    });
    candidates.sort(function (a, b) { return a.t.epoch - b.t.epoch; });
    var cur = null, prev = null, next = null;
    for (var i = 0; i < candidates.length; i++) {
      if (candidates[i].t.epoch <= birthEpoch) { cur = candidates[i]; prev = candidates[i - 1] || null; next = candidates[i + 1] || null; }
    }
    if (!cur) { cur = candidates[0]; next = candidates[1] || null; }
    var mZhi = cur.j.zhi;
    var inMonthOrder = mod(mZhi - 2, 12);
    var mGan = mod(yGan * 2 + 2 + inMonthOrder, 10);

    /* --- 일주 (진태양시로 날짜가 넘어간 경우 반영) --- */
    var dayIdx = mod(jdn(sy, sm, sd) + dayShift + 49, 60);
    var dGan = dayIdx % 10, dZhi = dayIdx % 12;

    /* --- 시주 (진태양시) --- */
    var tGan = null, tZhi = null, hourBranch = null;
    if (timeKnown) {
      hourBranch = Math.floor(mod(trueHour + 1, 24) / 2);
      tZhi = hourBranch;
      tGan = mod(dGan * 2 + hourBranch, 10);
    }

    /* --- 오행 세기 --- */
    var counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    var chars = [];
    function addGan(pos, gi, w) {
      var el = ELES[GAN_EL[gi]]; counts[el] += w;
      chars.push({ pos: pos, type: 'gan', kr: GAN_KR[gi], cn: GAN_CN[gi], el: el, ganIdx: gi, weight: w });
    }
    function addZhi(pos, zi, w) {
      var el = ELES[ZHI_EL[zi]]; counts[el] += w;
      chars.push({ pos: pos, type: 'zhi', kr: ZHI_KR[zi], cn: ZHI_CN[zi], el: el, zhiIdx: zi, weight: w });
    }
    addGan('년', yGan, 1); addZhi('년', yZhi, 1);
    addGan('월', mGan, 1); addZhi('월', mZhi, 1.2);
    addGan('일', dGan, 1); addZhi('일', dZhi, 1);
    if (timeKnown) { addGan('시', tGan, 1); addZhi('시', tZhi, 1); }

    var total = 0;
    ELES.forEach(function (e) { total += counts[e]; });
    var pct = {};
    ELES.forEach(function (e) { pct[e] = Math.round((counts[e] / total) * 1000) / 10; });

    /* --- 십성 --- */
    var myEl = GAN_EL[dGan];
    function relationOf(gi) {
      var el = GAN_EL[gi];
      var same = (gi % 2) === (dGan % 2);
      if (el === myEl) return same ? '비견' : '겁재';
      if ((myEl + 1) % 5 === el) return same ? '식신' : '상관';
      if ((myEl + 2) % 5 === el) return same ? '편재' : '정재';
      if ((el + 2) % 5 === myEl) return same ? '편관' : '정관';
      return same ? '편인' : '정인';
    }
    var tenGods = {};
    ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인']
      .forEach(function (k) { tenGods[k] = 0; });
    chars.forEach(function (c) {
      if (c.type === 'gan') tenGods[relationOf(c.ganIdx)] += c.weight;
      else tenGods[relationOf(ZHI_HIDDEN[c.zhiIdx][0])] += c.weight;
    });

    /* --- 신강/신약 --- */
    var saengMe = ELES[mod(myEl + 4, 5)];
    var support = counts[ELES[myEl]] + counts[saengMe];
    var monthZhiEl = ELES[ZHI_EL[mZhi]];
    if (monthZhiEl === ELES[myEl] || monthZhiEl === saengMe) support += 1.5;
    var supportRatio = Math.round((support / (total + 1.5)) * 1000) / 10;
    var strength = supportRatio >= 58 ? '신강(身强)' : (supportRatio <= 42 ? '신약(身弱)' : '중화(中和)');

    /* --- 부족/과다 오행 --- */
    var sorted = ELES.slice().sort(function (a, b) { return counts[a] - counts[b]; });
    var lacking = sorted.slice(0, 2).filter(function (e) { return pct[e] <= 15; });
    if (!lacking.length) lacking = [sorted[0]];

    /* --- 대운 --- */
    var daewoon = null;
    try {
      var forward = ((yGan % 2 === 0) && gender === 'male') || ((yGan % 2 === 1) && gender === 'female');
      var target = forward ? next : prev;
      var days = target ? (target.t.epoch - birthEpoch) / 86400000 : 30;
      var startAge = Math.max(1, Math.round(Math.abs(days) / 3));
      var list = [];
      for (var k = 0; k < 8; k++) {
        var gi = mod((forward ? mGan + k + 1 : mGan - k - 1), 10);
        var zi = mod((forward ? mZhi + k + 1 : mZhi - k - 1), 12);
        list.push({
          age: startAge + k * 10,
          year: sy + startAge + k * 10,
          gan: gi, zhi: zi,
          ganji: GAN_KR[gi] + ZHI_KR[zi],
          hanja: GAN_CN[gi] + ZHI_CN[zi]
        });
      }
      daewoon = { forward: forward, startAge: startAge, list: list };
    } catch (e) { daewoon = null; }

    var monthJie = {
      name: cur.j.ko, zhi: ZHI_KR[cur.j.zhi], monthName: cur.j.monthName,
      at: cur.t.y + '-' + pad2(cur.t.m) + '-' + pad2(cur.t.d) + ' ' + pad2(cur.t.h) + ':' + pad2(cur.t.mi),
      prevName: prev ? prev.j.ko : null,
      prevAt: prev ? (prev.t.y + '-' + pad2(prev.t.m) + '-' + pad2(prev.t.d) + ' ' + pad2(prev.t.h) + ':' + pad2(prev.t.mi)) : null
    };

    var hash = 0;
    var seedStr = sy + '-' + sm + '-' + sd + '-' + (timeKnown ? stdHour + ':' + minute : 'x');
    for (var s = 0; s < seedStr.length; s++) hash = (hash * 31 + seedStr.charCodeAt(s)) % 1000003;

    var lunarOut = isLunar
      ? { y: y, m: m, d: d, leap: !!opt.leap }
      : (function () {
        try {
          var c = new KoreanLunarCalendar();
          c.setSolarDate(sy, sm, sd);
          var l = c.getLunarCalendar();
          return { y: l.year, m: l.month, d: l.day, leap: !!l.intercalation };
        } catch (e) { return null; }
      })();

    return {
      solar: { y: sy, m: sm, d: sd },
      solarLabel: sy + '년 ' + sm + '월 ' + sd + '일',
      lunar: lunarOut,
      calendar: calendar,
      gender: gender,
      timeKnown: timeKnown,
      timeLabel: timeKnown ? (pad2(stdHour) + ':' + pad2(minute)) : '시간 모름',
      trueSolar: timeKnown ? {
        offset: offsetMin,
        hour: trueHour, minute: trueMinute,
        label: pad2(trueHour) + ':' + pad2(trueMinute),
        dayShift: dayShift
      } : null,
      pillars: { gan: [yGan, mGan, dGan, timeKnown ? tGan : null], zhi: [yZhi, mZhi, dZhi, timeKnown ? tZhi : null] },
      pillarText: {
        year: GAN_KR[yGan] + ZHI_KR[yZhi],
        month: GAN_KR[mGan] + ZHI_KR[mZhi],
        day: GAN_KR[dGan] + ZHI_KR[dZhi],
        time: timeKnown ? GAN_KR[tGan] + ZHI_KR[tZhi] : null
      },
      pillarHanja: {
        year: GAN_CN[yGan] + ZHI_CN[yZhi],
        month: GAN_CN[mGan] + ZHI_CN[mZhi],
        day: GAN_CN[dGan] + ZHI_CN[dZhi],
        time: timeKnown ? GAN_CN[tGan] + ZHI_CN[tZhi] : null
      },
      dayMaster: {
        idx: dGan, kr: GAN_KR[dGan], cn: GAN_CN[dGan], el: ELES[myEl],
        yinYang: (dGan % 2 === 0) ? '양(陽)' : '음(陰)',
        label: GAN_KR[dGan] + ELES[myEl]
      },
      counts: counts, pct: pct, total: total, tenGods: tenGods,
      supportRatio: supportRatio, strength: strength,
      lacking: lacking, strongest: sorted.slice().reverse().slice(0, 2),
      jie: monthJie, zodiac: ZHI_ANIMAL[yZhi], chars: chars, hash: hash,
      sajuYear: sajuYear, daewoon: daewoon
    };
  }

  /* ---------- 5. 오행 관계 ---------- */
  var EL_IDX = { 목: 0, 화: 1, 토: 2, 금: 3, 수: 4 };
  function relation(myEl, otherEl) {
    var a = EL_IDX[myEl], b = EL_IDX[otherEl];
    if (a === b) return { key: 'same', label: '같은 기운', tone: '같은 오행이라 설명 없이도 통하는' };
    if ((a + 1) % 5 === b) return { key: 'saeng', label: '내가 생하는 기운', tone: '내 에너지를 써서 키워주는' };
    if ((b + 1) % 5 === a) return { key: 'in', label: '나를 생하는 기운', tone: '지치면 나를 채워주는' };
    if ((a + 2) % 5 === b) return { key: 'geuk', label: '내가 극하는 기운', tone: '내가 다스리고 통제하는' };
    return { key: 'gwan', label: '나를 극하는 기운', tone: '나를 조이고 긴장시키는' };
  }

  return {
    analyze: analyze, lunarToSolar: lunarToSolar, lunarMonthDays: lunarMonthDays,
    leapMonthOf: leapMonthOf, relation: relation, jieQiTime: jieQiTime,
    GAN_KR: GAN_KR, GAN_CN: GAN_CN, ZHI_KR: ZHI_KR, ZHI_CN: ZHI_CN,
    ELES: ELES, GAN_EL: GAN_EL, ZHI_EL: ZHI_EL, ZHI_HIDDEN: ZHI_HIDDEN,
    ZHI_ANIMAL: ZHI_ANIMAL, EL_IDX: EL_IDX, pad2: pad2
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = SajuEngine; }
