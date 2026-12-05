"""Extract public thought-card excerpts and expose the same feed at build or run time."""

import argparse
import json
import re
import tomllib
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit

from markdown_it import MarkdownIt


PARSER = MarkdownIt('commonmark', {'html': False}).enable('table')
FEED_PATH = re.compile(r'/api/thoughts\.(en|zh)\.(json|js)')
BATCH_SIZE = 4


def inline_text(token):
    return ''.join(
        child.content if child.type in ('text', 'code_inline') else ' '
        for child in token.children or ()
        if child.type in ('text', 'code_inline', 'softbreak', 'hardbreak')
    ).strip()


def read_excerpt(body, item, lang):
    """Select an exact public paragraph and retain its source text, minus inline markup."""
    wanted = item[f'section_{lang}']
    end = item[f'end_{lang}']
    section = ''
    matches = []
    tokens = PARSER.parse(body)
    for index, token in enumerate(tokens):
        if token.type == 'heading_open' and token.level == 0:
            section = inline_text(tokens[index + 1])
        if token.type == 'paragraph_open' and token.level == 0 and section == wanted:
            content = inline_text(tokens[index + 1])
            if content.count(end) == 1:
                matches.append(content[:content.index(end) + len(end)])
    if len(matches) != 1 or not 20 <= len(matches[0]) <= (180 if lang == 'zh' else 400):
        raise ValueError(f'Missing, ambiguous or out-of-range thought excerpt in {item["note"]}.{lang}: {wanted}')
    return matches[0]


def build_feed(content, source, notes, lang):
    catalog = tomllib.loads((content / 'thoughts.toml').read_text(encoding='utf-8'))['card']
    cards = []
    seen = set()
    for item in catalog:
        slug = item['note']
        if slug in seen or slug not in notes or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug):
            raise ValueError(f'Duplicate or unknown thought note: {slug}')
        seen.add(slug)
        image = PurePosixPath(item['image'])
        if image.parts[0:1] != ('assets',) or '..' in image.parts or not (source / image).is_file():
            raise ValueError(f'Unknown thought image: {image}')
        width = item['width']
        height = item['height']
        if any(type(n) is not int or n < 1 for n in (width, height)):
            raise ValueError(f'Invalid thought image dimensions: {image}')
        metadata, body = notes[slug]
        excerpt = read_excerpt(body, item, lang)
        quote = item.get('original_zh') if lang == 'zh' else None
        note = ('zh/' if lang == 'zh' else '') + f'notes/{slug}/index.html'
        cards.append({
            'id': slug,
            'title': metadata['title'],
            'date': str(metadata.get('date', '')),
            'excerpt': quote or excerpt,
            'kind': 'original-note' if quote else 'article-excerpt',
            'source': item['original_source'] if quote else item[f'section_{lang}'],
            'url': note,
            'image': {'path': image.as_posix(), 'width': width, 'height': height,
                      'alt': item[f'alt_{lang}'], 'credit': item[f'credit_{lang}']},
        })
    if len(cards) < BATCH_SIZE * 2:
        raise ValueError(f'Thoughts require at least {BATCH_SIZE * 2} approved cards')
    revision = sha256(feed_json(cards)).hexdigest()[:16]
    return {'version': revision, 'language': lang, 'batchSize': BATCH_SIZE, 'cards': cards}


def feed_json(feed):
    return (json.dumps(feed, ensure_ascii=False, separators=(',', ':')) + '\n').encode('utf-8')


def feed_script(feed):
    return b'window.HIKO_THOUGHTS = ' + feed_json(feed).rstrip().replace(b'<', b'\\u003c') + b';\n'


def serve(host, port):
    from build import CONTENT, SOURCE, read_content

    class ThoughtFeedHandler(BaseHTTPRequestHandler):
        def send_feed(self, head=False):
            match = FEED_PATH.fullmatch(urlsplit(self.path).path)
            if not match:
                self.send_error(404)
                return
            lang, extension = match.groups()
            try:
                feed = build_feed(CONTENT, SOURCE, read_content()['notes', lang], lang)
            except (ValueError, KeyError, OSError):
                self.log_error('Unable to read the public thought-card sources')
                self.send_error(503, 'Thought feed unavailable')
                return
            payload = feed_json(feed) if extension == 'json' else feed_script(feed)
            self.send_response(200)
            self.send_header('Content-Type', ('application/json' if extension == 'json'
                                              else 'text/javascript') + '; charset=utf-8')
            self.send_header('Content-Length', str(len(payload)))
            self.send_header('Cache-Control', 'no-cache')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.end_headers()
            if not head:
                self.wfile.write(payload)

        def do_GET(self):
            self.send_feed()

        def do_HEAD(self):
            self.send_feed(head=True)

    with ThreadingHTTPServer((host, port), ThoughtFeedHandler) as server:
        print(f'Thought feed listening at http://{host}:{server.server_port}/api/thoughts.zh.json', flush=True)
        server.serve_forever()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=8768)
    args = parser.parse_args()
    serve(args.host, args.port)

