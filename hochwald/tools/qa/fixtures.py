"""Intercept only the files needed by a local rendering fixture. No project server."""
from pathlib import Path
from urllib.parse import urlparse
import os

ROOT=Path(__file__).resolve().parents[2]
ORIGIN='http://127.0.0.1:3100/'
CHROME=os.getenv('CHROMIUM','/usr/bin/chromium')

def fixtures(page):
    def request(route):
        if not route.request.url.startswith(ORIGIN):return route.abort()
        name=urlparse(route.request.url).path[1:]
        if name=='_quellen/studio_small_09_1k.hdr':
            if not (ROOT/name).is_file():name='assets/models/studio.hdr'
        elif not (name in ('tools/qa/cycle.html','tools/qa/model.html')
                  or name.startswith(('assets/','_work/env/node_modules/three/'))):
            return route.abort()
        path=(ROOT/name).resolve()
        if not path.is_relative_to(ROOT) or not path.is_file() or '..'in Path(name).parts:return route.abort()
        route.fulfill(path=path)
    page.route('**/*',request)
