"""Validate the blog's source artwork and render bilingual explanatory figures."""

import re
import tomllib
from html import escape
from pathlib import PurePosixPath
from textwrap import wrap
from unicodedata import east_asian_width


def read_galleries(paths, note_slugs, source):
    galleries = {}
    for path in paths:
        edition = tomllib.loads(path.read_text(encoding='utf-8'))
        if overlap := galleries.keys() & edition.keys():
            raise ValueError(f'Duplicate article galleries: {", ".join(sorted(overlap))}')
        galleries.update(edition)
    if galleries.keys() != note_slugs:
        missing = sorted(note_slugs - galleries.keys())
        unknown = sorted(galleries.keys() - note_slugs)
        raise ValueError(f'Article gallery mismatch: missing {missing}, unknown {unknown}')

    generated = {}
    pictures = {'en': {}, 'zh': {}}
    for slug, slides in galleries.items():
        if len(slides) < 3:
            raise ValueError(f'At least three gallery images are required for {slug}')
        seen = set()
        for lang in pictures:
            pictures[lang][slug] = []
        for index, slide in enumerate(slides, 1):
            original = slide.get('path')
            if original:
                path = PurePosixPath(original.lstrip('/'))
                if (not original.startswith('/assets/') or '..' in path.parts
                        or path.suffix.lower() not in {'.avif', '.jpg', '.jpeg', '.png', '.svg', '.webp'}
                        or not (source / path).is_file()):
                    raise ValueError(f'Invalid gallery image for {slug}: {original}')
                key = path
            else:
                layout = slide.get('layout', 'flow')
                nodes = [slide[f'nodes_{lang}'] for lang in pictures]
                if (layout not in ('flow', 'compare') or len(nodes[0]) != len(nodes[1])
                        or not 2 <= len(nodes[0]) <= 4 or not all(label.strip() for row in nodes for label in row)):
                    raise ValueError(f'Invalid bilingual diagram for {slug}, image {index}')
                key = tuple(nodes[0])
            if key in seen:
                raise ValueError(f'Duplicate gallery image for {slug}, image {index}')
            seen.add(key)
            for lang in pictures:
                caption = slide[lang].strip()
                if not caption:
                    raise ValueError(f'Missing {lang} gallery caption for {slug}, image {index}')
                alt = caption
                dimensions = ''
                if not original:
                    path = PurePosixPath('assets/article-figures') / slug / f'{lang}-{index}.svg'
                    labels = slide[f'nodes_{lang}']
                    separator = ' → ' if layout == 'flow' else ' · '
                    alt = separator.join(labels)
                    generated[path] = diagram(caption, labels, layout).encode('utf-8')
                    dimensions = ' width="960" height="540"'
                pictures[lang][slug].append((path, alt, caption, dimensions))
    return pictures, generated


def word_lines(value, columns):
    if value.isascii():
        return wrap(value, width=columns, break_long_words=False, break_on_hyphens=False)
    # Preserve Latin terms and break between Chinese characters when space is tight.
    lines = []
    line = ''
    width = 0
    for token in re.findall(r'[A-Za-z0-9_#./+-]+|.', value):
        size = sum(2 if east_asian_width(char) in ('W', 'F') else 1 for char in token)
        if line and width + size > columns:
            lines.append(line.rstrip())
            line = ''
            width = 0
        if line or not token.isspace():
            line += token
            width += size
    return [*lines, line.rstrip()]


def diagram(title, labels, layout):
    if layout == 'flow':
        gap = 28
        height = min(145, (400 - gap * (len(labels) - 1)) // len(labels))
        y = (540 - len(labels) * height - (len(labels) - 1) * gap) // 2
        positions = [(130, y + step * (height + gap), 700, height) for step in range(len(labels))]
    else:
        height = 175
        top = 88 if len(labels) > 2 else (540 - height) // 2
        positions = [(46 + step % 2 * 444, top + step // 2 * 188, 424, height) for step in range(len(labels))]
        if len(labels) == 3:
            positions[-1] = (268, top + 188, 424, height)

    panels = []
    for index, ((x, y, width, height), label) in enumerate(zip(positions, labels, strict=True)):
        accent = ('#b5ece4', '#d1dcf2', '#d7d3f1', '#e1dfa9')[index]
        if layout == 'flow':
            text_x = x + 115
            lines = word_lines(label, 34)
            indicator = (
                f'<rect x="{x + 20}" y="{y + height / 2 - 20}" width="54" height="40" rx="5" '
                f'fill="#10191f" stroke="{accent}" stroke-opacity=".56"/>'
                f'<text x="{x + 47}" y="{y + height / 2 + 7}" text-anchor="middle" '
                f'font-family="monospace" font-size="22" fill="{accent}">{index + 1:02d}</text>'
            )
            if index:
                panels.append(f'<path d="M480 {y - 24}v17m-6-7 6 7 6-7" fill="none" stroke="{accent}" stroke-width="2"/>')
        else:
            text_x = x + 26
            lines = word_lines(label, 21)
            indicator = f'<path d="M{x + 26} {y + 26}h38" stroke="{accent}" stroke-width="4"/>'
        size = min(30, int((height - 14) / (len(lines) * 1.2)))
        line_height = size * 1.16
        text_y = y + height / 2 + (size - (len(lines) - 1) * line_height) / 2
        text = ''.join(
            f'<tspan x="{text_x}" y="{text_y + row * line_height:.1f}">{escape(line)}</tspan>'
            for row, line in enumerate(lines)
        )
        panels.append(
            f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="9" fill="url(#panel)" '
            f'stroke="{accent}" stroke-opacity=".42"/>'
            f'{indicator}<text font-size="{size}" fill="#e9f3f4">{text}</text>'
        )

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">
<title>{escape(title)}</title>
<defs>
  <radialGradient id="surface" cx=".5" cy=".35" r=".78"><stop stop-color="#23353e"/><stop offset="1" stop-color="#0a1216"/></radialGradient>
  <linearGradient id="panel" x2="0" y2="1"><stop stop-color="#263740"/><stop offset="1" stop-color="#142229"/></linearGradient>
  <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
    <path d="M24 0H0V24" fill="none" stroke="#abc0ca" stroke-opacity=".13"/>
  </pattern>
</defs>
<path d="M0 0h960v540H0z" fill="url(#surface)"/>
<path d="M0 0h960v540H0z" fill="url(#grid)"/>
<path d="M24 58V24h34m844 0h34v34m0 424v34h-34m-844 0H24v-34" fill="none" stroke="#cbdadb" opacity=".37"/>
<g font-family="system-ui,'Microsoft YaHei','Noto Sans CJK SC',sans-serif">{"".join(panels)}</g>
</svg>'''
