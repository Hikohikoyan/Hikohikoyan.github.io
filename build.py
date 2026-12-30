"""Build the bilingual portfolio for any GitHub Pages base path."""

import argparse
import html
import json
import os
import posixpath
import re
import shutil
import tomllib
from collections import Counter, defaultdict
from html.parser import HTMLParser
from itertools import groupby
from pathlib import Path, PurePosixPath
from string import Template
from tempfile import TemporaryDirectory
from urllib.parse import quote, urlsplit
from xml.etree.ElementTree import Element, SubElement, tostring
from zipfile import ZIP_DEFLATED, ZipFile

from markdown_it import MarkdownIt
from article_figures import read_galleries
from thoughts_feed import build_feed, feed_json, feed_script


ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'src'
CONTENT = ROOT / 'content'
TECHNICAL_BLOG = ROOT / 'technical-blog' / 'notes'
OUTPUT = ROOT / 'site'
ARCHIVED_HOME_FILES = {
    'about.css', 'about.js', 'ambient.css', 'evidence.css', 'exhibition.css', 'exhibition.js',
    'home.js', 'scene.bundle.js', 'scene.css', 'thought-carousel.bundle.js', 'thoughts.css', 'thoughts.js',
}
MANIFEST = ROOT / '.build-files.json'
SAMPLE_SOURCES = {
    PurePosixPath('assets/samples/wave') / name: ROOT / 'scene' / name
    for name in ('wave-field.js', 'wave-viewer.js')
}
LANGS = {'en': 'en', 'zh': 'zh-CN'}
BLOG_TOPICS = {
    'unreal': ('Unreal Engine', 'Unreal Engine'),
    'houdini': ('Houdini', 'Houdini'),
    'shaders': ('Shaders', '着色器'),
    'rendering': ('Rendering', '实时渲染'),
    'geometry': ('Geometry', '几何处理'),
    'cad': ('CAD', 'CAD'),
    'webgl': ('WebGL', 'WebGL'),
    'computer-vision': ('Computer vision', '计算机视觉'),
    'hci': ('HCI', '人机交互'),
    'reproducibility': ('Reproducibility', '实验复现'),
    'tools': ('Pipeline tools', '管线工具'),
    'data': ('Data', '数据处理'),
    'procedural': ('Procedural workflows', '程序化流程'),
    'interfaces': ('Interfaces', '界面设计'),
    'open-source': ('GitHub', 'GitHub 开源'),
    'python': ('Python', 'Python'),
    'cpp': ('C++', 'C++'),
    'simulation': ('Simulation', '仿真'),
    'materials': ('Materials', '材质'),
    'animation': ('Animation', '动画'),
}
MARKDOWN = MarkdownIt('commonmark', {'html': False}).enable('table')
TEMPLATE = Template((ROOT / 'templates' / 'page.html').read_text(encoding='utf-8'))
CAD_TEMPLATE = Template((ROOT / 'templates' / 'cad-demo.html').read_text(encoding='utf-8'))
WALL_TEMPLATE = Template((ROOT / 'templates' / 'wall.html').read_text(encoding='utf-8'))
AUTHOR = 'Hikoyan Huang'
GITHUB = 'https://github.com/Hikohikoyan'
LINKEDIN = 'https://www.linkedin.com/in/hikoyanhiko/'
ORCID = 'https://orcid.org/0009-0005-3616-6357'
HARD_CAD_DOI = 'https://doi.org/10.1016/j.cag.2026.104824'
HARD_CAD_TITLE = 'Hard-CAD: Contract-based diagnostics for generated CAD geometry'
SOCIAL_LOCALES = {'en': 'en_US', 'zh': 'zh_CN'}
LABELS = {
    'en': dict(skip='Skip to content', home='Home', work='Work', notes='Notes', contact='Contact',
               navigation='Main navigation', guestbook_nav='Guestbook',
               switch='简体中文', on_page='In this case', on_note='In this note', role='My role', result='Outcome', period='Period',
               next='Next project', related='Related project', selected='Selected work', email='Email',
               timeline='Notes timeline', next_note='Next note', undated='Undated', introduction='Introduction', overview='Case overview',
               slide_nav='Slide navigation', previous_slide='Previous screen', next_slide='Next screen',
               notes_description='Technical articles, devlogs and reflections, newest first.',
               play='Play the scene study'),
    'zh': dict(skip='跳到正文', home='首页', work='作品', notes='笔记', contact='联系',
               navigation='主导航', guestbook_nav='留言',
               switch='English', on_page='案例目录', on_note='笔记目录', role='我的工作', result='结果', period='时期',
               next='下一个项目', related='相关项目', selected='精选成果', email='邮件',
               timeline='笔记时间线', next_note='下一篇笔记', undated='日期未详', introduction='导读', overview='案例概览',
               slide_nav='分屏导航', previous_slide='上一屏', next_slide='下一屏',
               notes_description='技术博文、开发日志和个人回顾，近期条目排在前面。',
               play='播放场景短片'),
}
CAD_LABELS = {
    'en': dict(title='Check a clearance', action='Check a clearance',
               description='Slide toward the dashed target and compare the overlap and gap.',
               stage='Top view of the clearance sample',
               stage_description='A fixed stop at left and a moving part with a projecting tab at right. Hatching marks the required clear zone. A dashed outline marks the reference part.',
               keep_clear='Clear zone', target='Reference', candidate='Moving part',
               overlap='Overall overlap', clearance='Local clearance', rule='Minimum', offset='Shift toward target',
               before='Revision A', after='Revision B', passed='Pass', failed='Fails',
               caption='Published method · illustrative geometry.',
               sample='Download replay data',
               view_plan='Plan', view_three='3D view', view_iso='Angled', view_top='Above',
               view_unavailable='3D unavailable. The plan remains available.', view_group='Geometry views', view_camera='Camera angle'),
    'zh': dict(title='亲手检查间隙', action='亲手检查间隙',
               description='滑动零件向虚线目标靠拢，观察整体重合度提高时，局部间隙如何变化。',
               stage='间隙示意模型的俯视图',
               stage_description='左侧为固定挡块，右侧为带凸耳的移动件。斜线标出必须留空的区域，虚线标出参考件。',
               keep_clear='要求留空区域', target='参考件', candidate='移动件',
               overlap='整体重合度', clearance='局部间隙', rule='下限', offset='向目标移动',
               before='修订 A', after='修订 B', passed='通过', failed='未通过',
               caption='已发表方法的交互演示。数值由本页的示意几何计算得出。',
               sample='复算尺寸与判定条件',
               view_plan='俯视图', view_three='三维视图', view_iso='斜视', view_top='正上方',
               view_unavailable='三维视图不可用，仍可查看俯视图。', view_group='几何视图', view_camera='观察角度'),
}

CAD_SAMPLE = {
    'units': 'mm', 'nominal_height': 24, 'depth': 8, 'stop_start': 10, 'stop_end': 22,
    'part_width': 28, 'reference_start': 28, 'start_a': 36, 'start_b': 29,
    'tab_width': 4, 'tab_height': 8, 'tab_y': 8,
    'minimum_gap': 6, 'step': .5,
}
CAD_DRAWING_ORIGIN = 16
CAD_DRAWING_SCALE = 5.3


def escape(value):
    return html.escape(str(value), quote=True)


def route(lang, *segments):
    prefix = () if lang == 'en' else ('zh',)
    return PurePosixPath(*prefix, *segments, 'index.html')


def relative(page, target):
    return posixpath.relpath(str(target), str(page.parent))


def public_base():
    config = tomllib.loads((CONTENT / 'site-config.toml').read_text(encoding='utf-8'))
    base = (os.environ.get('HIKO_SITE_URL') or config['base_url']).rstrip('/')
    url = urlsplit(base)
    if (url.scheme != 'https' or not url.hostname or url.username is not None or url.password is not None
            or re.search(r'[\s?#]', base) or (url.path and not re.fullmatch(r'(?:/[A-Za-z0-9_.~-]+)+', url.path))
            or any(part in ('.', '..') for part in url.path.split('/')[1:])):
        raise ValueError('HIKO_SITE_URL must be a public HTTPS base URL, optionally with a site path')
    return base


def public_url(base, page):
    if page.name == 'index.html':
        return base + ('/' if not page.parent.parts else '/' + quote(page.parent.as_posix()) + '/')
    return base + '/' + quote(page.as_posix())


def legacy_profile_page(page, base):
    profile = route('en', 'profile')
    destination = escape(relative(page, profile))
    canonical = escape(public_url(base, profile))
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="0; url={destination}">
  <meta name="robots" content="noindex">
  <title>About Hiko</title>
  <link rel="canonical" href="{canonical}">
