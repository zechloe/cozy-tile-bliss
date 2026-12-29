"""Plays the game on a test phone with real taps, swipes and buttons, and leaves and reopens it in every way a phone can."""
import base64, io, json, re, subprocess, sys, time, urllib.request
import websocket
from PIL import Image

PKG = 'app.tilegame'
APK = 'app/build/outputs/apk/debug/app-debug.apk'
failed = []


def adb(*a, raw=False):
    r = subprocess.run(['adb', *a], capture_output=True, timeout=240)
    return r.stdout if raw else r.stdout.decode(errors='replace')


def check(name, ok, extra=''):
    print(('ok   ' if ok else 'FAIL ') + name, '' if ok else extra, flush=True)
    if not ok:
        failed.append(f'{name} {extra}')


class Page:
    def __init__(self):
        for _ in range(60):
            m = re.findall(r'webview_devtools_remote_\d+', adb('shell', 'cat', '/proc/net/unix'))
            pid = adb('shell', 'pidof', PKG).strip()
            m = [x for x in m if x.endswith('_' + pid)] if pid else []
            if m:
                adb('forward', 'tcp:9222', 'localabstract:' + m[0])
                try:
                    pages = json.load(urllib.request.urlopen('http://127.0.0.1:9222/json', timeout=10))
                    self.ws = websocket.create_connection(pages[0]['webSocketDebuggerUrl'], timeout=150, suppress_origin=True)
                    self.n = 0
                    for _ in range(40):
                        globals()['PAGE'] = self
                        if self('typeof UI === "object" && !document.querySelector("#splash")'):
                            return
                        time.sleep(1)
                except Exception as e:
                    print('waiting:', str(e)[:200])
            time.sleep(2)
        sys.exit('The game never appeared')

    def __call__(self, js):
        self.n += 1
        self.ws.send(json.dumps({'id': self.n, 'method': 'Runtime.evaluate', 'params': {'expression': js, 'returnByValue': True, 'awaitPromise': True}}))
        while True:
            r = json.loads(self.ws.recv())
            if r.get('id') == self.n:
                if 'exceptionDetails' in r['result']:
                    raise RuntimeError(r['result']['exceptionDetails'].get('exception', {}).get('description'))
                return r['result']['result'].get('value')


def until(p, js, seconds=12):
    """Test phones are slow: gives something time to become true."""
    for _ in range(seconds * 4):
        if p(js):
            return True
        time.sleep(.25)
    return False


def launch():
    adb('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity')
    time.sleep(3)
    return Page()


def key(k):
    adb('shell', 'input', 'keyevent', k)


def front():
    return ' '.join(l for l in adb('shell', 'dumpsys', 'activity', 'activities').splitlines() if 'ResumedActivity' in l)


def shot(name):
    im = Image.open(io.BytesIO(adb('exec-out', 'screencap', '-p', raw=True))).convert('RGB')
    im.thumbnail((300, 700))
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=50)
    print('SHOT', name, base64.b64encode(b.getvalue()).decode(), flush=True)


def tap(p, x, y):
    d = p('devicePixelRatio')
    adb('shell', 'input', 'tap', str(int(x * d)), str(int(y * d)))


def press(p, sel):
    """Presses a button once it is there and has stopped moving."""
    js = f'(()=>{{const e=[...document.querySelectorAll({json.dumps(sel)})].pop();if(!e)return 0;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,q=document.elementFromPoint(x,y);return q&&(e.contains(q)||q.contains(e))?[x,y]:0}})()'
    last = None
    for _ in range(50):
        r = p(js)
        if r and r == last:
            tap(p, *r)
            time.sleep(1.5)
            return
        last = r
        time.sleep(.35)
    check('button ' + sel, False)


def swipe(p, x0, x1, y):
    d = p('devicePixelRatio')
    adb('shell', 'input', 'swipe', str(int(x0 * d)), str(int(y * d)), str(int(x1 * d)), str(int(y * d)), '220')
    time.sleep(1)


def title(name):
    return until(PAGE, H + '.includes(' + json.dumps(name) + ')') if name else until(PAGE, "!document.querySelector('#cards').children.length")


def seen(p):
    """How much of the screen is white tile face, in percent."""
    im = Image.open(io.BytesIO(adb('exec-out', 'screencap', '-p', raw=True))).convert('RGB').resize((180, 400))
    d = list(im.getdata())
    return round(100 * sum(min(x) > 228 for x in d) / len(d), 1)


