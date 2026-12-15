/* =========================================================================
 * card.js — 결과 카드 이미지 생성 (html2canvas 없이 Canvas 2D로 직접 렌더)
 * ========================================================================= */
window.SajuCard = (function () {
  'use strict';

  var EL_COLOR = { 목: '#3E7D4F', 화: '#C4553A', 토: '#A9803F', 금: '#8A8377', 수: '#37617F' };
  var EL_HANJA = { 목: '木', 화: '火', 토: '土', 금: '金', 수: '水' };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function render(saju, mode, name, top) {
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    // 배경
    ctx.fillStyle = '#FBF7EF';
    ctx.fillRect(0, 0, W, H);
    var g = ctx.createRadialGradient(120, 60, 30, 120, 60, 900);
    g.addColorStop(0, 'rgba(192,90,59,0.09)');
    g.addColorStop(1, 'rgba(192,90,59,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(W - 80, 220, 20, W - 80, 220, 700);
    g2.addColorStop(0, 'rgba(30,75,60,0.10)');
    g2.addColorStop(1, 'rgba(30,75,60,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

    // 테두리
    ctx.strokeStyle = '#E7DDC9'; ctx.lineWidth = 2;
    roundRect(ctx, 36, 36, W - 72, H - 72, 34); ctx.stroke();

    var serif = '"Gowun Batang", "Nanum Myeongjo", serif';
    var sans = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", sans-serif';

    ctx.textAlign = 'center';
    ctx.fillStyle = '#B08927';
    ctx.font = '600 24px ' + sans;
    ctx.fillText('사 주 · 메 디 컬 · 랩', W / 2, 128);

    ctx.fillStyle = '#241F1A';
    ctx.font = '700 66px ' + serif;
    ctx.fillText(mode === 'nurse' ? '찰떡인 근무 부서' : '찰떡인 진료과', W / 2, 214);

    ctx.fillStyle = '#7A6F63';
    ctx.font = '400 27px ' + sans;
    ctx.fillText(saju.solarLabel + ' ' + (saju.timeKnown ? saju.trueSolar.label + ' (진태양시)' : '시간 모름')
      + ' · ' + (saju.gender === 'female' ? '여' : '남') + ' · ' + saju.zodiac + '띠', W / 2, 262);
    if (saju.regionLabel) {
      ctx.fillStyle = '#A79C8B';
      ctx.font = '400 20px ' + sans;
      ctx.fillText('📍 ' + saju.regionLabel + ' 출생 · 경도 ' + (saju.trueSolar ? saju.trueSolar.offset : 0) + '분 보정', W / 2, 296);
    }

    // 사주 원국 4칸
    var boxY = 312, boxH = 190, gap = 18;
    var boxW = (W - 144 - gap * 3) / 4;
    var positions = ['년', '월', '일', '시'];
    for (var i = 0; i < 4; i++) {
      var x = 72 + i * (boxW + gap);
      ctx.fillStyle = i === 2 ? '#F3F8F5' : '#FFFDF9';
      roundRect(ctx, x, boxY, boxW, boxH, 20); ctx.fill();
      ctx.strokeStyle = i === 2 ? 'rgba(30,75,60,0.45)' : '#E7DDC9';
      ctx.lineWidth = 2; ctx.stroke();

      ctx.fillStyle = i === 2 ? '#1E4B3C' : '#A79C8B';
      ctx.font = '600 20px ' + sans;
      ctx.fillText(positions[i] + '주', x + boxW / 2, boxY + 34);

      var gan = saju.pillars.gan[i], zhi = saju.pillars.zhi[i];
      if (gan === null || gan === undefined) {
        ctx.fillStyle = '#CFC5B4';
        ctx.font = '700 56px ' + serif;
        ctx.fillText('··', x + boxW / 2, boxY + 106);
        ctx.font = '400 21px ' + sans;
        ctx.fillStyle = '#A79C8B';
        ctx.fillText('시간 모름', x + boxW / 2, boxY + 146);
      } else {
        ctx.fillStyle = '#241F1A';
        ctx.font = '700 60px ' + serif;
        ctx.fillText(SajuEngine.GAN_CN[gan] + SajuEngine.ZHI_CN[zhi], x + boxW / 2, boxY + 104);
        ctx.font = '600 23px ' + sans;
        ctx.fillStyle = '#4A423A';
        ctx.fillText(SajuEngine.GAN_KR[gan] + SajuEngine.ZHI_KR[zhi], x + boxW / 2, boxY + 142);
      }
    }

    // 일간
    ctx.fillStyle = '#1E4B3C';
    ctx.font = '700 34px ' + serif;
    ctx.fillText('일간 ' + saju.dayMaster.kr + saju.dayMaster.el + ' (' + saju.dayMaster.cn + ') · '
      + saju.strength.replace(/\(.*\)/, ''), W / 2, boxY + boxH + 56);

    // 오행 바
    var ely = boxY + boxH + 96;
    var els = ['목', '화', '토', '금', '수'];
    var barW = 700, barStart = (W - barW) / 2;
    els.forEach(function (e, idx) {
      var yy = ely + idx * 42;
      ctx.fillStyle = '#4A423A';
      ctx.font = '600 22px ' + sans;
      ctx.textAlign = 'left';
      ctx.fillText(e, barStart - 46, yy + 17);
      ctx.fillStyle = '#F0E8D9';
      roundRect(ctx, barStart, yy + 2, barW, 16, 8); ctx.fill();
      var w = Math.max(8, barW * (saju.pct[e] / 100));
      ctx.fillStyle = EL_COLOR[e];
      roundRect(ctx, barStart, yy + 2, w, 16, 8); ctx.fill();
      ctx.fillStyle = '#7A6F63';
      ctx.textAlign = 'right';
      ctx.font = '500 20px ' + sans;
      ctx.fillText(saju.pct[e].toFixed(0) + '%', W - 78, yy + 17);
      ctx.textAlign = 'center';
    });

    // Top 3
    var ty = ely + 5 * 42 + 40;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#C05A3B';
    ctx.font = '700 26px ' + sans;
    ctx.fillText('찰떡 자리 TOP 3', 78, ty);

    (top || []).slice(0, 3).forEach(function (x, i) {
      var yy = ty + 34 + i * 92;
      ctx.fillStyle = i === 0 ? '#FFF9F2' : '#FFFDF9';
      roundRect(ctx, 72, yy, W - 144, 78, 18); ctx.fill();
      ctx.strokeStyle = i === 0 ? 'rgba(192,90,59,0.35)' : '#E7DDC9';
      ctx.lineWidth = 1.6; ctx.stroke();

      ctx.fillStyle = '#C05A3B';
      ctx.beginPath(); ctx.arc(112, yy + 39, 21, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 22px ' + sans;
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), 112, yy + 47);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#241F1A';
      ctx.font = '700 32px ' + sans;
      ctx.fillText(x.dept.emoji + '  ' + x.dept.name, 148, yy + 36);
      ctx.fillStyle = '#7A6F63';
      ctx.font = '400 21px ' + sans;
      ctx.fillText(x.dept.keyTag, 148, yy + 63);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1E4B3C';
      ctx.font = '700 36px ' + serif;
      ctx.fillText(x.score + '%', W - 96, yy + 50);
      ctx.textAlign = 'left';
    });

    // 하단
    ctx.strokeStyle = '#E7DDC9'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(72, H - 150); ctx.lineTo(W - 72, H - 150); ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#4A423A';
    ctx.font = '600 24px ' + sans;
    ctx.fillText('내 사주에 맞는 병원·진료과 테스트', W / 2, H - 108);
    ctx.fillStyle = '#B08927';
    ctx.font = '500 21px ' + sans;
    ctx.fillText('dg050106yuri.github.io/saju-med-fit', W / 2, H - 74);
    ctx.fillStyle = '#A79C8B';
    ctx.font = '400 17px ' + sans;
    ctx.fillText('재미로 보는 사주 콘텐츠 · 의학적 진단이 아닙니다', W / 2, H - 46);

    return cv.toDataURL('image/png');
  }

  return { render: render };
})();
