/* =========================================================================
 * card.js — 결과 카드 이미지 생성 (html2canvas 없이 Canvas 2D로 직접 렌더)
 * 알록달록 파스텔톤: 라벤더 · 민트 · 피치 · 스카이블루 · 버터옐로우
 * ========================================================================= */
window.SajuCard = (function () {
  'use strict';

  // 오행 파스텔 (막대 그라데이션 + 라벨 진한 색)
  var EL_GRAD = {
    목: ['#C6F2DF', '#6FD3AD'],
    화: ['#FFD9CF', '#FF9C85'],
    토: ['#FFF0C2', '#FFD166'],
    금: ['#E6E1F1', '#B6AECC'],
    수: ['#D3EBFA', '#7FC4EC']
  };
  var EL_TEXT = { 목: '#23997A', 화: '#E4785E', 토: '#BE8A22', 금: '#7E7697', 수: '#3787C2' };
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };

  var INK = '#3A3153', INK2 = '#59516F', INK3 = '#8C85A4';
  var LAV = '#7B5CE6', PEACH = '#E4785E', MINT = '#23997A', SKY = '#3787C2';
  var CARD_CREAM = '#FFFCF8';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function blob(ctx, x, y, r, color, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  function hgrad(ctx, x0, x1, stops) {
    var g = ctx.createLinearGradient(x0, 0, x1, 0);
    stops.forEach(function (s, i) { g.addColorStop(i / (stops.length - 1), s); });
    return g;
  }

  function render(saju, mode, name, top) {
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    var serif = '"Gowun Batang", "Nanum Myeongjo", serif';
    var sans = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", sans-serif';

    /* ---------- 배경: 크림 + 파스텔 블롭 ---------- */
    ctx.fillStyle = CARD_CREAM;
    ctx.fillRect(0, 0, W, H);
    blob(ctx, 60, 40, 560, '#C7B6FA', .62);
    blob(ctx, W - 40, 90, 520, '#AAD9F7', .58);
    blob(ctx, W + 30, 620, 460, '#A9E7CB', .46);
    blob(ctx, 20, 760, 430, '#FFE08C', .40);
    blob(ctx, 240, H - 20, 520, '#FFC1D9', .40);
    blob(ctx, W - 60, H - 40, 480, '#FFC0AE', .48);

    /* ---------- 카드 패널 ---------- */
    ctx.save();
    ctx.shadowColor = 'rgba(122, 96, 190, 0.20)';
    ctx.shadowBlur = 54;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    roundRect(ctx, 26, 26, W - 52, H - 52, 42); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'; ctx.lineWidth = 3;
    roundRect(ctx, 26, 26, W - 52, H - 52, 42); ctx.stroke();

    /* ---------- 헤더 ---------- */
    ctx.textAlign = 'center';

    // 파스텔 레인보우 미니 바
    var barW = 116, barX = (W - barW) / 2;
    ctx.fillStyle = hgrad(ctx, barX, barX + barW, ['#C7B6FA', '#AAD9F7', '#A9E7CB', '#FFE08C', '#FFC0AE']);
    roundRect(ctx, barX, 88, barW, 8, 4); ctx.fill();

    ctx.fillStyle = LAV;
    ctx.font = '700 23px ' + sans;
    ctx.fillText('사 주 · 메 디 컬 · 랩', W / 2, 146);

    ctx.fillStyle = hgrad(ctx, 200, 880, ['#8B62E8', '#D9628C', '#E4785E']);
    ctx.font = '700 66px ' + serif;
    ctx.fillText(mode === 'nurse' ? '찰떡인 근무 부서' : '찰떡인 진료과', W / 2, 226);

    ctx.fillStyle = INK3;
    ctx.font = '400 26px ' + sans;
    ctx.fillText(saju.solarLabel + ' ' + (saju.timeKnown ? saju.trueSolar.label + ' (진태양시)' : '시간 모름')
      + ' · ' + (saju.gender === 'female' ? '여' : '남') + ' · ' + saju.zodiac + '띠', W / 2, 272);
    if (saju.regionLabel) {
      ctx.fillStyle = '#A79EBE';
      ctx.font = '400 20px ' + sans;
      ctx.fillText('📍 ' + saju.regionLabel + ' 출생 · 경도 ' + (saju.trueSolar ? saju.trueSolar.offset : 0) + '분 보정', W / 2, 304);
    }

    /* ---------- 사주 원국 4칸 ---------- */
    var boxY = 328, boxH = 190, gap = 18;
    var boxW = (W - 144 - gap * 3) / 4;
    var positions = ['년', '월', '일', '시'];
    var tints = [
      ['#FFFFFF', '#F4EEFF', '#E4D9FB'],
      ['#FFFFFF', '#EBFAF3', '#CDEFE0'],
      ['#FFFFFF', '#FFF1EC', '#FFC9B7'],
      ['#FFFFFF', '#EDF6FE', '#D2E9FA']
    ];
    for (var i = 0; i < 4; i++) {
      var x = 72 + i * (boxW + gap);
      var grad = ctx.createLinearGradient(0, boxY, 0, boxY + boxH);
      grad.addColorStop(0, tints[i][0]);
      grad.addColorStop(1, tints[i][1]);
      ctx.fillStyle = grad;
      roundRect(ctx, x, boxY, boxW, boxH, 22); ctx.fill();
      ctx.strokeStyle = tints[i][2];
      ctx.lineWidth = i === 2 ? 3 : 2; ctx.stroke();

      ctx.fillStyle = i === 2 ? PEACH : '#A79EBE';
      ctx.font = '700 20px ' + sans;
      ctx.fillText(positions[i] + '주', x + boxW / 2, boxY + 34);

      var gan = saju.pillars.gan[i], zhi = saju.pillars.zhi[i];
      if (gan === null || gan === undefined) {
        ctx.fillStyle = '#DCD3EC';
        ctx.font = '700 52px ' + serif;
        ctx.fillText('··', x + boxW / 2, boxY + 104);
        ctx.font = '400 21px ' + sans;
        ctx.fillStyle = '#A79EBE';
        ctx.fillText('시간 모름', x + boxW / 2, boxY + 144);
      } else {
        ctx.fillStyle = INK;
        ctx.font = '700 60px ' + serif;
        ctx.fillText(SajuEngine.GAN_CN[gan] + SajuEngine.ZHI_CN[zhi], x + boxW / 2, boxY + 104);
        ctx.font = '700 23px ' + sans;
        ctx.fillStyle = INK2;
        ctx.fillText(SajuEngine.GAN_KR[gan] + SajuEngine.ZHI_KR[zhi], x + boxW / 2, boxY + 142);
      }
    }

    /* ---------- 일간 ---------- */
    ctx.fillStyle = LAV;
    ctx.font = '700 34px ' + serif;
    ctx.fillText('일간 ' + saju.dayMaster.kr + saju.dayMaster.el + ' (' + saju.dayMaster.cn + ') · '
      + saju.strength.replace(/\(.*\)/, ''), W / 2, boxY + boxH + 58);

    /* ---------- 오행 바 ---------- */
    var ely = boxY + boxH + 100;
    var els = ['목', '화', '토', '금', '수'];
    var barW2 = 680, barStart = (W - barW2) / 2;
    els.forEach(function (e, idx) {
      var yy = ely + idx * 44;
      ctx.textAlign = 'left';
      ctx.fillStyle = EL_TEXT[e];
      ctx.font = '700 22px ' + sans;
      ctx.fillText(e, barStart - 52, yy + 18);

      ctx.fillStyle = '#F5F0FB';
      roundRect(ctx, barStart, yy + 2, barW2, 18, 9); ctx.fill();

      var w = Math.max(10, barW2 * (saju.pct[e] / 100));
      ctx.fillStyle = hgrad(ctx, barStart, barStart + barW2, EL_GRAD[e]);
      roundRect(ctx, barStart, yy + 2, w, 18, 9); ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = INK3;
      ctx.font = '500 20px ' + sans;
      ctx.fillText(saju.pct[e].toFixed(0) + '%', W - 78, yy + 18);
      ctx.textAlign = 'center';
    });

    /* ---------- Top 3 ---------- */
    var ty = ely + 5 * 44 + 34;
    ctx.textAlign = 'left';
    ctx.fillStyle = PEACH;
    ctx.font = '700 26px ' + sans;
    ctx.fillText('찰떡 자리 TOP 3', 78, ty);
    ctx.fillStyle = hgrad(ctx, 78, 78 + 210, ['#C7B6FA', '#FFC1D9', '#FFD9A8']);
    roundRect(ctx, 78, ty + 12, 210, 5, 3); ctx.fill();

    var rowTints = [
      { bg: ['#FFF6F1', '#FFEFF6'], line: '#FFC9B7', badge: ['#FFAE8F', '#FF8FAE'], score: PEACH },
      { bg: ['#F9F5FF', '#F1F7FF'], line: '#D9CBF8', badge: ['#B9A6FF', '#8FB8F2'], score: LAV },
      { bg: ['#F3FCF8', '#EFF8FF'], line: '#C6EEDD', badge: ['#8FE0BF', '#7FC9E8'], score: MINT }
    ];
    (top || []).slice(0, 3).forEach(function (x, i) {
      var yy = ty + 44 + i * 92;
      var t = rowTints[i] || rowTints[2];
      var rg = ctx.createLinearGradient(72, yy, W - 72, yy + 78);
      rg.addColorStop(0, t.bg[0]); rg.addColorStop(1, t.bg[1]);
      ctx.fillStyle = rg;
      roundRect(ctx, 72, yy, W - 144, 78, 20); ctx.fill();
      ctx.strokeStyle = i === 0 ? '#FFB49B' : t.line;
      ctx.lineWidth = i === 0 ? 3 : 2; ctx.stroke();

      var bg = ctx.createLinearGradient(92, yy + 18, 132, yy + 58);
      bg.addColorStop(0, t.badge[0]); bg.addColorStop(1, t.badge[1]);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(112, yy + 39, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 22px ' + sans;
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), 112, yy + 47);

      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      ctx.font = '700 32px ' + sans;
      ctx.fillText(x.dept.emoji + '  ' + x.dept.name, 150, yy + 36);
      ctx.fillStyle = INK3;
      ctx.font = '400 21px ' + sans;
      ctx.fillText(x.dept.keyTag, 150, yy + 64);

      ctx.textAlign = 'right';
      ctx.fillStyle = t.score;
      ctx.font = '700 36px ' + serif;
      ctx.fillText(x.score + '%', W - 96, yy + 50);
      ctx.textAlign = 'left';
    });

    /* ---------- 하단 ---------- */
    ctx.fillStyle = hgrad(ctx, 72, W - 72, ['rgba(199,182,250,0)', '#C7B6FA', '#A9E7CB', 'rgba(255,192,174,0)']);
    roundRect(ctx, 72, H - 152, W - 144, 3, 2); ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = INK2;
    ctx.font = '700 24px ' + sans;
    ctx.fillText('내 사주에 맞는 병원·진료과 테스트', W / 2, H - 110);
    ctx.fillStyle = LAV;
    ctx.font = '600 21px ' + sans;
    ctx.fillText('dg050106yuri.github.io/saju-med-fit', W / 2, H - 76);
    ctx.fillStyle = '#A79EBE';
    ctx.font = '400 17px ' + sans;
    ctx.fillText('재미로 보는 사주 콘텐츠 · 의학적 진단이 아닙니다', W / 2, H - 48);

    return cv.toDataURL('image/png');
  }

  return { render: render };
})();
