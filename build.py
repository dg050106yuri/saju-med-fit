#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build.py — 데이터(assets/data/*.js)에서 정적 아카이브 HTML을 만들어 index.html을 생성합니다.
데이터는 quickjs로 JS를 실제 평가해 JSON으로 뽑아 씁니다(수작업 파싱 없음).
"""
import json, pathlib, datetime, html
import quickjs

ROOT = pathlib.Path(__file__).parent
CANONICAL = "https://dg050106yuri.github.io/saju-med-fit/"
SITE = "사주 메디컬 랩"

ctx = quickjs.Context()
ctx.eval("var window = this; var globalThis = this; var console = {log:function(){}};")
for f in ["assets/data/depts.js", "assets/data/articles-gan.js", "assets/data/articles-special.js"]:
    ctx.eval(ROOT.joinpath(f).read_text(encoding="utf-8"))
ctx.eval("var OUT = {depts: window.DEPTS, gan: window.GAN_ARTICLES, special: window.SPECIAL_ARTICLES};")
data = json.loads(ctx.eval("JSON.stringify(OUT)"))
depts, gans, specials = data["depts"], data["gan"], data["special"]

def e(s):
    return html.escape(str(s), quote=True)

STAR = "★"

def dept_article(d):
    els = sorted(d["el"].items(), key=lambda kv: -kv[1])
    el_tags = "".join('<span class="a-tag">%s %d%%</span>' % (k, round(v * 100)) for k, v in els)
    night = STAR * int(d["night"]) + "☆" * (5 - int(d["night"]))
    body = "".join("<p>%s</p>" % e(p) for p in d["article"])
    return f'''
      <details class="art" data-cat="dept" id="dept-{d["id"]}">
        <summary><span class="a-emoji">{d["emoji"]}</span><span class="a-txt">
          <span class="a-title">{e(d["name"])} <span style="font-weight:500;font-size:12px;color:var(--ink-3)">{e(d["short"])}</span></span>
          <span class="a-sum">{e(d["keyTag"])} · 업무 강도 {d["intensity"]} · 3교대 {night}</span></span>
          <span class="a-plus">＋</span></summary>
        <div class="a-body">
          {body}
          <p style="margin-top:6px"><b style="font-size:13px">간호사라면</b> — {e(d["nurse"])}</p>
          <p><b style="font-size:13px">일반인이라면</b> — {e(d["general"])}</p>
          <div class="a-tags">{el_tags}<span class="a-tag">업무 강도 {d["intensity"]}</span><span class="a-tag">사람 상대 {d["people"]}/5</span></div>
        </div>
      </details>'''

def card(art, cat):
    body = "".join("<p>%s</p>" % e(p) for p in art["body"])
    tags = ""
    if art.get("good"):
        tags = "".join('<span class="a-tag">%s</span>' % e(g) for g in art["good"])
    return f'''
      <details class="art" data-cat="{cat}" id="{art["id"]}">
        <summary><span class="a-emoji">{art["emoji"]}</span><span class="a-txt">
          <span class="a-title">{e(art["title"])}</span>
          <span class="a-sum">{e(art["summary"])}</span></span>
          <span class="a-plus">＋</span></summary>
        <div class="a-body">
          {body}
          {('<div class="a-tags">' + tags + '</div>') if tags else ''}
        </div>
      </details>'''

blocks = []
blocks.append('      <h3 class="art-group" id="group-dept">🏥 진료과·부서 도감 33</h3>')
for d in depts:
    blocks.append(dept_article(d))
blocks.append('      <h3 class="art-group" id="group-gan">🌓 10천간별 병원 적성 칼럼</h3>')
for a in gans:
    blocks.append(card(a, "gan"))
blocks.append('      <h3 class="art-group" id="group-special">📚 특집 · 병원 생활 가이드</h3>')
for a in specials:
    blocks.append(card(a, "special"))

articles_html = "\n".join(blocks)
total = len(depts) + len(gans) + len(specials)

faq = [
    ("사주는 어떻게 계산하나요?",
     "생년월일시를 음력·양력 변환 후 절기(입춘·12절) 시각을 기준으로 년주·월주를, 율리우스적일 공식으로 일주를, 출생지 경도를 보정한 진태양시로 시주를 계산합니다. 여덟 글자의 오행 비율과 일간을 바탕으로 33개 부서를 매칭합니다."),
    ("태어난 시간을 모르면 어떻게 되나요?",
     "시주 두 글자를 제외한 여섯 글자로 계산합니다. 결과는 조금 달라질 수 있지만 일간과 오행의 큰 흐름은 유지됩니다."),
    ("음력·윤달도 지원하나요?",
     "네. 한국천문연구원 음양력 데이터를 사용해 음력 평달과 윤달을 양력으로 변환합니다. 입력한 음력 생일과 변환된 양력 날짜를 함께 보여 줍니다."),
    ("출생 지역 보정은 왜 필요한가요?",
     "시주(時柱)는 해의 위치, 즉 진태양시를 기준으로 정하는 것이 원칙입니다. 우리나라는 동경 135°를 표준으로 쓰지만 대구는 약 128.6°라 실제 태양시는 표준시보다 26분가량 느립니다. 이 차이를 보정해야 시지가 정확해집니다."),
    ("개인정보가 저장되나요?",
     "아니요. 모든 계산은 브라우저 안에서만 이루어지며 생년월일은 서버로 전송되지 않습니다. 결과 공유 링크에만 생년월일이 포함되며, 이는 이용자가 직접 공유할 때만 전달됩니다."),
    ("간호사가 아니어도 쓸 수 있나요?",
     "네. 일반인 모드를 선택하면 ‘내가 의료인이었다면 어울릴 진료과’, 건강 관리 스타일, 힐링 루틴을 보여 줍니다."),
]
faq_json = {
    "@type": "FAQPage",
    "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]
}
ld = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebApplication",
            "name": "사주로 보는 병원·진료과 테스트",
            "url": CANONICAL,
            "applicationCategory": "LifestyleApplication",
            "operatingSystem": "Web",
            "inLanguage": "ko-KR",
            "description": "만세력으로 사주 네 기둥과 오행 비율을 계산해 33개 병원 부서·진료과 중 찰떡인 자리를 찾아 주는 무료 테스트.",
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"},
            "publisher": {"@type": "Organization", "name": SITE}
        },
        faq_json,
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "홈", "item": CANONICAL},
                {"@type": "ListItem", "position": 2, "name": "사주 병원·진료과 테스트", "item": CANONICAL + "#test"},
                {"@type": "ListItem", "position": 3, "name": "아카이브", "item": CANONICAL + "#archive"}
            ]
        }
    ]
}

today = datetime.date.today()
tpl = ROOT.joinpath("template.html").read_text(encoding="utf-8")
out = (tpl
       .replace("{{ARTICLES}}", articles_html)
       .replace("{{ART_COUNT}}", str(total))
       .replace("{{JSONLD}}", json.dumps(ld, ensure_ascii=False, separators=(",", ":")))
       .replace("{{CANONICAL}}", CANONICAL)
       .replace("{{YEAR}}", str(today.year))
       .replace("{{TODAY}}", today.strftime("%Y년 %m월 %d일"))
       .replace("{{VER}}", datetime.datetime.now().strftime("%Y%m%d%H%M")))
ROOT.joinpath("index.html").write_text(out, encoding="utf-8")

# sitemap / robots / ads.txt / .nojekyll
ROOT.joinpath("sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    f'  <url><loc>{CANONICAL}</loc><lastmod>{today.isoformat()}</lastmod>'
    '<changefreq>weekly</changefreq><priority>1.0</priority></url>\n'
    f'  <url><loc>{CANONICAL}#archive</loc><lastmod>{today.isoformat()}</lastmod>'
    '<changefreq>weekly</changefreq><priority>0.8</priority></url>\n'
    '</urlset>\n', encoding="utf-8")
ROOT.joinpath("robots.txt").write_text(
    "User-agent: *\nAllow: /\n\nSitemap: %ssitemap.xml\n" % CANONICAL, encoding="utf-8")
ROOT.joinpath("ads.txt").write_text(
    "# Google AdSense 승인 후 아래 형식으로 실제 게시자 ID를 적어 주세요.\n"
    "# google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n", encoding="utf-8")
ROOT.joinpath(".nojekyll").write_text("", encoding="utf-8")

print("index.html built:", len(out), "bytes ·", total, "articles")
