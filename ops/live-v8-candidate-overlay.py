#!/usr/bin/env python3
"""Abibitumi Software v8: narrowly scoped private-candidate catalogue overlay.

The deployed v8 is multipage; the repository dist is the older v7 and MUST NOT
be uploaded over v8. Retrieve the actual v8 origin files from the authorized
hosting panel or existing deploy runner. This tool never modifies source or
production and does not deploy, change assets, activate purchases or enable
downloads. No GitHub Actions needed.

Usage:
  python3 ops/live-v8-candidate-overlay.py --source-dir /local/snapshot \
    --output-dir /local/candidate-overlay --backup-dir /local/rollback

Upload ONLY the four files in candidate-overlay using the existing authorized
deployment mechanism; retain rollback outside the public webroot. Check the
origin file hashes against manifest.json before deploying. Verify the signed-out
homepage, catalogue, CRM and Photos details, mobile view, existing links, pricing
and closed checkout/download gates. If a check fails, restore the four originals
from rollback, then recheck. Do not upload manifest.json or this script.
"""
import argparse
import hashlib
import json
from pathlib import Path
from html.parser import HTMLParser

MARKER = 'Private release candidates'
HOME = 'index.html'
CATALOGUE = 'catalogue/index.html'
CRM = 'products/crm/index.html'
PHOTOS = 'products/community/index.html'
FILES = (HOME, CATALOGUE, CRM, PHOTOS)
OPEN = '<section class="section shell reveal"><div class="section-head"><div><span class="eyebrow">IN DEVELOPMENT</span><h2>Coming soon</h2></div></div><div class="upcoming-grid">'
EVENT = '<article class="upcoming-card"><img class="upcoming-illustration" src="/assets/workflows/events.svg" alt="Workflow illustration: event calendar, RSVP and tickets, and check-in." width="900" height="510" loading="lazy" decoding="async"><span class="pill pending">Release acceptance pending</span><h3>EventCurrent</h3><p>Commercial availability is not yet confirmed. No pricing, purchase or download is offered.</p></article>'
AGOO = '<article class="upcoming-card"><img class="upcoming-illustration" src="/assets/workflows/agoo.svg" alt="Workflow illustration: map audiences, discover reach, review plan. Live advertising execution is disabled." width="900" height="510" loading="lazy" decoding="async"><span class="pill pending">Preview acceptance pending</span><h3>Agoo</h3><p>Preview and live-service acceptance are still pending. No pricing, purchase or download is offered.</p></article>'
CLOSE = '</div></section>'
BASE_SECTION = OPEN + EVENT + AGOO + CLOSE
EVENT_IMAGE = EVENT[EVENT.index('<img'):EVENT.index('<span')]
CANDIDATES = (
    ('BuddyBoss Platform Core', 'RC6', 'Full platform core package for private acceptance. Complete PRO/theme parity and native platform acceptance remain pending.'),
    ('Abibitumi LMS', 'm7.2', 'Installable learning-management package for internal acceptance. Native platform acceptance remains pending.'),
    ('Abibitumi CRM Campaigns', '0.18.0', 'Installable CRM package. Internal acceptance remains pending; the previously listed stable package is unchanged.'),
    ('BuddyBoss Google Photos Importer', 'RC3', 'Installable importer package. Internal acceptance remains pending; the previously listed stable package is unchanged.'),
    ('EventCurrent Core', 'RC16', 'Core events package for internal acceptance. Native platform and commercial acceptance remain pending.'),
    ('EventCurrent Premium', 'RC8', 'Premium events package for internal acceptance. Native platform and commercial acceptance remain pending.'),
)

