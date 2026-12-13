"""Re-render the local film with Python Playwright, Chromium and FFmpeg.
Run from hochwald/ with a local server for the source directory on 8282.
"""
import base64
import shutil
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

FPS = 24
VIDEO = Path('media/waldhaus.mp4')
POSTER = Path('assets/stock/waldhaus-film.webp')


def shot(t):
    # The last crane shot returns to the first camera transform for looping.
    sequence = int(t / 6) % 3
    u = t / 6 % 1
    if sequence == 0:
        return dict(angle=-.205-.379*u, elevation=7.1-u*4.3, distance=26.4-5.8*u,
                    aim=3.12+u*.36, shift=.186, night=.69+u*.31)
    if sequence == 1:
        return dict(angle=-.72+u*.42, elevation=2.1-u*.95, distance=12.4-u*2.35,
                    aim=2.42-u*.66, shift=.217, night=1)
    return dict(angle=-.63+.425*u, elevation=1.27+u*5.83, distance=19.75+u*6.65,
                aim=3.66-.54*u, shift=.186, night=1-u*.31)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_page()
    page.route('**/studio', lambda r: r.fulfill(
        content_type='text/html',
        body='<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.js"}}</script>'))
    page.goto('http://127.0.0.1:8282/studio')
    page.evaluate("""async()=>{
        const T = await import('three');
        const { createLandscape } = await import('./assets/js/landscape.js');
        const renderer = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
        renderer.setSize(1600,900);
        const film = createLandscape(true);
        window.render = pose => {
          film(renderer,{aspect:16/9,...pose});
          return renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1];
        }
    }""")
    # Gentle diffusion of highlights and edge falloff in the film only.
    filters = ('split=2[base][soft];[soft]scale=400:225,gblur=sigma=6,'
               'scale=1600:900[blur];[base][blur]blend=all_mode=screen:all_opacity=0.25,'
               'eq=contrast=1.08:saturation=1.12,vignette=angle=PI/6,format=yuv420p,'
               "lutyuv=u='val-15':v='val-15',eq=saturation=1.2,scale=1440:810:flags=lanczos")
    with subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-framerate',
                           str(FPS), '-vcodec', 'mjpeg', '-i', '-', '-filter_complex', filters,
                           '-c:v', 'libx264', '-threads', '3', '-preset', 'medium', '-crf', '24', '-maxrate', '2900k', '-bufsize', '5800k',
                           '-movflags', '+faststart', str(VIDEO)], stdin=subprocess.PIPE) as encoder:
        for i in range(18*FPS):
            encoder.stdin.write(base64.b64decode(page.evaluate('pose=>render(pose)',shot(i/FPS))))
            if not i % FPS:
                print(i//FPS, 's', flush=True)
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError('Film encoding failed')
    browser.close()
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '2', '-i', str(VIDEO),
                '-frames:v', '1', '-quality', '90', str(POSTER)], check=True)