</head>
<body><p><a href="{destination}">Open Hiko’s profile</a></p></body>
</html>
'''.encode('utf-8')


def language_versions(page, pages):
    english = PurePosixPath(*page.parts[1:]) if page.parts[0] == 'zh' else page
    candidates = {'en': english, 'zh': PurePosixPath('zh') / english}
    return {lang: target for lang, target in candidates.items() if target in pages}


class PageSummary(HTMLParser):
    def __init__(self, markup):
        super().__init__()
        self.title = ''
        self.description = ''
        self.in_title = False
        self.feed(markup)

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == 'title':
            self.in_title = True
        if tag == 'meta' and attributes.get('name') == 'description':
            self.description = attributes.get('content', '')

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def structured_data(page, lang, base, canonical, image, description):
    person_id = base + '/#hiko'
    if page == route(lang):
        return {
            '@context': 'https://schema.org', '@type': 'Person', '@id': person_id,
            'name': AUTHOR, 'alternateName': 'Hiko', 'url': base + '/',
            'sameAs': [GITHUB, LINKEDIN, ORCID], 'description': description,
            'knowsAbout': ['CAD verification', 'Technical art', 'Procedural asset pipelines', 'Engine tooling'],
            'subjectOf': {'@id': HARD_CAD_DOI, '@type': 'ScholarlyArticle', 'name': HARD_CAD_TITLE},
        }
    if page == route(lang, 'work', 'breakwater'):
        return {
            '@context': 'https://schema.org', '@type': 'CreativeWork', 'name': 'Breakwater',
            'author': {'@id': person_id, '@type': 'Person', 'name': AUTHOR},
            'url': canonical, 'description': description, 'image': image, 'inLanguage': LANGS[lang],
            'isBasedOn': 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/MaterialsVariantsShoe',
        }
    if page == route(lang, 'work', 'hard-cad'):
        return {
            '@context': 'https://schema.org', '@type': 'ScholarlyArticle', '@id': HARD_CAD_DOI,
            'headline': HARD_CAD_TITLE, 'description': description,
            'author': [{'@type': 'Person', '@id': person_id, 'name': AUTHOR, 'sameAs': ORCID},
                       {'@type': 'Person', 'name': 'Jiayao Zhang'}],
            'identifier': {'@type': 'PropertyValue', 'propertyID': 'DOI', 'value': HARD_CAD_DOI.split('doi.org/', 1)[1]},
            'url': HARD_CAD_DOI, 'mainEntityOfPage': {'@type': 'WebPage', '@id': canonical},
            # The publisher and Crossref confirm the issue month, but omit the first-online day.
            'datePublished': '2026', 'inLanguage': 'en', 'pagination': '104824',
            'image': image, 'publisher': {'@type': 'Organization', 'name': 'Elsevier'},
            'isPartOf': {'@type': 'PublicationVolume', 'volumeNumber': '141', 'datePublished': '2026-12',
                         'isPartOf': {'@type': 'Periodical', 'name': 'Computers & Graphics', 'issn': '0097-8493'}},
        }
    return None


def add_public_metadata(markup, page, pages, outputs, base):
    summary = PageSummary(markup)
    if not summary.title.strip() or not summary.description.strip() or '</head>' not in markup:
        raise ValueError(f'Expected title and meta description in the HTML head of {page}')
    lang = 'zh' if page.parts[0] == 'zh' else 'en'
    canonical = public_url(base, page)
    versions = language_versions(page, pages)
    article = page == route(lang, 'work', 'hard-cad')
    localized_parts = page.parts[1:] if lang == 'zh' else page.parts
    note = len(localized_parts) == 3 and localized_parts[0] == 'notes'
    image_name = 'hard-cad.png' if article and PurePosixPath('assets/og/hard-cad.png') in outputs else 'portfolio.png'
    image_path = PurePosixPath('assets/og') / image_name
    if image_path not in outputs:
        image_path = PurePosixPath('assets/covers/hard-cad.webp')
    if page == route(lang, 'work', 'breakwater'):
        image_path = PurePosixPath('assets/og/breakwater.jpg')
    image = public_url(base, image_path)
    fields = {
        'og:title': summary.title.strip(), 'og:description': summary.description.strip(),
        'og:url': canonical, 'og:image': image, 'og:site_name': f'{AUTHOR} · Hiko',
        'og:type': 'article' if article or note else 'website', 'og:locale': SOCIAL_LOCALES[lang],
        'og:image:alt': ('Hard-CAD 研究案例分享图' if article else 'Hikoyan Huang 个人作品集分享图')
                        if lang == 'zh' else ('Hard-CAD research case social card' if article else 'Hikoyan Huang portfolio social card'),
    }
    if page == route(lang, 'work', 'breakwater'):
        fields['og:image:alt'] = '破浪 · 运动鞋材质精修' if lang == 'zh' else 'Breakwater · Footwear materials'
    if image_path.suffix in {'.png', '.jpg'}:
        fields.update({'og:image:width': '1200', 'og:image:height': '630'})
    fields.update({'og:locale:alternate': SOCIAL_LOCALES[other] for other in versions if other != lang})
    tags = [f'<link rel="canonical" href="{escape(canonical)}">']
    tags.extend(f'<link rel="alternate" hreflang="{LANGS[key]}" href="{escape(public_url(base, target))}">'
                for key, target in versions.items())
    if 'en' in versions:
        tags.append(f'<link rel="alternate" hreflang="x-default" href="{escape(public_url(base, versions["en"]))}">')
    tags.extend(f'<meta property="{key}" content="{escape(value)}">' for key, value in fields.items())
    tags.append('<meta name="twitter:card" content="summary_large_image">')
    data = structured_data(page, lang, base, canonical, image, summary.description)
    if data:
        encoded = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
        tags.append(f'<script type="application/ld+json">{encoded}</script>')
    # Source files keep relative language switching for direct file preview.
    markup = re.sub(r'(?im)^[ \t]*<link\b(?=[^>]*\bhreflang=)(?=[^>]*\brel=["\']alternate["\'])[^>]*>[ \t]*\r?\n?', '', markup)
    return markup.replace('</head>', '  ' + '\n  '.join(tags) + '\n</head>', 1).encode('utf-8')


def sitemap(base, pages):
    document = Element('urlset', {'xmlns': 'http://www.sitemaps.org/schemas/sitemap/0.9'})
    for page in pages:
        SubElement(SubElement(document, 'url'), 'loc').text = public_url(base, page)
    return tostring(document, encoding='utf-8', xml_declaration=True) + b'\n'


def asset(path, page):
    if not path.startswith('/assets/'):
        raise ValueError(f'Expected site asset path: {path}')
    target = PurePosixPath(path.lstrip('/'))
    file = SAMPLE_SOURCES.get(target, SOURCE / target)
    if '..' in target.parts or not file.is_file():
        raise ValueError(f'Unknown site asset: {path}')
    return relative(page, target)


def read_content():
    entries = defaultdict(dict)
    for kind in ('work', 'notes'):
        paths = list((CONTENT / kind).glob('*.md'))
        if kind == 'notes':
            paths.extend(TECHNICAL_BLOG.glob('*.md'))
        for path in sorted(paths):
            slug, lang = path.stem.rsplit('.', 1)
            if lang not in LANGS or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug):
                raise ValueError(f'Invalid content filename: {path.name}')
            document = path.read_text(encoding='utf-8')
            metadata, delimiter, body = document[4:].partition('\n+++\n')
            if not document.startswith('+++\n') or not delimiter:
                raise ValueError(f'Expected TOML front matter: {path.name}')
            if slug in entries[kind, lang]:
                raise ValueError(f'Duplicate {kind} entry ({lang}): {slug}')
            entries[kind, lang][slug] = (tomllib.loads(metadata), body.lstrip())
        if entries[kind, 'en'].keys() != entries[kind, 'zh'].keys():
            raise ValueError(f'Each {kind} entry needs English and Chinese files')
        if kind == 'notes':
            for slug, (metadata, _) in entries[kind, 'en'].items():
                topics = metadata.get('topics', [])
                if (not isinstance(topics, list) or not topics
                        or any(not isinstance(topic, str) or topic not in BLOG_TOPICS for topic in topics)
                        or len(set(topics)) != len(topics)
                        or topics != entries[kind, 'zh'][slug][0].get('topics')):
                    raise ValueError(f'Expected matching, known blog topics in both editions: {slug}')
    return entries


def render_markdown(body, page):
    env = {}
    tokens = MARKDOWN.parse(body, env)
    sections = [(0, '', '')]
    for index, token in enumerate(tokens):
        if token.type == 'heading_open' and token.tag == 'h2' and token.level == 0:
            identifier = f'section-{len(sections)}'
            token.attrSet('id', 'heading-' + identifier)
            sections.append((index, identifier, tokens[index + 1].content))
        for child in token.children or ():
            if child.type == 'image':
                source = child.attrGet('src')
                if source and source.startswith('/assets/'):
                    child.attrSet('src', asset(source, page))
                child.attrSet('loading', 'lazy')
                child.attrSet('decoding', 'async')
            if child.type == 'link_open':
                href = child.attrGet('href')
                if href and href.startswith('/assets/'):
                    url = urlsplit(href)
                    suffix = ('?' + url.query if url.query else '') + ('#' + url.fragment if url.fragment else '')
                    child.attrSet('href', asset(url.path, page) + suffix)
                elif href and href.startswith(('/work/', '/notes/', '/camera/', '/rendering/')):
                    lang = 'zh' if page.parts[0] == 'zh' else 'en'
                    url = urlsplit(href)
                    segments = PurePosixPath(url.path[1:]).parts
                    target = relative(page, route(lang, *segments))
                    suffix = ('?' + url.query if url.query else '') + ('#' + url.fragment if url.fragment else '')
                    child.attrSet('href', target + suffix)
    panels = []
    for panel, (start, identifier, label) in enumerate(sections):
        stop = sections[panel + 1][0] if panel + 1 < len(sections) else len(tokens)
        if start < stop:
            markup = MARKDOWN.renderer.render(tokens[start:stop], MARKDOWN.options, env)
            panels.append((identifier, label, markup))
    return panels


def read_journal_paragraphs(notes):
    picks = tomllib.loads((CONTENT / 'journal-excerpts.toml').read_text(encoding='utf-8'))['excerpt']
    paragraphs = []
    for pick in picks:
        slug, section, number = pick['article'], pick['section'], pick['paragraph']
        tokens = MARKDOWN.parse(notes[slug][1])
        sections = [[]]
        for index, token in enumerate(tokens):
            if token.level == 0 and token.type == 'heading_open' and token.tag == 'h2':
                sections.append([])
            elif token.level == 0 and token.type == 'paragraph_open':
                inline = tokens[index + 1]
                if any(child.type == 'image' for child in inline.children):
                    sections[-1].append('')
                else:
                    sections[-1].append(''.join(
                        child.content if child.type in ('text', 'code_inline') else
                        ' ' if child.type in ('softbreak', 'hardbreak') else ''
                        for child in inline.children
                    ).strip())
        if not 0 <= section < len(sections) or not 1 <= number <= len(sections[section]):
            raise ValueError(f'Journal paragraph missing in {slug}, section {section}, paragraph {number}')
        paragraph = sections[section][number - 1]
        if not paragraph or paragraph in paragraphs:
            raise ValueError(f'Expected a unique text paragraph in the journal: {slug}')
        paragraphs.append(paragraph)
    return paragraphs


def read_career():
    editions = {
        lang: tomllib.loads((CONTENT / f'career.{lang}.toml').read_text(encoding='utf-8'))
        for lang in LANGS
    }
    contracts = []
    for edition in editions.values():
        contract = [(item['id'], item['kind'], item['date']) for item in edition['entries']]
        slugs = [slug for slug, _, _ in contract]
        if not slugs or len(set(slugs)) != len(slugs) or any(
            not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug)
            or kind not in ('work', 'research', 'notes')
            for slug, kind, _ in contract
        ):
            raise ValueError('Expected unique career IDs and known categories')
        contracts.append(contract)
    if contracts[0] != contracts[1]:
        raise ValueError('Career entries need the same IDs, categories and dates in both languages')
    return editions


def render_career(page, edition):
    cv = route('zh' if page.parts[0] == 'zh' else 'en').with_name('cv.html')
    filters = ''.join(
        f'<button type="button" data-career-filter="{key}" aria-pressed="{str(key == "all").lower()}">{escape(label)}</button>'
        for key, label in edition['filters'].items()
    )
    rows, panels = [], []
    for item in edition['entries']:
        identifier = f'career-{item["id"]}'
        kind = item['kind']
        stamp = f'<time datetime="{escape(item["date"])}">{escape(item["period"])}</time>'
        title, role = escape(item['title']), escape(item['role'])
        rows.append(f'''<li data-career-row><a href="#{identifier}" data-career-entry data-career-kind="{kind}">
            {stamp}<strong>{title}</strong><span class="career-entry-type">{role}</span>
          </a></li>''')
        body = ''.join(part for _, _, part in render_markdown(item['body'], page))
        references = ''.join(part for _, _, part in render_markdown(item.get('links', ''), page))
        links = f'<div class="career-links">{references}</div>' if references else ''
        panels.append(f'''<article id="{identifier}" class="career-panel" data-career-panel aria-labelledby="{identifier}-title">
            <div class="career-meta">{stamp}<span>{role}</span></div>
            <h3 id="{identifier}-title">{title}</h3>
            <p class="career-intro">{escape(item['summary'])}</p>
            <div class="career-body">{body}</div>
            {links}
            <a class="career-back" href="#career-index" data-career-back>{escape(edition['back_label'])} ↑</a>
          </article>''')
    rows_html, panels_html = '\n'.join(rows), '\n'.join(panels)
    return f'''<section id="timeline" class="slide case-slide career-slide" aria-labelledby="career-title" data-career>
      <div class="home-frame career-frame" id="works">
        <header class="career-heading">
          <h2 id="career-title">{escape(edition['title'])}</h2>
          <p class="home-description">{escape(edition['introduction'])}</p>
          <a class="career-print" href="{escape(relative(page, cv))}">{escape(edition['print_label'])} <span aria-hidden="true">↗</span></a>
        </header>
        <div class="career-layout">
          <nav class="career-index" id="career-index" aria-label="{escape(edition['index_label'])}">
            <div class="career-filters" role="group" aria-label="{escape(edition['filter_label'])}" hidden>{filters}</div>
            <ol class="career-entries">{rows_html}</ol>
          </nav>
          <div class="career-reader">{panels_html}</div>
        </div>
      </div>
    </section>'''


def render_recent_preview(page, lang, records):
    selected = {'visual-retrieval', 'android-voice', 'color-lut'}
    tiles = []
    for item in records:
        if item['id'] not in selected:
            continue
        name = {'visual-retrieval': ('图文检索', 'Image–text retrieval'),
                'android-voice': ('安卓语音', 'Android voice UI'),
                'color-lut': ('3D LUT', '3D LUT')}[item['id']][1 if lang == 'en' else 0]
        src = escape(asset(item['image'], page))
        tiles.append(f'<li><img src="{src}" alt="" width="240" height="160" loading="lazy" decoding="async">'
                     f'<span>{name}</span></li>')
    return f'<ul class="recent-preview">{"".join(tiles)}</ul>'


def render_wall(page, lang, entries, career, feed, recent):
    chinese = lang == 'zh'

    def label(zh, en):
        return zh if chinese else en

    index = tomllib.loads((CONTENT / 'card-editorial.toml').read_text(encoding='utf-8'))
    preview_file = ROOT / 'templates' / f'card-previews.{lang}.html'
    parts = re.split(r'<!-- preview:([a-z]+) -->', preview_file.read_text(encoding='utf-8'))
    previews = {key: markup.strip().replace('$assets', escape(relative(page, 'assets')))
                for key, markup in zip(parts[1::2], parts[2::2])}

    def card(identifier, destination, title, category, kind, *, summary='', topic=None, media=None,
             preview=None, ratio=None, aliases=(), thought=None, action=None, thumbnail=None):
        editorial = index.get(topic or identifier, {})
        lead = editorial.get(f'lead_{lang}', summary)
        feature = editorial.get(f'feature_{lang}')
        image = ''
        if preview:
            image = f'<div class="wall-preview">{preview}</div>'
        elif media:
            path = '/' + media['path'].lstrip('/')
            src = asset(path, page)
            dimensions = ''
            if media.get('width') and media.get('height'):
                dimensions = f'width="{media["width"]}" height="{media["height"]}"'
                ratio = media['width'] / media['height']
            credit = (f'<figcaption class="wall-credit">{escape(media["credit"])}</figcaption>'
                      if media.get('credit') else '')
            image = f'''<figure class="wall-media"><span class="wall-image-frame">
              <img src="{escape(src)}" {dimensions} alt="{escape(media.get("alt", ""))}"
                   loading="lazy" decoding="async"></span>{credit}</figure>'''
        if thumbnail is None and media:
            thumbnail = '/' + media['path'].lstrip('/')
        shape = f' style="--wall-media-ratio:{ratio:.5f}"' if ratio else ''
        preview_asset = f' data-wall-thumbnail="{escape(asset(thumbnail, page))}"' if thumbnail else ''
        fragments = ''.join(f'<span id="{escape(alias)}" class="wall-alias" aria-hidden="true"></span>'
                            for alias in aliases)
        data = f' data-wall-thought="{escape(thought)}"' if thought else ''
        highlight = (f'<p class="wall-feature"><span class="wall-feature-label">{label("亮点", "Feature")}</span>'
                     f'<span class="wall-feature-text">{escape(feature)}</span></p>') if feature else ''
        button = escape(action or label('读完整文章', 'Read the article'))
        link = escape(relative(page, destination))
        if destination == route(lang, 'work', 'breakwater'):
            link = link.removesuffix('index.html')
        return f'''<li class="wall-item" id="{escape(identifier)}" data-wall-card data-wall-kind="{kind}"{shape}{data}{preview_asset}>
          {fragments}<article class="wall-card">
            <header class="wall-card-head">
              <p class="wall-meta">{escape(category)}</p>
              <h2>{escape(title)}</h2>
              <p class="wall-summary">{escape(lead)}</p>
            </header>
            {image}
            <div class="wall-card-foot">
              {highlight}
              <a class="wall-open" href="{link}">{button}<span class="wall-open-icon" aria-hidden="true">↗</span></a>
            </div>
          </article>
        </li>'''

    hard_cad = entries['work', lang]['hard-cad'][0]
    journals = read_journal_paragraphs(entries['notes', lang])
    poster = escape(asset('/assets/breakwater/dusk.webp', page))
    clip = escape(asset('/assets/breakwater/preview.mp4', page))
    film_preview = f'''<div class="wall-film">
      <video muted playsinline preload="none" data-preview="{clip}" poster="{poster}" aria-hidden="true"></video>
      <span class="wall-credit">{label('原样鞋', 'Shoe')} © 2021 Shopify · CC BY 4.0 · {label('Hiko 改编', 'Adapted by Hiko')}</span>
    </div>'''
    cards = [
        card('thoughts', route(lang, 'work', 'hard-cad'), 'Hard-CAD',
             label('三维几何验证 · 论文第一作者 · 2026', 'Geometry validation · First author · 2026'),
             'work', summary=hard_cad['description'], topic='hard-cad', preview=previews['cad'], ratio=1.65,
             thumbnail='/assets/gallery/cad30-feedback.webp',
             aliases=('top', 'main', 'exhibition', 'evidence', 'career-hard-cad'),
             action=label('读论文案例', 'Read the paper case')),
        card('breakwater', route(lang, 'work', 'breakwater'), label('破浪 · Breakwater', 'Breakwater'),
             label('商品影像 · 材质与灯光', 'Product film · Materials and lighting'), 'work',
             summary=label('镜头从鞋头绕到侧面。鞋眼周围的织纹和橙色皮饰上的针脚，留给特写。',
                           'The camera arcs past the toe. Compare the original knit and the new stitching up close.'),
             thumbnail='/assets/breakwater/dusk.webp', ratio=1.5, preview=film_preview,
             action=label('看短片与材质对照', 'View film and materials')),
        card('recent', route(lang, 'recent'), label('近期技术成果', 'Recent technical work'),
             '2025–2026', 'research',
             summary=label('公开论文里的 CAD 检查、Android 语音交互和成对图像色彩工具。',
                           'CAD checks from a published paper, Android voice interaction, and a paired-image color tool.'),
             preview=render_recent_preview(page, lang, recent), ratio=1.72,
             thumbnail='/assets/gallery/hard-cad-bore-fixtures.webp',
             action=label('看近期项目与证据', 'See the work and evidence')),
        card('shader-tools', route(lang, 'notes', 'reading-hlsl'), label('HLSL 读取器', 'HLSL reader'),
             label('着色器工具 · Python · 2025', 'Shader tooling · Python · 2025'),
             'work', topic='reading-hlsl', preview=previews['hlsl'], ratio=1.6, aliases=('career-hlsl-reader', 'note-reading-hlsl'),
             thumbnail='/assets/gallery/hlsl-instruction.webp',
             action=label('读实现与代码', 'Read implementation')),
        card('rendering', route(lang, 'rendering'), 'Nanite Tree Pipeline',
             label('实时渲染管线 · Houdini / Unreal / C++', 'Real-time pipeline · Houdini / Unreal / C++'),
             'work', topic='nanite-tree', preview=previews['nanite'], ratio=1.62, aliases=('career-nanite-tree',),
             thumbnail='/assets/gallery/nanite-generated-leaves.webp',
             action=label('读植被案例', 'Read the foliage case')),
        card('camera-study', route(lang, 'camera'), label('虚拟相机对照', 'Virtual camera comparison'),
             label('三维感知 · 交互实验 · 2024', '3D perception · Interactive study · 2024'), 'research',
             topic='virtual-camera-framing', preview=previews['camera'], ratio=1.65,
             thumbnail='/assets/gallery/camera-optics-70.webp',
             aliases=('career-virtual-camera',), action=label('打开完整实验', 'Open the full experiment')),
        card('about', route(lang, 'profile'), 'Hikoyan Huang',
             label('个人档案', 'Profile'), 'profile',
             summary=label('在 Hard-CAD 里，我把「这处切口要留空」这样的建模要求写成可以复算的检查。',
                           'In Hard-CAD I turned requirements like “keep this cut clear” into checks a reviewer could rerun.'),
             preview=render_profile_dossier(lang), ratio=1.57,
             aliases=('current-work', 'career-interface-study'),
             action=label('打开完整档案', 'Open the full profile')),
        card('timeline', route(lang, 'career'), label('经历时间线', 'Career timeline'),
             label('2019–2026 · 工作、教育与研究', '2019–2026 · Work, education and research'), 'career',
             summary=label('我在网易写过 UE4 建筑生成工具。后来在 Hard-CAD 里定义了修订件的局部几何检查。',
                           'At NetEase I automated building generation in Unreal. Later, I defined local checks for CAD revisions in Hard-CAD.'),
             preview=render_career_console(career, journals, lang), ratio=1.72,
             aliases=('works', *(f'career-{item["id"]}' for item in career['entries']
                                 if item['id'] not in {'hard-cad', 'nanite-tree', 'hlsl-reader', 'virtual-camera',
                                                       'interface-study', 'thumbnail-helper', 'ink-rendering'})),
             action=label('打开完整履历', 'Open the full career journal')),
        card('notes', route(lang, 'notes'), label('技术博客', 'Technical blog'),
             label('文章索引', 'Article index'), 'notes',
             summary=label('一份 LUT 里哪些颜色有样本？如何在几何重合度上升时找出被堵住的切口？',
                           'Which colors does a LUT actually sample? How can a CAD revision overlap more while blocking a cut?'),
             aliases=('journal',), action=label('浏览全部文章', 'Browse the archive')),
        card('career-thumbnail-helper', f'{route(lang, "career")}#career-thumbnail-helper', 'ThumbnailHelper',
             label('Unreal Editor 插件 · 公开工具 · 2024', 'Unreal Editor plugin · Public utility · 2024'), 'work',
             topic='thumbnail-helper', action=label('读工具与源码', 'Read the tool notes')),
    ]
    fixed = {'virtual-camera-framing', 'nanite-foliage-assets', 'why-aggregate-scores-mislead'}
    for number, item in enumerate((item for item in feed['cards'] if item['id'] not in fixed), start=2):
        slug = item['id']
        cards.append(card(f'thought-{number}', item['url'], item['title'],
                          f'{label("技术思维", "Technical note")} · {item["date"][:4]} · {item["source"]}',
                          'thought', summary=item['excerpt'], topic=slug, media=item['image'], thought=slug,
                          aliases=('career-ink-rendering',) if slug == 'ink-wash-edge-controls' else ()))
    cards.append(card('contact', f'{route(lang, "profile")}#contact', label('联系 Hiko', 'Contact Hiko'),
                      label('邮箱 · GitHub · ORCID', 'Email · GitHub · ORCID'), 'contact',
                      summary=label('如果你在做三维工具，欢迎给我写邮件。',
                                    'Email me about 3D tooling work.'),
                      action=label('查看联系方式', 'Open contact details')))
    cards.append(card('guestbook', route(lang, 'guestbook'), label('留言', 'Guestbook'),
                      'GitHub Issues', 'guestbook',
                      summary=label('留下一个问题、复现记录或建议。',
                                    'Leave a question, a reproduction note, or feedback.'),
                      action=label('打开留言页', 'Open the guestbook')))
    other = 'en' if chinese else 'zh'
    return WALL_TEMPLATE.substitute(
        lang=LANGS[lang], edition=lang, other_lang=LANGS[other], alternate=relative(page, route(other)),
        base=relative(page, '.'), title=label('思维卡片', 'Thought cards'),
        description=label('Hikoyan Huang 的作品与笔记，收录 Hard-CAD、《破浪》鞋履短片、Nanite Tree Pipeline 和 HLSL 读取器。',
                          'Hikoyan Huang’s portfolio. Projects include Hard-CAD, the Breakwater footwear film, Nanite Tree Pipeline and a Python HLSL reader.'),
        skip=LABELS[lang]['skip'], navigation=LABELS[lang]['navigation'], about=label('关于', 'About'),
        career=label('经历', 'Career'), work=label('作品', 'Work'), blog=label('博客', 'Blog'),
        recent=label('近期', 'Recent'),
        guestbook=label('留言', 'Guestbook'), switch=label('EN', '中'),
        social_label=label('社交档案', 'Social profiles'), github_url=escape(GITHUB), linkedin_url=escape(LINKEDIN),
        desktop_hint=label('左右浏览', 'Scroll sideways'), mobile_hint=label('上下浏览', 'Scroll down'),
        previous=label('向左浏览', 'Scroll left'), next=label('向右浏览', 'Scroll right'),
        play=label('播放轮播', 'Play carousel'), pause=label('暂停轮播', 'Pause carousel'),
        overview=label('总览', 'Overview'), overview_close=label('关闭总览', 'Close overview'),
        overview_previous=label('上一张卡片', 'Previous card'), overview_next=label('下一张卡片', 'Next card'),
        overview_position='{current} / {total}',
        overview_select=label('查看 {title}', 'Show {title}'),
        overview_hint=label('拖动浏览，点缩略卡定位', 'Drag to browse. Select a card to focus it.'),
        cards='\n      '.join(cards), career_ambient=render_career_ambient(career, journals),
    )


def read_recent(entries):
    records = tomllib.loads((CONTENT / 'recent.toml').read_text(encoding='utf-8'))['record']
    identifiers = set()
    for item in records:
        identifier = item['id']
        kind, slug = item['target']
        if (identifier in identifiers or not re.fullmatch(r'[a-z0-9-]+', identifier)
                or not re.fullmatch(r'20\d\d-(?:0[1-9]|1[012])', item['date'])
                or not all(slug in entries[kind, lang] for lang in LANGS)
                or urlsplit(item['source']).scheme != 'https'):
            raise ValueError(f'Invalid or duplicate recent work record: {identifier}')
        identifiers.add(identifier)
    return records


def render_recent(page, lang, records):
    def label(zh, en):
        return zh if lang == 'zh' else en

    title = label('近期技术成果', 'Recent technical work')
    description = label(
        '2025–2026 年的论文、公开代码和团队原型。每项都可以顺着图或源码核对。',
        'A research paper, public tools, and a team prototype from 2025–2026.',
    )
    rows = []
    for index, item in enumerate(records):
        entry = item[lang]
        destination = escape(relative(page, route(lang, *item['target'])))
        src = escape(asset(item['image'], page))
        source = escape(item['source'])
        loading = 'eager' if index == 0 else 'lazy'
        experiment = (f'<a href="#lut-lab">{label("试取样覆盖", "Try LUT coverage")} <span aria-hidden="true">↓</span></a>'
                      if item['id'] == 'color-lut' else '')
        rows.append(f'''<article class="recent-record" id="{item['id']}" aria-labelledby="{item['id']}-heading">
        <figure><img src="{src}" alt="{escape(entry['alt'])}" loading="{loading}" decoding="async"></figure>
        <div class="recent-record-copy">
          <p class="recent-meta"><time datetime="{item['date']}">{item['date']}</time> <span>{escape(entry['status'])}</span></p>
          <h2 id="{item['id']}-heading">{escape(entry['title'])}</h2>
          <p class="recent-role">{escape(entry['role'])}</p>
          <p class="recent-detail">{escape(entry['detail'])}</p>
          <p class="recent-links"><a href="{destination}">{escape(entry['action'])} <span aria-hidden="true">↗</span></a>
            <a href="{source}">{escape(entry['source_label'])} <span aria-hidden="true">↗</span></a>{experiment}</p>
        </div>
      </article>''')
    layout = f'''<div class="recent-ledger">
      <header class="recent-heading">
        <h1>{title}</h1><p>{description}</p>
        <p class="recent-links"><a href="#visual-retrieval">{label('图文检索与几何', 'Image–text retrieval and geometry')} ↓</a>
          <a href="#android-voice">{label('端侧模型交互', 'On-device model interaction')} ↓</a>
          <a href="#lut-lab">{label('亲手试 3D LUT', 'Try the 3D LUT')} ↓</a></p>
      </header>
      <div class="recent-records">{"".join(rows)}</div>
      <section class="recent-lab" id="lut-lab" aria-labelledby="lut-lab-heading" data-recent-lut>
        <h2 id="lut-lab-heading">{label('灰阶能覆盖多少颜色？', 'How much of a LUT does grayscale cover?')}</h2>
        <p>{label('把合成样本映射到 32³ 个 RGB 格点。亮起的是采到的颜色，每条竖块对应一个红色通道格点。',
                    'Map synthetic samples onto 32³ RGB grid points. Lit pixels are observed colors. Each vertical block holds one red-channel slice.')}</p>
        <div class="recent-lut-controls" data-lut-controls hidden>
          <button type="button" data-lut-mode="gray" aria-pressed="true">{label('灰阶样本', 'Grayscale samples')}</button>
          <button type="button" data-lut-mode="rgb" aria-pressed="false">{label('全 RGB 网格', 'Full RGB grid')}</button>
          <output data-lut-count role="status">32 / 32,768</output>
        </div>
        <img class="recent-lut-still" data-lut-still src="{escape(asset('/assets/gallery/recent-lut-coverage.webp', page))}"
             alt="{label('32 个灰阶格点和 32,768 个 RGB 格点的覆盖对照', 'Coverage comparison for 32 grayscale points and all 32,768 RGB grid points')}"
             width="1200" height="720" loading="lazy" decoding="async">
        <div class="recent-lut-plot">
          <canvas data-lut-canvas width="1024" height="32" hidden
                  aria-label="{label('LUT 格点覆盖图', 'LUT grid coverage')}"></canvas>
          <span data-lut-markers hidden aria-hidden="true"></span>
        </div>
        <p class="recent-lut-note"><code>x = 32r + b · y = g</code>
          <span>{label('合成格点演示', 'Synthetic grid demonstration')}</span>
          <span data-lut-marker-note hidden>{label('灰阶格点放大标记', 'Grayscale markers enlarged')}</span></p>
      </section>
    </div>'''
    return layout, title, description


def render_profile_dossier(lang):
    entries = (
        (
            ('教育', '华南理工大学。主修环境设计，辅修计算机科学与技术。'),
            ('工作', '在网易开发可在编辑器和运行时使用的 UE4 建筑生成工具。在字节做 UE5 材质、资产批处理与植被流程。'),
            ('研究', '我是 Hard-CAD 第一作者。我的研究兴趣是三维界面中的视觉判断。'),
        ) if lang == 'zh' else (
            ('Education', 'At South China University of Technology I majored in environmental design with a computer science minor.'),
            ('Production', 'At NetEase I built a UE4 building generator. At ByteDance my work included UE5 materials, asset processing, and foliage.'),
            ('Research', 'I was first author of Hard-CAD. I’m interested in visual judgment in 3D interfaces.'),
        )
    )
    fields = ''.join(f'<div><dt>{escape(key)}</dt><dd>{escape(value)}</dd></div>' for key, value in entries)
    return f'<dl class="profile-dossier">{fields}</dl>'


def render_career_console(career, journals, lang):
    jobs = ''.join(
        f'<li id="console-{escape(item["id"])}"><span class="career-console-prompt" aria-hidden="true">~&gt;</span>'
        f'<time datetime="{escape(item["date"])}">{escape(item["period"])}</time>'
        f'<span>{escape(item["title"])} <small>{escape(item["role"])}</small></span></li>'
        for item in career['entries']
    )
    notes = ''.join(
        f'<li class="career-console-quote"><span class="career-console-prompt" aria-hidden="true">&gt;&gt;</span>'
        f'<span>{escape(paragraph)}</span></li>'
        for paragraph in journals
    )
    chinese = lang == 'zh'
    label = '履历与日志' if chinese else 'Career and journal'
    career_label = '履历' if chinese else 'Career'
    journal_label = '日志' if chinese else 'Journal'
    drag = '拖动' if chinese else 'Drag'
    pause = '暂停文字' if chinese else 'Pause text'
    play = '播放文字' if chinese else 'Play text'
    hint = '拖动手柄或按 J/K 翻阅' if chinese else 'Drag the handle or use J/K to scroll'
    return f'''<div class="career-console" data-career-console data-card-preview>
      <div class="career-console-bar">
        <button type="button" data-console-jump="career" hidden>{career_label}</button>
        <button type="button" data-console-jump="journal" hidden>{journal_label}</button>
        <button type="button" data-console-drag hidden>{drag} ↕</button>
        <button type="button" data-console-toggle data-play="{play}" data-pause="{pause}" hidden>{pause}</button>
      </div>
      <div class="career-console-stream" data-console-stream tabindex="0" role="region" aria-label="{label}">
        <section class="career-console-group" data-console-group="career" aria-labelledby="console-career-label">
          <h3 id="console-career-label">{career_label} <code>~/career.log</code></h3>
          <ol>{jobs}</ol>
        </section>
        <section class="career-console-group" data-console-group="journal" aria-labelledby="console-journal-label">
          <h3 id="console-journal-label">{journal_label} <code>~/journal.log</code></h3>
          <ol>{notes}</ol>
        </section>
      </div>
      <p class="career-console-hint">{hint}</p>
    </div>'''


def render_career_ambient(career, journals):
    career_rows = ''.join(
        f'<li><span class="career-terminal-date">{escape(entry["period"])}</span>'
        f'<span class="career-terminal-text">{escape(entry["title"])}</span></li>'
        for entry in career['entries']
    )
    excerpts = ''.join(
        f'<p class="career-journal-paragraph" data-journal-paragraph{" hidden" if index else ""}>'
        f'<span class="career-journal-source">{escape(paragraph)}</span></p>'
        for index, paragraph in enumerate(journals)
    )
    return f'''<div class="career-ambient" data-career-ambient aria-hidden="true">
      <section class="career-terminal career-terminal-career" data-ambient-terminal="career">
        <div class="career-terminal-viewport"><ol class="career-terminal-lines">{career_rows}</ol></div>
      </section>
      <section class="career-terminal career-terminal-journal" data-ambient-terminal="journal">{excerpts}</section>
    </div>'''


def cover_figure(metadata, page):
    if not metadata.get('image'):
        return ''
    url = escape(asset(metadata['image'], page))
    width = metadata.get('image_width', 1248)
    height = metadata.get('image_height', 832)
    if type(width) is not int or type(height) is not int or width <= 0 or height <= 0:
        raise ValueError(f'Expected positive integer cover dimensions for {page}')
    caption = escape(metadata.get('image_caption', ''))
    if caption:
        caption = f'<figcaption>{caption}</figcaption>'
    return f'''<figure class="case-cover">
        <img src="{url}" alt="{escape(metadata['image_alt'])}" width="{width}" height="{height}" fetchpriority="high">
        {caption}
      </figure>'''


def video_figure(metadata, page):
    if not metadata.get('video'):
        return ''
    return f'''<section class="slide case-slide case-reel" id="reel" aria-labelledby="reel-caption">
      <figure class="case-video">
        <video controls playsinline preload="none" poster="{escape(asset(metadata['poster'], page))}" width="832" height="480" aria-label="{escape(metadata['video_caption'])}">
          <source src="{escape(asset(metadata['video'], page))}" type="video/mp4">
        </video>
        <figcaption id="reel-caption">{escape(metadata['video_caption'])}</figcaption>
      </figure>
    </section>'''


def geometry_demo(page, lang):
    labels = {key: escape(value) for key, value in CAD_LABELS[lang].items()}
    sample = CAD_SAMPLE
    stop_width = sample['stop_end'] - sample['stop_start']
    start_tip = sample['start_a'] - sample['tab_width']
    start_gap = start_tip - sample['stop_end']
    start_error = sample['start_a'] - sample['reference_start']
    tab_overlap = min(sample['tab_width'], start_error)
    ref_area = (stop_width + sample['part_width']) * sample['nominal_height']
    tab_area = sample['tab_width'] * sample['tab_height']
    intersection = ref_area - start_error * sample['nominal_height'] + tab_overlap * sample['tab_height']
    union = 2 * ref_area + tab_area - intersection

    def position(mm):
        return CAD_DRAWING_ORIGIN + CAD_DRAWING_SCALE * mm

    drawing = {
        'stop_x': position(sample['stop_start']), 'stop_width': stop_width * CAD_DRAWING_SCALE,
        'clear_x': position(sample['stop_end']), 'clear_width': sample['minimum_gap'] * CAD_DRAWING_SCALE,
        'reference_x': position(sample['reference_start']), 'moving_x': position(sample['start_a']),
        'tip_x': position(start_tip), 'tab_width': -sample['tab_width'] * CAD_DRAWING_SCALE,
        'tab_top': 28 + sample['tab_y'] * CAD_DRAWING_SCALE,
        'tab_bottom': 28 + (sample['tab_y'] + sample['tab_height']) * CAD_DRAWING_SCALE,
        'part_width': sample['part_width'] * CAD_DRAWING_SCALE,
        'part_height': sample['nominal_height'] * CAD_DRAWING_SCALE,
        'part_bottom': 28 + sample['nominal_height'] * CAD_DRAWING_SCALE,
        'gap_center': position(sample['stop_end'] + start_gap / 2),
    }
    return CAD_TEMPLATE.substitute(
        **labels, **drawing, offset_max=sample['start_a'] - sample['start_b'], step=sample['step'],
        minimum=sample['minimum_gap'], initial_gap=f'{start_gap:.1f}',
        initial_overlap=f'{100 * intersection / union:.1f}',
        dimensions_url=escape(relative(page, 'assets/cad-clearance-example.json')),
        sample_data=escape(json.dumps(sample, separators=(',', ':'))),
        drawing_origin=CAD_DRAWING_ORIGIN, drawing_scale=CAD_DRAWING_SCALE,
    )


def discussion(config, page, lang, kind, slug, title, *, continuous=False):
    chinese = lang == 'zh'
    hub = kind == 'guestbook'
    thread = 'hiko-feedback ' + (f'{kind}:{slug}' if slug else kind)
    canonical = public_url(config['base'], page)
    draft_title = f'[{thread}] {title}'
    body_heading = '你的问题或反馈' if chinese else 'Your question or feedback'
    draft_body = f'<{canonical}>\n\n## {body_heading}\n\n'
    heading = title if hub else ('评论' if chinese else 'Discussion')
    heading_tag = 'h1' if hub else 'h2'
    repo = config['repo']
    if repo:
        issues = f'https://github.com/{repo}/issues'
        draft_url = f'{issues}/new?title={quote(draft_title, safe="")}&body={quote(draft_body, safe="")}'
        search = 'is:issue in:title "' + ('hiko-feedback' if hub else thread) + '"'
        list_url = f'{issues}?q={quote(search, safe="")}'
        create_label = '到 GitHub 写评论' if chinese else 'Write on GitHub'
        list_label = ('查看所有评论' if hub else '查看本文评论') if chinese else ('All feedback' if hub else 'Read this discussion')
        description = ('登录 GitHub 后提交 Issue。评论会公开显示在 GitHub 上。' if chinese
                       else 'Sign in to GitHub to submit an issue. Feedback is public on GitHub.')
        actions = f'''<div class="issue-actions">
          <a class="case-button issue-create" href="{escape(draft_url)}">{create_label} <span aria-hidden="true">↗</span></a>
          <a class="case-button issue-list" href="{escape(list_url)}">{list_label} <span aria-hidden="true">↗</span></a>
        </div>
        <p class="issue-target">GitHub · <span>{escape(repo)}</span></p>'''
    else:
        description = ('配置 GitHub Issues 仓库后，即可提交公开评论。' if chinese
                       else 'Public feedback is available once a GitHub Issues repository is configured.')
        details = '评论的文章信息' if chinese else 'Article context for feedback'
        actions = f'''<details class="issue-draft"><summary>{details}</summary>
          <p><code>{escape(draft_title)}</code></p>
          <p><code>{escape(canonical)}</code></p>
        </details>'''
    discussion_class = 'article-discussion case-discussion' if continuous else 'slide case-slide case-discussion'
    return f'''<section id="discussion" class="{discussion_class}" aria-labelledby="discussion-heading">
      <span id="guestbook" class="issue-anchor" aria-hidden="true"></span>
      <div class="case-prose issue-comments">
        <{heading_tag} id="discussion-heading">{escape(heading)}</{heading_tag}>
        <p>{description}</p>
        {actions}
      </div>
    </section>'''


def project_link(page, target, title, label):
    return f'''<a class="case-next" href="{escape(relative(page, target))}">
        <span>{label}</span><strong>{escape(title)}</strong><b aria-hidden="true">↗</b>
      </a>'''


def render_article_gallery(page, lang, gallery):
    heading = '文章配图' if lang == 'zh' else 'Article figures'
    previous = '上一张图' if lang == 'zh' else 'Previous image'
    following = '下一张图' if lang == 'zh' else 'Next image'
    play = '播放配图' if lang == 'zh' else 'Play slideshow'
    pause = '暂停轮播' if lang == 'zh' else 'Pause slideshow'
    schematic = '示意图' if lang == 'zh' else 'Schematic'
    figures = ''.join(
        f'<figure class="article-gallery-frame" data-gallery-frame>'
        f'<img src="{escape(relative(page, path))}" alt="{escape(alt)}"{dimensions} decoding="async" loading="lazy">'
        f'<figcaption>{escape(caption)}{f" · {schematic}" if dimensions else ""}</figcaption></figure>'
        for path, alt, caption, dimensions in gallery
    )
    return f'''<section class="article-illustrations" id="illustrations" aria-labelledby="gallery-heading">
        <h2 id="gallery-heading">{heading}</h2>
        <div class="article-gallery" data-article-gallery>
          <div class="article-gallery-frames">{figures}</div>
          <div class="article-gallery-controls" data-gallery-controls hidden>
            <button type="button" data-gallery-prev aria-label="{previous}">←</button>
            <output data-gallery-count aria-live="off"></output>
            <button type="button" data-gallery-next aria-label="{following}">→</button>
            <button type="button" data-gallery-toggle data-play="{play}" data-pause="{pause}">{pause}</button>
          </div>
        </div>
      </section>'''


def render_entry(kind, slug, lang, page, entry, entries, comments, gallery):
    labels = LABELS[lang]
    metadata, body = entry
    backdrop = cover_figure(metadata, page)
    panels = render_markdown(body, page)
    video = video_figure(metadata, page)
    if kind == 'notes':
        kicker = f'{escape(metadata["label"])} <span aria-hidden="true">·</span> {escape(note_date(metadata, labels))}'
        if metadata.get('series'):
            kicker += f' <span aria-hidden="true">·</span> {escape(metadata["series"])}'
        sections = []
        for identifier, _, markup in panels:
            if identifier:
                sections.append(f'''<section id="{identifier}" aria-labelledby="heading-{identifier}">
          {markup}
        </section>''')
            else:
                sections.append(markup)
        discuss = discussion(comments, page, lang, kind, slug, metadata['title'], continuous=True)
        top_label = '回到顶部' if lang == 'zh' else 'Back to top'
        video = video.replace('class="slide case-slide case-reel"', 'class="article-reel"', 1)
        page_layout = f'''<article class="note-entry article-reading">
      <header class="article-heading">
        <p class="case-kicker">{kicker}</p>
        <h1 id="page-title">{escape(metadata['title'])}</h1>
        <p class="article-deck">{escape(metadata['description'])}</p>
      </header>
      {backdrop}
      <div class="case-prose article-body">
        {render_article_gallery(page, lang, gallery) if gallery else ''}
        {''.join(sections)}
        {video}
      </div>
      <footer class="article-end">
        {discuss}
        <a class="article-top-link" href="#top">{top_label} <span aria-hidden="true">↑</span></a>
      </footer>
    </article>'''
        return page_layout, metadata['title'], metadata['description'], True, ''

    scene = metadata.get('scene') == 'cad'
    primary = ''
    proof = metadata.get('proof_anchor')
    proof_label = metadata.get('proof_label')
    if proof or proof_label:
        valid = {identifier for identifier, _, _ in panels if identifier}
        if scene:
            valid.add('geometry-demo')
        if (not isinstance(proof, str) or proof not in valid
                or not isinstance(proof_label, str) or not proof_label.strip()):
            raise ValueError(f'Expected an existing proof anchor and action label in {slug} ({lang})')
        primary = f'<a class="case-button case-button--proof" href="#{escape(proof)}">{escape(proof_label)} ↓</a>'
    elif scene:
        primary = f'<a class="case-button case-button--proof" href="#geometry-demo">{escape(CAD_LABELS[lang]["action"])} ↓</a>'
    if metadata.get('source'):
        url = metadata['source']
        if urlsplit(url).scheme != 'https':
            raise ValueError(f'Expected an HTTPS project source for {slug}')
        primary += f'<a class="case-button" href="{escape(url)}">{escape(metadata["source_label"])} ↗</a>'
    if video:
        primary += f'<a class="case-button" href="#reel">{labels["play"]} ↓</a>'
    comment_label = '查看评论' if lang == 'zh' else 'Discussion'
    primary += f'<a class="case-button issue-jump" href="#discussion">{comment_label} <span aria-hidden="true">↗</span></a>'
    period = metadata.get('period')
    period_fact = f'<div><dt>{labels["period"]}</dt><dd>{escape(period)}</dd></div>' if period else ''
    facts = f'''<dl class="case-facts">
          <div><dt>{labels['role']}</dt><dd>{escape(metadata['role'])}</dd></div>
          <div><dt>{labels['result']}</dt><dd>{escape(metadata['result'])}</dd></div>
          {period_fact}
        </dl>'''
    toc = ''
    if len(panels) > 1 or scene:
        contents = [(identifier, label) for identifier, label, _ in panels if identifier]
        if scene:
            contents.insert(2, ('geometry-demo', CAD_LABELS[lang]['title']))
        links = ''.join(f'<li><a href="#{identifier}">{escape(label)}</a></li>' for identifier, label in contents)
        toc_label = labels['on_page']
        toc = f'<nav class="case-contents" aria-label="{toc_label}"><p>{toc_label}</p><ul>{links}</ul></nav>'
    projects = entries['work', lang]
    if slug == 'hard-cad':
        after = project_link(page, f'{route(lang)}#evidence', labels['selected'], labels['home'])
    else:
        ordered = sorted(projects, key=lambda key: projects[key][0]['order'])
        next_slug = ordered[(ordered.index(slug) + 1) % len(ordered)]
        after = project_link(page, route(lang, 'work', next_slug), projects[next_slug][0]['title'], labels['next'])
    discuss = discussion(comments, page, lang, kind, slug, metadata['title'])
    kicker = f'{escape(metadata["label"])} <span aria-hidden="true">↗</span> {escape(metadata["date"])}'
    reading_panels = []
    for identifier, _, markup in panels:
        if identifier:
            attrs = f'id="{identifier}" aria-labelledby="heading-{identifier}"'
        else:
            attrs = f'aria-label="{labels["introduction"]}"'
        reading_panels.append(f'''<section class="slide case-slide case-reading" {attrs}>
        <div class="case-prose">{markup}</div>
      </section>''')
    if scene:
        reading_panels.insert(2, geometry_demo(page, lang))
    cover_layout = ' case-opening-with-cover' if backdrop else ''
    overview = f'''<section class="slide case-slide case-overview" aria-label="{labels['overview']}">
          <div class="case-overview-grid">{facts}{toc}</div>
        </section>'''
    page_layout = f'''<article class="case-entry">
      <section class="slide case-slide case-opening{cover_layout} case-rules" id="top" aria-labelledby="page-title">
        <i data-rule="top" aria-hidden="true"></i><i data-rule="bottom" aria-hidden="true"></i>
        <i data-rule="left" aria-hidden="true"></i><i data-rule="right" aria-hidden="true"></i>
        <i data-rule="top sq" data-corner="tl" aria-hidden="true"></i><i data-rule="top sq" data-corner="tr" aria-hidden="true"></i>
        <i data-rule="bottom sq" data-corner="bl" aria-hidden="true"></i><i data-rule="bottom sq" data-corner="br" aria-hidden="true"></i>
        <div class="case-cover-grid">
          <header class="case-hero">
            <p class="case-kicker">{kicker}</p>
            <h1 id="page-title">{escape(metadata['title'])}</h1>
            <p class="case-deck">{escape(metadata['description'])}</p>
            {'<div class="case-actions">' + primary + '</div>' if primary else ''}
          </header>
          {backdrop}
        </div>
      </section>
      {overview}
      {''.join(reading_panels)}
      {video}
      {discuss}
    </article>'''
    return page_layout, metadata['title'], metadata['description'], True, after


def sorted_notes(entries, lang, *, newest_first=True):
    dated, undated = [], []
    for item in entries['notes', lang].items():
        (dated if note_year(item[1][0]) else undated).append(item)
    dated.sort(key=lambda item: str(item[1][0]['date']), reverse=newest_first)
    return dated + undated


def note_year(metadata):
    raw = str(metadata['date'])
    match = re.fullmatch(r'(\d{4})(?:-\d{2}(?:-\d{2})?)?', raw)
    return match[1] if match else ''


def note_date(metadata, labels):
    return metadata.get('date_label') or (metadata['date'] if note_year(metadata) else labels['undated'])


def render_notes_index(page, lang, entries, galleries):
    labels = LABELS[lang]
    title = 'Technical blog' if lang == 'en' else '技术博客'
    description = 'My technical notes, newest first.' if lang == 'en' else '我的技术笔记，按时间倒序。'
    search_label = 'Find a post' if lang == 'en' else '找一篇文章'
    placeholder = 'Title, topic or year' if lang == 'en' else '标题、主题或年份'
    year_label = 'Browse by year' if lang == 'en' else '按年份浏览'
    topic_label = 'Filter by topic' if lang == 'en' else '按关键词筛选'
    topic_clear = 'Clear topic' if lang == 'en' else '清除关键词'
    empty_label = 'No matching posts. Try a different search.' if lang == 'en' else '没有符合条件的文章，换个词试试。'
    groups = []
    year_links = []
    newest_first = sorted_notes(entries, lang)
    locale = 1 if lang == 'zh' else 0
    topic_titles = {key: titles[locale] for key, titles in BLOG_TOPICS.items()}
    topic_counts = Counter()
    topic_targets = {}
    for slug, (metadata, _) in newest_first:
        for topic in metadata['topics']:
            topic_counts[topic] += 1
            topic_targets.setdefault(topic, slug)
    maximum = max(topic_counts.values(), default=1)
    keyword_links = ''.join(
        f'<li><a class="blog-keyword" data-blog-keyword="{topic}" data-weight="{1 + (count - 1) * 3 // max(1, maximum - 1)}" '
        f'href="#note-{topic_targets[topic]}">{escape(topic_titles[topic])} <small>{count}</small></a></li>'
        for topic, count in sorted(topic_counts.items(), key=lambda item: (-item[1], topic_titles[item[0]].casefold()))
    )
    cards_rendered = 0
    for year, notes in groupby(newest_first, key=lambda item: note_year(item[1][0])):
        heading_id = f'notes-year-{year or "undated"}'
        year_text = year or labels['undated']
        year_links.append(f'<a href="#{heading_id}" data-blog-year-link>{year_text}</a>')
        rows = []
        for slug, (metadata, _) in notes:
            url = escape(relative(page, route(lang, 'notes', slug)))
            date_label = escape(note_date(metadata, labels))
            date = (f'<time datetime="{escape(str(metadata["date"]))}">{date_label}</time>' if year
                    else f'<span>{date_label}</span>')
            kind = escape(metadata['label'])
            if metadata.get('series'):
                kind += f' · {escape(metadata["series"])}'
            path, alt, caption, _ = galleries[slug][0]
            preview = escape(relative(page, path))
            image_alt = escape(alt if alt != caption else '')
            loading = 'eager' if cards_rendered < 3 else 'lazy'
            priority = ' fetchpriority="high"' if cards_rendered == 0 else ''
            cards_rendered += 1
            topic_keys = ' '.join(metadata['topics'])
            topic_names = ' · '.join(topic_titles[key] for key in metadata['topics'])
            rows.append(f"""<li id="note-{slug}" data-blog-note data-topics="{topic_keys}"><a class="blog-note" href="{url}">
              <span class="blog-note-preview">
                <img src="{preview}" alt="{image_alt}" width="480" height="320" loading="{loading}" decoding="async"{priority}>
                <small>{escape(caption)}</small>
              </span>
              <span class="blog-note-copy">
                <span class="blog-note-meta">{date}<span>{kind}</span></span>
                <strong>{escape(metadata['title'])}</strong>
                <span class="blog-note-summary">{escape(metadata['description'])}</span>
                <span class="blog-note-topics">{escape(topic_names)}</span>
              </span>
              <span class="blog-note-arrow" aria-hidden="true">↗</span>
            </a></li>""")
        groups.append(f"""<section class="blog-year" aria-labelledby="{heading_id}" data-blog-year>
          <h2 id="{heading_id}">{year_text}</h2><ul>{''.join(rows)}</ul>
        </section>""")
    year_nav = (f'<nav class="blog-year-links" aria-label="{year_label}">{"".join(year_links)}</nav>'
                if year_links else '')
    article = f"""<div class="blog-archive" data-blog-archive>
      <header class="blog-archive-intro">
        <h1 id="notes-title">{title}</h1>
        <p>{description}</p>
        <form class="blog-search" data-blog-search role="search" hidden>
          <label for="blog-query">{search_label}</label>
          <input id="blog-query" type="search" placeholder="{placeholder}">
          <output for="blog-query" aria-live="polite" data-blog-count></output>
        </form>
        <nav class="blog-keywords" data-blog-keywords aria-label="{topic_label}">
          <ul>{keyword_links}</ul>
          <button type="button" data-blog-reset hidden>{topic_clear}</button>
        </nav>
        {year_nav}
      </header>
      <p class="blog-search-empty" data-blog-empty hidden>{empty_label}</p>
      <div id="notes-results">{''.join(groups)}</div>
    </div>"""
    return article, title, description, False, ''


def render_special(page, kind, lang, career, comments):
    chinese = lang == 'zh'

    def label(zh, en):
        return zh if chinese else en

    def assets(css, js):
        return (f'<link rel="stylesheet" href="{escape(relative(page, css))}">'
                f'<script src="{escape(relative(page, js))}" defer></script>')

    extras = ''
    after = ''
    if kind == 'career':
        title = career['title']
        description = career['introduction']
        layout = render_career(page, career)
        extras = assets('career.css', 'career.js')
    elif kind == 'profile':
        title = 'Hikoyan Huang'
        description = label('Hikoyan Huang 的个人档案。Hard-CAD 第一作者。',
                            'Profile of Hikoyan Huang, first author of Hard-CAD.')
        cv = relative(page, route(lang).with_name('cv.html'))
        timeline = relative(page, route(lang, 'career'))
        hard_cad = relative(page, route(lang, 'work', 'hard-cad'))
        nanite = relative(page, route(lang, 'rendering'))
        first = label(
            '我在华南理工大学主修环境设计、辅修计算机科学与技术。在网易，我开发了 UE4 建筑生成工具，编辑器和运行时都要能用。在字节，我做的是 UE5 场景材质、资产批处理和植被流程。',
            'At South China University of Technology I majored in environmental design with a computer science minor. At NetEase I built a UE4 building generator that ran in the editor and at runtime. At ByteDance my UE5 work covered scene materials, asset processing, and foliage.',
        )
        second = label(
            '做植被时，我会对照同一片叶子减面前后的网格，检查轮廓哪里变了。到了 Hard-CAD，我把要留空的区域和间隙写成局部几何条件，让另一个人也能在修订件里复算。我是论文第一作者，负责研究方法、数据分析和验证。',
            'On foliage, I compare the same leaf before and after simplification to see where its outline changed. In Hard-CAD I applied a similar check to revisions, defining local clearance and empty-space requirements another reviewer could rerun. I was first author and led the methods, data analysis, and validation.',
        )
        third = label('我对三维界面里的视觉判断感兴趣，尤其是人在复核模型时会先看哪里。',
                      'I’m interested in what people look at first when reviewing a 3D model.')
        layout = f'''<section class="slide case-slide case-reading" id="about" aria-labelledby="page-title">
          <div class="case-prose">
            <h1 id="page-title">{title}</h1><p>{escape(first)}</p>
            <p>{escape(second)}</p>
            <p><a href="{escape(nanite)}">Nanite Tree Pipeline</a> · <a href="{escape(hard_cad)}">Hard-CAD</a></p>
            <p>{escape(third)}</p>
            <p><a href="{escape(timeline)}">{label('阅读动态简历', 'Read career journal')}</a> ·
              <a href="{escape(cv)}">{label('打印版简历', 'Printable CV')}</a></p>
          </div>
        </section>
        <section class="slide case-slide case-reading" id="contact" aria-labelledby="contact-title">
          <div class="case-prose">
            <h2 id="contact-title">{label('联系', 'Contact')}</h2><p>{escape(description)}</p>
            <p><a href="mailto:heyhikoyan@gmail.com">heyhikoyan@gmail.com</a></p>
            <p><a href="{GITHUB}">GitHub</a> · <a href="{LINKEDIN}">LinkedIn</a> ·
              <a href="{ORCID}">ORCID</a></p>
          </div>
        </section>'''
    elif kind == 'guestbook':
        title = label('留言', 'Guestbook')
        description = label('在 GitHub 留下公开反馈。', 'Leave public feedback on GitHub.')
        layout = ''
    elif kind == 'rendering':
        title = 'Nanite Tree Pipeline'
        description = label('Houdini 到 Unreal 的植被几何处理和减面对照。',
                            'Foliage geometry and mesh simplification from Houdini to Unreal.')
        fragment = Template((ROOT / 'templates' / f'rendering.{lang}.html').read_text(encoding='utf-8'))
        layout = fragment.substitute(assets=relative(page, 'assets'), notes=relative(page, route(lang, 'notes').parent))
        extras = assets('home.css', 'nanite-viewer.js')
    else:
        title = label('虚拟相机对照', 'Virtual camera comparison')
        description = label('固定主体在画面里的大小，比较不同焦距与机位的空间线索。',
                            'Keep subject size in the frame constant while comparing focal length and camera position.')
        fragment = (ROOT / 'templates' / f'photo-optics.{lang}.html').read_text(encoding='utf-8')
        fragment = fragment.replace('../assets/' if chinese else './assets/', relative(page, 'assets') + '/')
        note = relative(page, route(lang, 'notes', 'virtual-camera-framing'))
        layout = f'''<section class="slide case-slide case-reading" id="camera-study" aria-labelledby="page-title">
          <div class="case-prose"><h1 id="page-title">{title}</h1><p>{escape(description)}</p>
            {fragment}<p><a href="{escape(note)}">{label('阅读实验笔记', 'Read the experiment note')}</a></p>
          </div>
        </section>'''
        extras = assets('photo-optics.css', 'photo-optics.js')
    layout += discussion(comments, page, lang, kind, None, title)
    return f'<article class="case-entry">{layout}</article>', title, description, True, after, extras


def render_page(page, kind, slug, lang, entries, comments, career=None, galleries=None, recent=None):
    labels = LABELS[lang]
    other_lang = 'zh' if lang == 'en' else 'en'
    home = relative(page, route(lang))
    alternate = relative(page, route(other_lang, kind, *([slug] if slug else [])))
    notes = relative(page, route(lang, 'notes'))
    scene_assets = ''
    note_detail = kind == 'notes' and slug is not None
    note_index = kind == 'notes' and slug is None
    page_class = 'slide-page case-document' if slug else 'case-document blog-index-document'
    index_assets = ''
    if kind == 'recent':
        article, title, description = render_recent(page, lang, recent)
        has_discussion, after = False, ''
    elif career is not None:
        article, title, description, has_discussion, after, scene_assets = render_special(page, kind, lang, career, comments)
        page_class = 'slide-page case-document'
    elif slug:
        entry = entries[kind, lang][slug]
        gallery = galleries[slug] if note_detail else None
        article, title, description, has_discussion, after = render_entry(
            kind, slug, lang, page, entry, entries, comments, gallery
        )
        if gallery:
            scene_assets = f'''<link rel="stylesheet" href="{escape(relative(page, 'article-gallery.css'))}">
  <script src="{escape(relative(page, 'article-gallery.js'))}" defer></script>'''
        if entry[0].get('scene') == 'cad':
            scene_assets = f'''<link rel="stylesheet" href="{escape(relative(page, 'cad-demo.css'))}">
  <script src="{escape(relative(page, 'cad-demo.js'))}" defer></script>'''
    else:
        article, title, description, has_discussion, after = render_notes_index(page, lang, entries, galleries)
        index_assets = (
            f'<link rel="stylesheet" href="{escape(relative(page, "blog-index.css"))}">\n'
            f'  <script src="{escape(relative(page, "blog-index.js"))}" defer></script>'
        )
    guestbook_url = '#discussion' if has_discussion else relative(page, route(lang, 'guestbook'))
    guestbook_nav = ('评论' if lang == 'zh' else 'Comments') if slug else labels['guestbook_nav']
    if kind == 'recent':
        page_class = 'case-document recent-document'
        body_attributes = 'id="top"'
        reading_assets = f'''<link rel="stylesheet" href="{escape(relative(page, "recent.css"))}">
  <script src="{escape(relative(page, "recent-lut.js"))}" defer></script>'''
        discussion_nav = ''
        page_end = ''
    elif note_detail:
        page_class = 'case-document article-document'
        body_attributes = 'id="top"'
        reading_assets = f'<link rel="stylesheet" href="{escape(relative(page, "article-reading.css"))}">'
        discussion_nav = ''
        page_end = ''
    elif note_index:
        body_attributes = ''
        reading_assets = ''
        discussion_nav = f'<a href="{escape(guestbook_url)}">{guestbook_nav}</a>'
        page_end = ''
    else:
        body_attributes = 'data-reading-axis'
        reading_assets = f'''<link rel="stylesheet" href="{escape(relative(page, 'reading-rail.css'))}">
  <script src="{escape(relative(page, 'reading-rail.js'))}" defer></script>
  <link rel="stylesheet" href="{escape(relative(page, 'reading-axis.css'))}">
  <script src="{escape(relative(page, 'reading-axis.js'))}" defer></script>'''
        discussion_nav = f'<a href="{escape(guestbook_url)}">{guestbook_nav}</a>'
        page_end = f'''<div class="reading-rail" aria-hidden="true"></div>
  <footer class="slide case-slide case-footer" aria-label="{labels['contact']}">
    {after}
    <div class="case-foot-links">
      <a class="case-mark" href="{escape(home)}" aria-label="Hiko · {labels['home']}"><img class="brand-mark" src="{escape(relative(page, 'assets/hiko-logo.svg'))}" width="501" height="383" alt="">HIKO.</a>
      <a href="mailto:heyhikoyan@gmail.com">{labels['email']} ↗</a>
      <a href="https://github.com/Hikohikoyan">GitHub ↗</a>
    </div>
  </footer>
  <nav class="slide-dock" aria-label="{labels['slide_nav']}">
    <button type="button" data-slide-prev aria-label="{labels['previous_slide']}" hidden>↑</button>
    <output data-slide-count hidden></output>
    <button type="button" data-slide-next aria-label="{labels['next_slide']}" hidden>↓</button>
  </nav>'''
    return TEMPLATE.substitute(
        {**labels, 'notes': 'Blog' if lang == 'en' else '博客', 'page_class': page_class,
         'index_assets': index_assets, 'lang': LANGS[lang], 'alternate_lang': LANGS[other_lang], 'alternate': escape(alternate),
         'title': escape(title), 'description': escape(description), 'home_url': escape(home),
         'notes_url': escape(notes), 'work_url': relative(page, route(lang, 'work')),
         'discussion_nav': discussion_nav, 'body_attributes': body_attributes,
         'reading_assets': reading_assets, 'page_end': page_end,
         'discussion_assets': f'<link rel="stylesheet" href="{escape(relative(page, "issue-comments.css"))}">' if has_discussion else '',
         'css_url': escape(relative(page, 'case.css')),
         'pointer_css_url': escape(relative(page, 'ink-pointer.css')),
         'pointer_js_url': escape(relative(page, 'ink-pointer.js')),
         'slides_css_url': escape(relative(page, 'slides.css')),
         'favicon_url': escape(relative(page, 'assets/hiko-logo.svg')),
         'favicon_png_url': escape(relative(page, 'assets/favicon.png')),
         'anchors_url': escape(relative(page, 'anchors.js')),
         'body_content': article, 'scene_assets': scene_assets,
        }
    )


def render_work(page, lang):
    copy = tomllib.loads((CONTENT / f'work.{lang}.toml').read_text(encoding='utf-8'))
    template = Template((ROOT / 'templates/work.html').read_text(encoding='utf-8'))
    other = 'zh' if lang == 'en' else 'en'
    return template.substitute(
        lang=LANGS[lang], base=relative(page, '.'), other_lang=LANGS[other],
        other_url=relative(page, route(other, 'work').parent) + '/',
        **{key: escape(value) for key, value in copy.items()},
    ).encode('utf-8')


def legacy_services(page, lang, base):
    project = route(lang, 'work', 'breakwater')
    url = relative(page, project.parent) + '/'
    return f'''<!doctype html>
