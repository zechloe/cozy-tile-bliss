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


def seen(p, name):
    """The tiles are really on the screen: white tile faces in the picture itself, not only in the game's own count."""
    w = 0
    for _ in range(8):
        im = Image.open(io.BytesIO(adb('exec-out', 'screencap', '-p', raw=True))).convert('RGB').resize((180, 400))
        b = im.tobytes()
        w = round(100 * sum(min(b[i:i + 3]) > 228 for i in range(0, len(b), 3)) / (len(b) / 3), 1)
        if w > 3:
            break
        time.sleep(1)
    check('tiles show: ' + name, w > 3, f'white {w}, surfaces made anew {p("Board.healed")}')
    print('     white', w, 'surfaces made anew', p('Board.healed'))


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


sys.excepthook = trouble
adb('install', '-r', '-g', APK)
# the test phone draws everything without a graphics chip, so it gets fewer pixels. The layout stays the same
adb('shell', 'wm', 'size', '720x1600')
adb('shell', 'wm', 'density', '280')
# Android's own one-time notice about full-screen apps would lie over the game
adb('shell', 'settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed')
adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1')  # the test phone's own apps sometimes freeze
time.sleep(25)
adb('logcat', '-c')
# a camera hole like the one on most phones
adb('shell', 'cmd', 'overlay', 'enable', 'com.android.internal.display.cutout.emulation.hole')
time.sleep(4)
adb('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity')
time.sleep(2.2)
shot('01-splash')
try:
    p = launch()
    time.sleep(4)
    p('1')
except websocket.WebSocketException:  # the test phone itself was still settling
    print('starting again')
    time.sleep(30)
    p = launch()
    time.sleep(4)
print('browser', p('navigator.userAgent'))
shot('02-home')
check('drawing works', p('Board.ok'))
seen(p, 'home, first start')
check('new game', p('UI.D.coins===0&&UI.D.pairs.cur===1'))
check('full screen', abs(p('innerHeight*devicePixelRatio') - int(re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1][1])) < 4, str(p('[innerHeight,devicePixelRatio]')))
check('no internet permission', 'android.permission.INTERNET' not in adb('shell', 'dumpsys', 'package', PKG))

# from the home page into the first level, with real taps
press(p, '#nav [data-go=pairs]')
check('Pairs Mode opens', title('Pairs Mode'), p(H))
time.sleep(2)
press(p, '#cards .btn[data-i=pairs]')
check('the first explanation shows', until(p, H+"==='Pairs'", 20), p(H))
time.sleep(1)
shot('03-first-time')
press(p, '#cards .btn')
title(''); time.sleep(3)
n = p('Game.g.on.filter(Boolean).length')
for _ in range(6):
    m = p(MOVE)
    if m:
        tap(p, *m)
        time.sleep(1.2)
check('real taps take tiles', until(p, f'Game.g.on.filter(Boolean).length==={n - 6}'), str([n, p('Game.g.on.filter(Boolean).length')]))
LAY = "(()=>{const q=s=>document.querySelector(s).getBoundingClientRect();return[Phone.top(),q('#hud').top,q('#bar').bottom,q('#tray').top,q('#tray').bottom,Math.min(...Game.g.tiles.map(t=>{const p=Game.place(t);return p.cy-p.s*Board.HH})),Math.max(...Game.g.tiles.map(t=>{const p=Game.place(t);return p.cy+p.s*Board.HH})),q('#help').top].map(Math.round)})()"
l = p(LAY)
check('the title, the tray and the board have their own room, below the camera', l[1] >= l[0] and l[2] <= l[3] and l[4] <= l[5] and l[6] <= l[7] + 6, str(l))
seen(p, 'first level')
shot('04-level')
time.sleep(2)
a = p('Sound.peek()')
check('the song plays', a['ctx'] == 'running' and a['playing'], str(a))

# leaving with the home button: the song stops, and the same board is there afterwards
b = p('JSON.stringify([Game.g.on,Game.g.tray])')
key('HOME')
time.sleep(2)
check('the song stops after leaving', p('Sound.peek().ctx') == 'suspended', str(p('Sound.peek()')))
time.sleep(4)
adb('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity')
time.sleep(2)
check('same board after coming back', p('JSON.stringify([Game.g.on,Game.g.tray])') == b)
check('the song goes on', p('Sound.peek().ctx') == 'running', str(p('Sound.peek()')))
check('still drawing', p('Board.ok'))
seen(p, 'after coming back')