H = "(document.querySelector('#cards h2')||{textContent:''}).textContent"
MOVE = """(()=>{const g=Game.g;if(!g||g.done||g.over)return 0;const T=g.tiles,p=Rules.way(T,g.on,T.map(t=>t.d),g.mode,g.tray.map(i=>T[i].d),80,1,g.sp);if(!p||!p.length)return 0;const x=Game.place(T[p[0]]);return[x.cx,x.cy]})()"""
SEEN = "UI.D.seen={pairs:1,threes:1,threesC:1,down:1,goal:1,tea:1,myst:1,kit:1,box:1,rest:1,grav:1,lane:1,duo:1}"

def trouble(kind, e, tb):
    import traceback
    traceback.print_exception(kind, e, tb)
    try: shot('99-trouble')
    except Exception: pass
    l = [x for x in adb('logcat', '-d').splitlines() if re.search(r'TileGame|chromium|ANR|FATAL|AndroidRuntime|lowmemory|Killing', x)]
    print('\n'.join(l[-60:]))



INFO = """(()=>{const c=document.querySelector('#c'),g=c.getContext('webgl2');const r=c.getBoundingClientRect();return JSON.stringify({lost:g&&g.isContextLost(),err:g&&g.getError(),size:[c.width,c.height],css:[r.width,r.height],dpr:devicePixelRatio,inner:[innerWidth,innerHeight],ok:Board.ok,home:Game.atHome,op:getComputedStyle(c).opacity,z:getComputedStyle(c).zIndex,attr:g&&g.getContextAttributes(),ren:g&&g.getParameter(g.RENDERER)})})()"""
PIX = """new Promise(ok=>{const c=document.querySelector('#c'),g=c.getContext('webgl2');Game.kick();const d=Board.draw;Board.draw=(...a)=>{const r=d.apply(Board,a);Board.draw=d;const W=c.width,H=c.height,b=new Uint8Array(W*H*4);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,b);let n=0,q=0;for(let i=3;i<b.length;i+=40){q++;if(b[i]>200)n++}ok(JSON.stringify({tilesArg:a[0].length,filled:Math.round(1000*n/q)/10,err:g.getError(),fb:g.checkFramebufferStatus(g.FRAMEBUFFER)}));return r};setTimeout(()=>ok('no frame was drawn'),6000)})"""
adb('install', '-r', '-g', APK)
adb('shell', 'wm', 'size', '720x1600'); adb('shell', 'wm', 'density', '280')
adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed')
adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1')
time.sleep(25)
adb('shell', 'cmd', 'overlay', 'enable', 'com.android.internal.display.cutout.emulation.hole'); time.sleep(4)
adb('logcat', '-c')
bad = 0
for k in range(14):
    adb('shell', 'pm', 'clear', PKG)
    p = launch(); time.sleep(5)
    w = seen(p); print('RUN', k, 'white', w, p(INFO), flush=True)
    if w < 5:
        bad += 1
        shot(f'bad-{k}')
        print('  pixels', p(PIX)); print('  after a drawn frame', seen(p))
        p("dispatchEvent(new Event('resize'))"); time.sleep(2); print('  after resize', seen(p))
        p("document.querySelector('#c').style.display='none'"); time.sleep(1); p("document.querySelector('#c').style.display=''"); time.sleep(1); p('Game.kick()'); time.sleep(1); print('  after hide and show', seen(p))
        p("UI.D.seen={pairs:1};UI.play('pairs',5,{fresh:1})"); time.sleep(4); print('  in a level', seen(p), p(PIX))
        key('HOME'); time.sleep(2); adb('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity'); time.sleep(3); print('  after leaving and coming back', seen(p), p(INFO))
        p("(()=>{const c=document.querySelector('#c');c.width=c.width-2;Board.resize(innerWidth,innerHeight);Game.kick()})()"); time.sleep(2); print('  after a new size', seen(p))
        l = [x for x in adb('logcat', '-d').splitlines() if re.search(r'chromium|TileGame|GL|gralloc|Surface', x) and PKG in x or 'ERROR' in x and 'chromium' in x]
        print('\n'.join('  ' + x for x in l[-25:]))
        adb('logcat', '-c')
print('::error title=Tiles missing::%d of 14' % bad)