<html lang="{LANGS[lang]}"><head>
  <meta charset="utf-8">
  <title>Breakwater · Hiko</title>
  <link rel="canonical" href="{escape(public_url(base, project))}">
  <script>location.replace("{url}" + (location.protocol === "file:" ? "index.html" : "") + location.search + location.hash)</script>
  <meta http-equiv="refresh" content="0; url={url}">
</head><body><a href="{url}">Breakwater · Hiko</a></body></html>'''.encode('utf-8')


def render_breakwater(page, lang):
    copy = tomllib.loads((CONTENT / f'services.{lang}.toml').read_text(encoding='utf-8'))
    template = Template((ROOT / 'templates/services.html').read_text(encoding='utf-8'))
    other = 'zh' if lang == 'en' else 'en'
    base = relative(page, '.')
    return template.substitute(
        lang=LANGS[lang], base=base, assets=f'{base}/assets/breakwater',
        other_lang=LANGS[other], other_url=relative(page, route(other, 'work', 'breakwater').parent) + '/',
        **{key: escape(value) for key, value in copy.items()},
    ).encode('utf-8')


def build():
    entries = read_content()
    career = read_career()
    recent = read_recent(entries)
    galleries, figures = read_galleries(
        (CONTENT / 'note-gallery.toml', TECHNICAL_BLOG.parent / 'gallery.toml',
         *sorted(TECHNICAL_BLOG.parent.glob('gallery-github-*.toml'))),
        set(entries['notes', 'en']), SOURCE,
    )
    base = public_base()
    comments_config = tomllib.loads((CONTENT / 'comments.toml').read_text(encoding='utf-8'))
    repo = os.environ.get('HIKO_ISSUES_REPO', comments_config.get('repo') or os.environ.get('GITHUB_REPOSITORY', '')).strip()
    if repo and (not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}', repo)
                 or repo.split('/')[1] in ('.', '..')):
        raise ValueError('GitHub Issues repository must be in owner/repo format')
    comments = {'base': base, 'repo': repo}
    outputs = {PurePosixPath('.nojekyll'): b'', **SAMPLE_SOURCES, **figures}
    outputs[PurePosixPath('assets/cad-clearance-example.json')] = (
        json.dumps({'example': 'Illustrative orthographic clearance check', **CAD_SAMPLE}, indent=2) + '\n'
    ).encode('utf-8')
    for path in SOURCE.rglob('*'):
        relative_source = path.relative_to(SOURCE)
        if (path.is_file() and relative_source.as_posix() not in ARCHIVED_HOME_FILES
                and not any(part.startswith('.') for part in relative_source.parts)
                and path.suffix.lower() not in {'.bak', '.orig', '.swp', '.tmp'} and not path.name.endswith('~')):
            outputs[PurePosixPath(relative_source.as_posix())] = path
    for lang in LANGS:
        home = route(lang)
        thought_feed = build_feed(CONTENT, SOURCE, entries['notes', lang], lang)
        outputs[PurePosixPath(f'api/thoughts.{lang}.json')] = feed_json(thought_feed)
        outputs[PurePosixPath(f'api/thoughts.{lang}.js')] = feed_script(thought_feed)
        outputs[home] = render_wall(home, lang, entries, career[lang], thought_feed, recent).encode('utf-8')
        work = route(lang, 'work')
        outputs[work] = render_work(work, lang)
        project = route(lang, 'work', 'breakwater')
        outputs[project] = render_breakwater(project, lang)
        recent_page = route(lang, 'recent')
        outputs[recent_page] = render_page(recent_page, 'recent', None, lang, entries, comments, recent=recent).encode('utf-8')
        for name in ('profile', 'career', 'camera', 'rendering', 'guestbook'):
            page = route(lang, name)
            outputs[page] = render_page(page, name, None, lang, entries, comments, career[lang]).encode('utf-8')
        for kind in ('work', 'notes'):
            slugs = list(entries[kind, lang])
            if kind == 'notes':
                slugs.append(None)
            for slug in slugs:
                page = route(lang, kind, *([slug] if slug else []))
                edition = galleries[lang] if kind == 'notes' else None
                outputs[page] = render_page(page, kind, slug, lang, entries, comments, galleries=edition).encode('utf-8')

    for name in ('notes.js', 'guestbook.js', 'guestbook.css'):
        outputs.pop(PurePosixPath(name), None)
    pages = sorted(page for page in outputs if page.suffix == '.html')
    page_set = set(pages)
    for page in pages:
        payload = outputs[page]
        markup = payload.read_text(encoding='utf-8') if isinstance(payload, Path) else payload.decode('utf-8')
        outputs[page] = add_public_metadata(markup, page, page_set, outputs, base)
    for lang in LANGS:
        legacy = route(lang, 'services')
        outputs[legacy] = legacy_services(legacy, lang, base)
    for name in ('About Me.html', 'tag/About Me.html'):
        legacy = PurePosixPath(name)
        outputs[legacy] = legacy_profile_page(legacy, base)
    outputs[PurePosixPath('sitemap.xml')] = sitemap(base, pages)
    outputs[PurePosixPath('robots.txt')] = (
        f'User-agent: *\nAllow: {urlsplit(base).path}/\nSitemap: {base}/sitemap.xml\n'.encode('utf-8')
    )

    previous = json.loads(MANIFEST.read_text(encoding='utf-8')) if MANIFEST.exists() else []
    files = {path.as_posix() for path in outputs}
    output_root = OUTPUT.resolve()
    if output_root != ROOT / 'site':
        raise ValueError('Expected site/ to be a real directory next to build.py')
    for name, payload in outputs.items():
        target = OUTPUT / name
        if not target.resolve().is_relative_to(output_root):
            raise ValueError(f'Output points outside site/: {name}')
        target.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(payload, Path):
            shutil.copyfile(payload, target)
        else:
            target.write_bytes(payload)
    for stale in set(previous) - files:
        target = OUTPUT / stale
        if target.resolve().is_relative_to(output_root) and target.is_file():
            target.unlink()
    MANIFEST.write_text(json.dumps(sorted(files), indent=2) + '\n', encoding='utf-8')
    print(f'Built {len(outputs)} files in {OUTPUT}')
    return files


def package(files):
    destination = ROOT / 'hiko-portfolio-v2-pages.zip'
    with TemporaryDirectory(dir=ROOT) as staging:
        archive = Path(staging) / destination.name
        with ZipFile(archive, 'w', compression=ZIP_DEFLATED) as release:
            for name in sorted(files):
                release.write(OUTPUT / name, arcname=name)
        archive.replace(destination)
    print(f'Packaged {destination}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--zip', action='store_true', help='Package the generated site for upload.')
    options = parser.parse_args()
    generated_files = build()
    if options.zip:
        package(generated_files)