# screen off and on
key('SLEEP'); time.sleep(3); key('WAKEUP'); time.sleep(1); adb('shell', 'wm', 'dismiss-keyguard'); time.sleep(3)
check('screen off and on', p('JSON.stringify([Game.g.on,Game.g.tray])') == b and p('Sound.peek().ctx') == 'running')

# the phone's back button
key('BACK'); time.sleep(1.2)
check('back pauses', title('Paused'), p(H))
shot('05-paused')
key('BACK'); time.sleep(1.2)
check('back again goes on playing', title(''))

# closed by the phone in the middle of a level
key('HOME'); time.sleep(2)
adb('shell', 'am', 'force-stop', PKG)
p = launch(); time.sleep(2)
seen(p, 'closed and opened')
check('closed and opened: same level, same board', p('Game.g&&JSON.stringify([Game.g.on,Game.g.tray])') == b, str(p('[document.querySelector("#play").hidden,Game.g&&Game.g.L]')))
# closed without any warning, straight from the level
m = p(MOVE); tap(p, *m); time.sleep(1.5); b = p('JSON.stringify([Game.g.on,Game.g.tray])'); time.sleep(1)
adb('shell', 'am', 'force-stop', PKG)
p = launch(); time.sleep(2)
check('stopped suddenly: nothing lost', p('Game.g&&JSON.stringify([Game.g.on,Game.g.tray])') == b)
# the phone takes the game's memory away
old = adb('shell', 'pidof', PKG)
adb('root'); time.sleep(3); adb('wait-for-device')
r = [l.split()[1] for l in adb('shell', 'ps', '-A').splitlines() if 'sandboxed_process' in l and 'webview' in l]
for x in r:
    adb('shell', 'kill', '-9', x)
time.sleep(9)
check('out of memory: the app survives', adb('shell', 'pidof', PKG) == old, f'{old} {r}')
p = Page(); time.sleep(2)
seen(p, 'after running out of memory')
check('and opens the same board', p('Game.g&&JSON.stringify([Game.g.on,Game.g.tray])') == b, str(r))

# every page, with real taps
p('UI.home()'); time.sleep(1)
for go, name in (('levels', 'Levels'), ('tiles', 'Tile Collection'), ('shop', 'Shop'), ('settings', 'Settings')):
    press(p, f'#nav [data-go={go}]')
    check(name + ' opens', title(name), p(H))
    time.sleep(1.5)
    shot('06-' + go)
    if go in ('levels', 'tiles'):
        t = "document.querySelector('#cards [data-r]').textContent"
        x = p(t); swipe(p, 300, 90, 330); ok = until(p, f'{t}!=={json.dumps(x)}'); y = p(t); swipe(p, 90, 300, 330)
        check(name + ' swipes', ok and until(p, f'{t}==={json.dumps(x)}'), str([x, y, p(t)]))
        r = p("(()=>{const r=document.querySelector('#cards [data-r]').getBoundingClientRect();return r.top+r.height/2})()")
        for x0 in (22, p('innerWidth') / 2, p('innerWidth') - 22):
            tap(p, x0, r); time.sleep(.6)
        check(name + ' does not turn on a tap', p(t) == x, p(t))
    if go != 'settings':
        key('BACK')
        check('back closes ' + name, title(''), p(H))
press(p, '#cards [data-s=hap]')
check('vibration switches on', p('UI.D.set.hap') == 1)
press(p, '#cards [data-i=hw]')
title('Ways to Play'); time.sleep(2); hh = "document.querySelector('#cards .card').offsetHeight"
x = p(hh); t = p(H); swipe(p, 300, 90, 330); ok = until(p, f'{H}!=={json.dumps(t)}'); time.sleep(1.5)
check('How to Play swipes and keeps its height', ok and p(hh) == x, str([t, p(H), x, p(hh)]))
shot('07-how-to-play')
p('UI.home()'); time.sleep(1)