def candidate_section():
    start = ('<section class="section shell reveal"><div class="section-head"><div>'
             '<span class="eyebrow">INTERNAL ACCEPTANCE</span><h2>' + MARKER + '</h2>'
             '<p>Six installable packages are built for private acceptance. None is generally '
             'available. No new pricing, purchases or customer downloads are offered.</p>'
             '</div></div><div class="upcoming-grid">')
    cards = ''.join('<article class="upcoming-card">'
                    + (EVENT_IMAGE if title == 'EventCurrent Core' else '')
                    + '<span class="pill pending">Private candidate · ' + version + '</span>'
                    + '<h3>' + title + '</h3><p>' + description + '</p></article>'
                    for title, version, description in CANDIDATES)
    return start + cards + CLOSE + OPEN + AGOO + CLOSE

def replace_once(page, old, new):
    if page.count(old) != 1:
        raise ValueError('Baseline changed or ambiguous: ' + old[:100])
    return page.replace(old, new, 1)

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.buttons = []
        self.scripts = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'a':
            self.links.append(attrs)
        elif tag == 'button':
            self.buttons.append(attrs)
        elif tag == 'script':
            self.scripts.append(attrs)

def controls(page):
    parser = Links()
    parser.feed(page)
    return parser.links, parser.buttons, parser.scripts

def transform(path, html):
    if MARKER in html or '<dt>Private release candidate</dt>' in html:
        raise ValueError('Already patched: ' + path)
    before = controls(html)
    old = html
    if path in (HOME, CATALOGUE):
        html = replace_once(html, BASE_SECTION, candidate_section())
        if path == HOME:
            html = replace_once(html,
                '<p class="hero-meta"><strong>4</strong> versioned releases · <strong>12</strong> planned support plans</p>',
                '<p class="hero-meta"><strong>4</strong> versioned releases · <strong>12</strong> planned support plans · <strong>6</strong> private candidates</p>')
        else:
            html = replace_once(html,
                'Browse all four versioned releases, compare features and preview planned support fees.',
                'Browse all four versioned releases, compare features and preview planned support fees. Six private release candidates are listed separately below.')
    elif path in (CRM, PHOTOS):
        stable, candidate = ('0.14.0','0.18.0') if path == CRM else ('1.3.0','RC3')
        if html.count('<dt>Version</dt><dd>' + stable + '</dd>') != 1:
            raise ValueError('Stable release baseline changed: ' + path)
        anchor = '<dt>Source availability</dt><dd>Public source access not listed</dd>'
        new = anchor + '<dt>Private release candidate</dt><dd>' + candidate + ' — internal acceptance pending; not a customer release.</dd>'
        html = replace_once(html, anchor, new)
    else:
        raise ValueError('Unexpected route: ' + path)
    if html == old or before != controls(html):
        raise ValueError('Controls, scripts or links changed: ' + path)
    return html

def digest(data):
    return hashlib.sha256(data).hexdigest()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('source-dir','output-dir','backup-dir'):
        parser.add_argument('--' + arg, type=Path, required=True)
    args = parser.parse_args()
    source, output, backup = (p.resolve() for p in
                              (args.source_dir, args.output_dir, args.backup_dir))
    if any(x == y or x in y.parents or y in x.parents
           for x,y in ((source,output),(source,backup),(output,backup))):
        raise ValueError('Use distinct, non-nested local directories.')
    if output.exists() or backup.exists():
        raise ValueError('Output and backup must be new paths.')
    snapshots = {}
    for path in FILES:
        data = (source / path).read_bytes()
        html = data.decode('utf-8')
        # CDN response bytes are not origin sources. Never upload injected code.
        if '/cdn-cgi/scripts/' in html or 'cf-beacon' in html:
            raise ValueError('Use actual origin files, not a CDN response: ' + path)
        modified = transform(path, html).encode('utf-8')
        snapshots[path] = (data, modified)
    manifest = {}
    for path, (original, modified) in snapshots.items():
        for directory, data in ((output,modified),(backup,original)):
            target = directory / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        manifest[path] = {'original_sha256': digest(original), 'overlay_sha256': digest(modified)}
    (backup/'manifest.json').write_text(json.dumps(manifest, indent=2)+'\n', encoding='utf-8')
    print(json.dumps(manifest, indent=2))

if __name__ == '__main__':
    main()
