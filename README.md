# 🔮 사주 메디컬 랩 — 사주로 보는 병원·진료과 테스트

> 내 사주에 찰떡인 병원 부서·진료과는 어디일까?
> 만세력으로 사주 네 기둥을 실제로 계산해서, 33개 병원 부서와 매칭해 주는 무료 웹앱입니다.

**배포 주소** · https://dg050106yuri.github.io/saju-med-fit/

---

## 무엇인가요

| 항목 | 내용 |
| --- | --- |
| 입력 | 모드(간호사·보건계열 / 일반인), 성별, 양력·음력(평달·윤달), 생년월일, 태어난 시간(시·분 또는 12시진, 모름 가능), 출생 지역(진태양시 경도 보정) |
| 계산 | 년주·월주(입춘·12절 기준) · 일주(율리우스적일 60갑자) · 시주(진태양시) · 오행 비율 · 십성 · 신강·신약 · 대운 |
| 결과 | 찰떡 부서 Top 3, 워스트 케미 부서, 33개 전체 랭킹, 프리셉터·동료 오행 궁합, 3교대 vs 데이 적성(간호사 모드) / 건강 관리·힐링 루틴(일반인 모드) |
| 공유 | 결과 카드 PNG 저장(Canvas 직접 렌더), 링크 복사(결과 재현), 공유 문구 복사, Web Share API |
| 콘텐츠 | 진료과 도감 33편 + 10천간 칼럼 10편 + 특집 가이드 12편 = **55편** (아카이브에서 카테고리·검색·아코디언 탐색) |
| 개인정보 | 모든 계산은 브라우저에서만 수행. 생년월일은 서버로 전송·저장되지 않음 |

## 파일 구성

```
index.html                     # 생성 결과물 (직접 수정 금지, build.py로 생성)
template.html                  # HTML 템플릿 (수정은 여기서)
build.py                       # 데이터 → 정적 아카이브 HTML 주입 빌드
assets/
  style.css                    # 디자인
  saju.js                      # 사주 계산 엔진
  app.js                       # 화면 로직 (입력·매칭·렌더·공유)
  card.js                      # 결과 카드 Canvas 렌더러
  data/depts.js                # 부서 33곳 데이터(오행 가중치·강도·본문)
  data/articles-gan.js         # 10천간 칼럼
  data/articles-special.js     # 특집 12편
vendor/
  lunar.js                     # lunar-javascript (절기 시각 계산, MIT)
  korean-lunar-calendar.js     # 한국 음양력 변환 (MIT)
robots.txt · sitemap.xml · ads.txt · .nojekyll
```

### 빌드

```bash
python3 build.py     # index.html 재생성 (quickjs 필요: pip install quickjs)
```

데이터(`assets/data/*.js`)를 수정한 뒤 `build.py`를 돌리면 아카이브 정적 HTML이 갱신됩니다.

## 광고 코드 넣는 방법

### 1) Google AdSense

사이트 심사 승인 후:

1. `index.html`에서 `id="ad-top"`, `id="ad-mid"` 두 곳을 찾습니다.
2. 각 영역 안의 주석을 풀고 `data-ad-client`, `data-ad-slot` 값만 채웁니다.

```html
<ins class="adsbygoogle" style="display:block"
     data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
     data-ad-slot="1234567890"
     data-ad-format="auto" data-full-width-responsive="true"></ins>
<script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
```

3. `</head>` 안에 로더 스크립트를 추가합니다.

```html
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossorigin="anonymous"></script>
```

4. `ads.txt`의 주석을 지우고 실제 게시자 ID로 바꿉니다.

```
google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
```

### 2) 카카오 애드핏

```html
<ins class="kakao_ad_area" style="display:none"
     data-ad-unit="DAN-XXXXXXXX" data-ad-width="320" data-ad-height="100"></ins>
<script src="//t1.daumcdn.net/kas/static/ba.min.js" async></script>
```

`ad-top`(상단)은 320×100, `ad-mid`(본문 중간)는 320×250 또는 반응형을 권장합니다.

## 계산 기준 (검증 메모)

- **음양력**: 한국천문연구원 음양력 데이터(korean-lunar-calendar). 중국 음력과 하루 차이가 나는 해(1995·1997 등)도 한국 기준으로 변환.
- **절기**: lunar-javascript 계산값(북경시 UTC+8) + 1시간 = 한국표준시. 2024년 입춘 17:27, 2025년 입춘 23:10 등 공표값과 일치 확인.
- **일주**: `(JDN + 49) mod 60`. 1990~2005년 표본 576건을 한국 음양력 라이브러리의 일진과 대조해 전량 일치.
- **시주**: 표준자오선 135°E 기준 경도 1°당 4분 보정(진태양시). 균시차는 미반영.
- **대운**: 년간 음양 + 성별로 순행/역행, 절입까지 일수 ÷ 3 = 대운수.

## 라이선스

- 코드: 자유롭게 사용 (개인 프로젝트)
- 사주 콘텐츠(부서 도감·칼럼): © 사주 메디컬 랩
- vendor 라이브러리: MIT (lunar-javascript, korean-lunar-calendar)