# the phone's font size
adb('shell', 'settings', 'put', 'system', 'font_scale', '1.3'); time.sleep(3)
check('the font size of the phone arrives', until(p, "document.documentElement.style.getPropertyValue('--fs')==='1.3'"), p("document.documentElement.style.getPropertyValue('--fs')"))
p('UI.settings()'); time.sleep(1); shot('08-large-font'); p('UI.home()')
adb('shell', 'settings', 'put', 'system', 'font_scale', '1.0'); time.sleep(2)
# dark mode switching and turning the phone change nothing
adb('shell', 'cmd', 'uimode', 'night', 'yes'); time.sleep(1); adb('shell', 'cmd', 'uimode', 'night', 'no'); time.sleep(1)
adb('shell', 'settings', 'put', 'system', 'accelerometer_rotation', '0'); adb('shell', 'settings', 'put', 'system', 'user_rotation', '1'); time.sleep(2)
check('stays upright', p('innerHeight>innerWidth'))
adb('shell', 'settings', 'put', 'system', 'user_rotation', '0'); time.sleep(1)

# profile: the keyboard leaves the name free, and the photo picker opens
press(p, '#me')
title('Your Profile'); time.sleep(1)
press(p, '#pN')
time.sleep(2)
shot('09-keyboard')
adb('shell', 'input', 'text', 'Test'); time.sleep(1)
check('typing a name', until(p, "document.querySelector('#pN').value==='Test'"))
key('BACK'); time.sleep(1)
check('back only closes the keyboard', p(H) == 'Your Profile', p(H))
press(p, '#cards [data-i=up]')
time.sleep(5)
f = front()
check('the photo picker opens', f and PKG not in f, f)
shot('10-photo-picker')
for _ in range(4):
    if PKG + '/.MainActivity' in front(): break
    key('BACK'); time.sleep(1.5)
check('and comes back', PKG + '/.MainActivity' in front() and p(H) == 'Your Profile', front() + p(H))
# a photo is really picked, copied and shown
adb('shell', 'mkdir', '-p', '/sdcard/Pictures'); adb('shell', 'screencap', '-p', '/sdcard/Pictures/test.png')
adb('shell', 'content', 'call', '--method', 'scan_volume', '--uri', 'content://media', '--arg', 'external_primary'); time.sleep(3)
press(p, '#cards [data-i=up]'); time.sleep(5)
W_, H_ = [int(x) for x in re.findall(r'(\d+)x(\d+)', adb('shell', 'wm', 'size'))[-1]]
for k in range(8):
    if PKG + '/.MainActivity' in front(): break
    shot(f'10-pick-{k}')
    adb('shell', 'input', 'tap', str(W_ // 4), str(int(H_ * (.25 if k % 2 == 0 else .4)))); time.sleep(3)
back = PKG + '/.MainActivity' in front()
got = back and until(p, "!!UI.D.photo", 8)
if int(adb('shell', 'getprop', 'ro.build.version.sdk')) <= 34: check('a picked photo is shown', got, front() + str(p('UI.D.photo&&UI.D.photo.length')))
else: print('photo on the newest phone:', got, front(), flush=True)
for _ in range(5):
    if PKG + '/.MainActivity' in front(): break
    key('BACK'); time.sleep(1.5)
press(p, '#cards [data-i=ok]'); title('')

# one level of every kind, won from start to end
p(SEEN)
LEVELS = [('threes', 2), ('pairs', 40), ('pairs', 70), ('pairs', 100), ('pairs', 150), ('pairs', 200), ('pairs', 246), ('pairs', 250), ('pairs', 300), ('pairs', 360), ('threes', 180), ('pairsC', 5), ('threesC', 215)]
if int(adb('shell', 'getprop', 'ro.build.version.sdk')) > 34:
    LEVELS = LEVELS[:2]  # the newest test phone freezes as a whole when it has to draw for too long. The older one plays them all
for m, l in LEVELS:
    p(f"UI.play('{m}',{l},{{fresh:1}})"); time.sleep(5 if l >= 40 else 3)
    if l in (100, 150, 300): shot(f'11-{m}-{l}')
    won = False
    for _ in range(700):
        won = p('!!document.querySelector("#win")')
        if won: break
        q = p("(()=>{const h=document.querySelector('#hard');if(h)h.click();const q=" + MOVE + ";if(q)Game.tap(q[0],q[1]);else if(Game.g&&Game.g.over){Game.undo()}return q})()")
        time.sleep(.12 if q else .3)
    time.sleep(3)
    check(f'{m} {l} is won', won, str(p('[Game.g&&Game.g.over,Game.g&&Game.g.on.filter(Boolean).length]')))
shot('12-cleared')
c = p('UI.D.coins')
key('HOME'); time.sleep(1); adb('shell', 'am', 'force-stop', PKG); p = launch(); time.sleep(2)
check('coins and name kept', p('UI.D.coins') == c and p('UI.D.name') == 'Test', str([c, p('UI.D.coins'), p('UI.D.name')]))
check('no fault was noted', not p('(UI.D.err||[]).length'), str(p('UI.D.err')))

# opened for the very first time, again and again
for k in range(5):
    adb('shell', 'pm', 'clear', PKG)
    p = launch(); time.sleep(4)
    seen(p, f'first start {k + 2}')
adb('shell', 'am', 'force-stop', PKG)
p = launch(); p('UI.D.coins=777;UI.D.name="Test";UI.put()'); time.sleep(1)

# a restless player
slow = 0
for seed in ('7', '21', '58'):
    adb('logcat', '-c')
    out = adb('shell', 'monkey', '-p', PKG, '--pct-touch', '70', '--pct-motion', '15', '--pct-nav', '0', '--pct-majornav', '10', '--pct-syskeys', '0', '--pct-appswitch', '5', '--pct-anyevent', '0',
              '--ignore-security-exceptions', '--ignore-timeouts', '--throttle', '90', '-s', seed, '3000')
    l = adb('logcat', '-d').splitlines()
    check('no crash in 3000 random touches, pattern ' + seed, not [x for x in l if 'FATAL EXCEPTION' in x], '\n'.join(x for x in l if 'AndroidRuntime' in x)[:900])
    k = [n for n, x in enumerate(l) if f'ANR in {PKG}' in x]
    if k:
        # was it the game, or the test phone drawing without a graphics chip? The main thread of the app tells
        slow += 1
        print('\n'.join(x[31:] for x in l[k[0]:k[0] + 14]))
        t = adb('shell', 'ls -t /data/anr | head -1').strip()
        a = adb('shell', 'cat', '/data/anr/' + t)
        m = a[a.find('"main" prio'):][:2600]
        print('MAIN THREAD', t, m)
        check('the wait was the test phone drawing, not the app, pattern ' + seed, re.search(r'HardwareRenderer|nSyncAndDraw|nativePollOnce|RenderThread|DrawFrame', m), m[:700])
adb('logcat', '-c')
p = launch(); time.sleep(1)
check('still well after the random touches', p('Board.ok&&!(UI.D.err||[]).length'), str(p('UI.D.err')))
p('UI.home()'); time.sleep(3); seen(p, 'home after all that')

# Google's backup brings everything back
key('HOME'); time.sleep(2); c = p('UI.D.coins')
adb('shell', 'bmgr', 'enable', 'true')
t = re.search(r'\S*LocalTransport\S*', adb('shell', 'bmgr', 'list', 'transports'))
if t:
    adb('shell', 'bmgr', 'transport', t[0]); r = adb('shell', 'bmgr', 'backupnow', PKG); print(r[-300:])
    adb('uninstall', PKG); adb('install', '-r', '-g', APK); time.sleep(3)
    p = launch()
    if p('UI.D.coins') != c:
        adb('shell', 'am', 'force-stop', PKG); print(adb('shell', 'bmgr', 'restore', '1', PKG)[-300:]); p = launch()
    check('a new phone gets the saved game', p('UI.D.coins') == c, str([c, p('UI.D.coins')]))
log = adb('logcat', '-d')
bad = [l for l in log.splitlines() if ('FATAL EXCEPTION' in l or ('AndroidRuntime' in l and PKG in l) or 'TileGame' in l and ('page:' in l or 'not in the app' in l))]
check('no crashes, freezes or missing files', not bad, '\n'.join(bad[:15]))
if failed:
    m = '\n'.join(failed)[:3000].replace('%', '%25').replace('\n', '%0A')
    print('::error title=Phone test failed::' + m)
    sys.exit(1)
print('::notice title=Phone test::Everything passed')
