#!/usr/bin/env python3
# NOVA OS: sirve la consola en http://127.0.0.1:8080, deja que el botón ⏻ apague o reinicie el portátil
# y, si activas NOVA Connect en la consola, enseña los datos del portátil a otro ordenador de tu wifi (puerto 8765, con PIN).
import sys, shutil, zipfile, urllib.request, hashlib
import http.server, socketserver, subprocess, threading, json, os, glob, random, socket, time, urllib.parse

APP = '/opt/nova/app'
CONNECT_PORT = 8765
ORDENES = {'apagar': ['systemctl', 'poweroff'], 'reiniciar': ['systemctl', 'reboot']}
LISTO = {}         # segundos desde que se enciende hasta que la consola está lista
OPC = {}            # pruebas de rendimiento que se cambian desde NOVA Connect
FPS = {}            # lo que mandan los juegos: {'juego': ..., 'fps': ..., 't': ...}
CON = {'on': False, 'pin': '', 'srv': None, 'clientes': {}}
_cpu_prev = [None]


# ---------------- datos del portátil ----------------
def leer(p, n=None):
    try:
        with open(p, errors='replace') as f: t = f.read()
        return t if n is None else '\n'.join(t.splitlines()[-n:])
    except Exception: return ''

def cmd(c, t=4):
    try: return subprocess.run(c, capture_output=True, text=True, timeout=t).stdout
    except Exception: return ''

def mi_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.connect(('10.255.255.255', 1)); return s.getsockname()[0]
    except Exception: return ''
    finally: s.close()

def cpu_pct():
    v = [int(x) for x in leer('/proc/stat').splitlines()[0].split()[1:8]]
    idle, tot = v[3] + v[4], sum(v); p = _cpu_prev[0]; _cpu_prev[0] = (idle, tot)
    if not p or tot == p[1]: return None
    return round(100 * (1 - (idle - p[0]) / (tot - p[1])), 1)

def memoria():
    m = {}
    for l in leer('/proc/meminfo').splitlines():
        k, v = l.split(':', 1); m[k] = int(v.split()[0]) // 1024
    return {'total': m.get('MemTotal'), 'libre': m.get('MemAvailable'), 'swap_total': m.get('SwapTotal'), 'swap_usada': (m.get('SwapTotal') or 0) - (m.get('SwapFree') or 0)}

def bateria():
    for b in glob.glob('/sys/class/power_supply/BAT*'):
        return {'carga': leer(b + '/capacity').strip(), 'estado': leer(b + '/status').strip()}
    return None

def casa():
    for h in glob.glob('/home/*/'):
        if os.path.exists(h + '.bash_profile') and 'startx' in leer(h + '.bash_profile'): return h
    return (glob.glob('/home/*/') or ['/root/'])[0]

_proc_prev = [None, 0]
def procesos():
    # % de procesador REAL desde la última vez (ps da la media desde que arrancó el programa, que engaña)
    now = time.time(); cur = {}; info = {}
    for d in glob.glob('/proc/[0-9]*/stat'):
        try:
            t = open(d).read(); r = t.rfind(')'); nombre = t[t.find('(') + 1:r]; f = t[r + 2:].split()
            pid = d.split('/')[2]; cur[pid] = int(f[11]) + int(f[12]); info[pid] = (nombre, int(f[21]) * 4 // 1024)
        except Exception: pass
    prev, pt = _proc_prev; _proc_prev[0] = cur; _proc_prev[1] = now
    hz = os.sysconf('SC_CLK_TCK'); dt = max(0.2, now - pt) if prev else None
    filas = []
    for pid, v in cur.items():
        pc = round((v - prev.get(pid, v)) / hz / dt * 100, 1) if dt else 0
        filas.append((pc, info[pid][1], pid, info[pid][0]))
    filas.sort(reverse=True)
    return ['  PID  %CPU   RAM(MB) PROGRAMA'] + ['%5s %5.1f %8d  %s' % (p, c, m, n) for c, m, p, n in filas[:15]]

def usuario():
    try:
        import pwd; u = pwd.getpwuid(1000); return u.pw_name, 1000
    except Exception: return 'nova', 1000
def como_usuario(c, t=6):
    u, uid = usuario()
    return cmd(['runuser', '-u', u, '--', 'env', 'XDG_RUNTIME_DIR=/run/user/%d' % uid, 'DISPLAY=:0'] + c, t)

def sonido():
    return {
        'tarjetas': leer('/proc/asound/cards').strip(),
        'pulseaudio': cmd(['pgrep', '-a', 'pulseaudio']).strip() or 'NO está funcionando',
        'pulse_info': '\n'.join(l for l in como_usuario(['pactl', 'info']).splitlines() if 'Default' in l or 'Server' in l),
        'salidas': como_usuario(['pactl', 'list', 'short', 'sinks']).strip(),
        'silenciado': como_usuario(['pactl', 'get-sink-mute', '@DEFAULT_SINK@']).strip(),
        'volumen': como_usuario(['pactl', 'get-sink-volume', '@DEFAULT_SINK@']).strip().splitlines()[:1],
        'mezclador': '\n'.join(l for l in cmd(['amixer', '-c', '0', 'scontents']).splitlines() if 'Simple' in l or '[' in l)[:2500],
    }

def como_sesion(c, t=10):
    u, uid = usuario()
    return cmd(['runuser', '-u', u, '--', 'env', 'XDG_RUNTIME_DIR=/run/user/%d' % uid, 'DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/%d/bus' % uid] + c, t)

def arreglar_sonido():
    u, uid = usuario()
    try:
        os.makedirs('/home/%s/.config/pulse' % u, exist_ok=True)
        open('/home/%s/.config/pulse/daemon.conf' % u, 'w').write('default-fragments = 4\ndefault-fragment-size-msec = 25\nexit-idle-time = -1\n')
    except Exception: pass
    como_sesion(['systemctl', '--user', 'stop', 'pulseaudio.socket', 'pulseaudio.service'])
    cmd(['pkill', '-9', '-x', 'pulseaudio']); time.sleep(1)
    for d in glob.glob('/proc/[0-9]*/fd/*'):              # si algo se quedó con la tarjeta, la suelta
        try:
            if os.readlink(d).startswith('/dev/snd/pcm'): os.kill(int(d.split('/')[2]), 9)
        except Exception: pass
    for c in ['Master', 'PCM', 'Speaker', 'Headphone', 'Front']: cmd(['amixer', '-q', '-c', '0', 'sset', c, '90%', 'unmute'])
    cmd(['amixer', '-q', '-c', '0', 'sset', 'Auto-Mute Mode', 'Enabled'])
    como_sesion(['systemctl', '--user', 'start', 'pulseaudio.socket', 'pulseaudio.service']); time.sleep(2)
    como_usuario(['pactl', 'set-sink-mute', '@DEFAULT_SINK@', '0']); como_usuario(['pactl', 'set-sink-volume', '@DEFAULT_SINK@', '90%'])
    cmd(['pkill', '-f', 'chromium'])          # la consola se vuelve a abrir sola y se conecta al sonido nuevo

def probar_sonido():
    for c in ['Master', 'PCM', 'Speaker', 'Headphone', 'Front']: cmd(['amixer', '-q', '-c', '0', 'sset', c, '90%', 'unmute'])
    wav = '/usr/share/sounds/alsa/Front_Center.wav'
    r = como_usuario(['paplay', wav], 8)
    return r

def pausas_nucleo():
    # líneas del arranque del núcleo justo después de una espera larga (lo que hace que tarde en encender)
    out, prev = [], 0.0
    for l in cmd(['dmesg']).splitlines():
        try: t = float(l[1:l.index(']')].strip())
        except Exception: continue
        if t - prev > 3: out.append('%.1f s de espera antes de: %s' % (t - prev, l))
        prev = t
    return out[:25]

def arranque_log():
    return '\n'.join(cmd(['dmesg']).splitlines()[:5]) + '\n...\n' + '\n'.join(l for l in cmd(['dmesg']).splitlines() if any(w in l.lower() for w in ('error', 'fail', 'timeout', 'timed out', 'firmware', 'reset', 'gave up', 'waiting')))[:4000]

_lento = {'t': 0, 'd': {}}
def datos_lentos():
    # lo que cuesta calcular (registros, arranque) solo cada 20 s para no frenar el portátil
    if time.time() - _lento['t'] < 20: return _lento['d']
    h = casa()
    _lento['d'] = {
        'arranque_resumen': cmd(['systemd-analyze'], 10).strip(),
        'arranque_lo_que_mas_tarda': cmd(['systemd-analyze', 'blame', '--no-pager'], 10).splitlines()[:15],
        'arranque_cadena': cmd(['systemd-analyze', 'critical-chain', '--no-pager'], 10).splitlines()[:20],
        'log_chromium': leer(h + '.nova-chromium.log', 40), 'log_x': leer(h + '.nova-x.log', 25),
        'xorg_errores': '\n'.join(l for l in leer('/var/log/Xorg.0.log').splitlines() if '(EE)' in l or '(WW)' in l)[-3000:],
        'sistema': cmd(['journalctl', '-b', '-p', 'warning', '-n', '30', '--no-pager']),
        'dmesg': '\n'.join(cmd(['dmesg']).splitlines()[-20:]), 'disco': cmd(['df', '-h', '/']).splitlines()[-1:], 'sonido': sonido(),
        'nucleo_pausas': pausas_nucleo(), 'arranque_log': arranque_log(),
        'sonido_log': cmd(['journalctl', '-b', '--no-pager', '-n', '40', '-g', 'pulse|alsa|snd|audio|hda'], 10),
        'chromium_audio': '\n'.join(l for l in leer(casa() + '.nova-chromium.log').splitlines() if any(w in l.lower() for w in ('audio', 'pulse', 'alsa', 'sonido')))[-2500:],
    }
    _lento['t'] = time.time(); return _lento['d']

def datos():
    h = casa()
    temps = []
    for z in glob.glob('/sys/class/thermal/thermal_zone*/temp'):
        try: temps.append(round(int(leer(z)) / 1000, 1))
        except Exception: pass
    fps = FPS if FPS and time.time() - FPS.get('t', 0) < 5 else None
    return {
        'version': leer('/opt/nova/version.txt').strip() or leer('/opt/nova/app/version.txt').strip(),
        'hora': time.strftime('%H:%M:%S'), 'encendido_min': int(float(leer('/proc/uptime').split()[0] or 0) // 60),
        'cpu': cpu_pct(), 'carga': leer('/proc/loadavg').split()[:3],
        'mhz': [l.split(':')[1].strip() for l in leer('/proc/cpuinfo').splitlines() if l.startswith('cpu MHz')],
        'gobernador': leer('/sys/devices/system/cpu/cpu0/cpufreq/scaling_governor').strip(),
        'temperaturas': temps, 'memoria': memoria(), 'zram': 'zram' in leer('/proc/swaps'),
        'bateria': bateria(), 'juego': fps,
        'arranque_consola_lista_s': LISTO.get('s'),
        'procesos': procesos(),
        **datos_lentos(),
    }

ACCIONES = {
    'reiniciar-consola': ['pkill', '-f', 'chromium'],
    'actualizar': ['systemctl', 'start', '--no-block', 'nova-actualizar.service'],
    'reiniciar': ['systemctl', 'reboot'],
    'apagar': ['systemctl', 'poweroff'],
}


# ---------------- servidor para tu wifi (solo mientras NOVA Connect está activado) ----------------
PANEL = APP + '/connect.html'

# ---------- NOVA Pantalla: ver la consola en la pantalla de otro ordenador de casa ----------
PANT = {}   # id -> {ip, nombre, t, offer, answer}
def pant_limpiar():
    for k in [k for k, v in PANT.items() if time.time() - v['t'] > 120]: PANT.pop(k, None)

class LAN(http.server.BaseHTTPRequestHandler):
    def cuerpo(self):
        n = min(int(self.headers.get('Content-Length') or 0), 200000)
        try: return json.loads(self.rfile.read(n) or b'{}')
        except Exception: return {}
    def do_OPTIONS(self):
        self.send_response(204); self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Access-Control-Allow-Headers', 'Content-Type'); self.send_header('Access-Control-Allow-Methods', 'GET, POST'); self.end_headers()
    def do_POST(self):
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query); pid = q.get('id', [''])[0][:40]
        if u.path == '/pantalla/pedir':
            d = self.cuerpo(); pant_limpiar()
            if pid: PANT[pid] = {'ip': self.client_address[0], 'nombre': str(d.get('nombre', ''))[:40], 'codigo': str(d.get('codigo', ''))[:4], 't': time.time(), 'offer': None, 'answer': None}
            return self.enviar(200, '{"ok":true}')
        if u.path == '/pantalla/respuesta' and pid in PANT:
            PANT[pid]['answer'] = self.cuerpo().get('sdp'); PANT[pid]['t'] = time.time(); return self.enviar(200, '{"ok":true}')
        self.enviar(404, '{}')
    def log_message(self, *a): pass
    def enviar(self, code, body, tipo='application/json; charset=utf-8'):
        b = body.encode() if isinstance(body, str) else body
        self.send_response(code); self.send_header('Content-Type', tipo); self.send_header('Cache-Control', 'no-store')
        self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        if u.path == '/hola': return self.enviar(200, json.dumps({'nova': True, 'nombre': socket.gethostname()}))
        if u.path in ('/', '/index.html'): return self.enviar(200, leer(PANEL) or 'NOVA Connect', 'text/html; charset=utf-8')
        if u.path == '/pantalla': return self.enviar(200, leer(APP + '/pantalla.html') or 'NOVA Pantalla', 'text/html; charset=utf-8')
        if u.path == '/pantalla/oferta':
            pid = q.get('id', [''])[0]; v = PANT.get(pid)
            if v: v['t'] = time.time()
            return self.enviar(200, json.dumps({'offer': v and v['offer'], 'existe': bool(v)}))
        if not CON['on']: return self.enviar(403, '{"error":"NOVA Connect está desactivado"}')
        if q.get('pin', [''])[0] != CON['pin']:
            time.sleep(1); return self.enviar(403, '{"error":"PIN incorrecto"}')
        CON['clientes'][self.client_address[0]] = time.time()
        if u.path == '/datos': return self.enviar(200, json.dumps(datos()))
        if u.path == '/opciones':
            for k in ('escala', 'fondo', 'fps30', 'suave'):
                if k in q: v = q[k][0][:12]; (OPC.__setitem__(k, v) if v else OPC.pop(k, None))
            return self.enviar(200, json.dumps(OPC))
        if u.path == '/accion':
            if q.get('a', [''])[0] == 'arreglar-sonido':
                threading.Thread(target=arreglar_sonido, daemon=True).start(); return self.enviar(200, '{"ok":true}')
            if q.get('a', [''])[0] == 'probar-sonido':
                threading.Thread(target=probar_sonido, daemon=True).start(); return self.enviar(200, '{"ok":true}')
            if q.get('a', [''])[0] == 'actualizar':
                if not UPD['busy']: UPD['busy'] = True; threading.Thread(target=actualizar_ya, daemon=True).start()
                return self.enviar(200, '{"ok":true}')
            c = ACCIONES.get(q.get('a', [''])[0])
            if not c: return self.enviar(404, '{"error":"no existe"}')
            subprocess.Popen(c); return self.enviar(200, '{"ok":true}')
        self.enviar(404, '{}')

class S(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True; allow_reuse_address = True

def lan_arrancar():
    for i in range(30):
        try:
            srv = S(('0.0.0.0', CONNECT_PORT), LAN); CON['srv'] = srv
            threading.Thread(target=srv.serve_forever, daemon=True).start(); return
        except Exception: time.sleep(2)
threading.Thread(target=lan_arrancar, daemon=True).start()

def connect_on():
    if CON['on']: return
    CON['pin'] = '%04d' % random.randint(0, 9999); CON['clientes'] = {}; CON['on'] = True

def connect_off():
    CON['on'] = False

def connect_estado():
    vivos = [ip for ip, t in CON['clientes'].items() if time.time() - t < 6]
    return {'on': CON['on'], 'ip': mi_ip(), 'puerto': CONNECT_PORT, 'pin': CON['pin'] if CON['on'] else '', 'viendo': vivos}


# ---------------- actualizaciones sin apagar ----------------
URL_OS = 'https://toni-games.github.io/nova/os'
SCRIPTS = ['nova-servidor.py', 'actualizar.sh', 'aplicar.sh', 'sesion.sh', 'logo.png', 'r', 'r2']
UPD = {'fase': 'nada', 'pct': 0, 'msg': '', 'version': '', 'remota': '', 'busy': False}

def ver_local(): return (leer('/opt/nova/version.txt').strip() or '0')
def ver_remota():
    with urllib.request.urlopen(URL_OS + '/version.txt?t=%d' % time.time(), timeout=8) as r: return r.read().decode().strip()
def num(v):
    try: return int(v)
    except Exception: return 0

def bajar(url, dest, cb=None):
    with urllib.request.urlopen(url, timeout=30) as r, open(dest, 'wb') as f:
        tot = int(r.headers.get('Content-Length') or 0); n = 0
        while True:
            b = r.read(65536)
            if not b: break
            f.write(b); n += len(b)
            if cb: cb(n, tot)

def actualizar_ya():
    D = '/opt/nova/live'
    try:
        UPD.update(fase='buscando', pct=0, msg='')
        rem = ver_remota(); UPD['remota'] = rem
        shutil.rmtree(D, ignore_errors=True); os.makedirs(D)
        def prog(n, tot):
            UPD['pct'] = round(n * 100 / tot, 1) if tot else 0
            UPD['msg'] = '%.1f de %.1f MB' % (n / 1048576, tot / 1048576) if tot else '%.1f MB' % (n / 1048576)
        UPD.update(fase='descargando', pct=0)
        bajar(URL_OS + '/nova-os.zip?v=' + rem, D + '/nova-os.zip', prog)
        for f in SCRIPTS:
            try: bajar(URL_OS + '/' + f + '?v=' + rem, D + '/' + f)
            except Exception: pass
        UPD.update(fase='instalando', pct=100, msg='Poniendo los archivos nuevos…')
        with zipfile.ZipFile(D + '/nova-os.zip') as z: z.extractall(D + '/x')
        if not os.path.exists(D + '/x/app/index.html'): raise Exception('la descarga está incompleta')
        shutil.rmtree('/opt/nova/app.vieja', ignore_errors=True)
        os.rename('/opt/nova/app', '/opt/nova/app.vieja'); os.rename(D + '/x/app', '/opt/nova/app')
        viejo_srv = leer('/opt/nova/nova-servidor.py')
        for f in SCRIPTS:
            src = D + '/' + f
            if os.path.exists(src) and os.path.getsize(src) > 0:
                shutil.copyfile(src, '/opt/nova/' + f)
                if not f.endswith('.png'): os.chmod('/opt/nova/' + f, 0o755)
        shutil.copyfile(D + '/x/version.txt', '/opt/nova/version.txt')
        shutil.rmtree('/opt/nova/nueva', ignore_errors=True)       # la que esperaba al próximo encendido ya no hace falta
        shutil.rmtree('/opt/nova/app.vieja', ignore_errors=True); shutil.rmtree(D, ignore_errors=True)
        UPD.update(fase='listo', version=ver_local(), msg='')
        if leer('/opt/nova/nova-servidor.py') != viejo_srv:       # el propio servidor cambió: se reinicia solo
            def rein():
                time.sleep(4); os.environ['NOVA_TRAS_ACTUALIZAR'] = '1'; os.execv(sys.executable, [sys.executable, '/opt/nova/nova-servidor.py'])
            threading.Thread(target=rein, daemon=True).start()
    except Exception as e:
        if not os.path.exists('/opt/nova/app') and os.path.exists('/opt/nova/app.vieja'): os.rename('/opt/nova/app.vieja', '/opt/nova/app')
        UPD.update(fase='error', msg=str(e)[:120])
    finally:
        UPD['busy'] = False


# ---------------- juegos desde un pendrive ----------------
JU = '/opt/nova/juegos-usb'
USB = {'estado': 'nada', 'msg': '', 'n': 0, 'nuevos': [], 'visto': set()}
MG_PAD = '{"look":"mouse","lookSpeed":850,"move":"both","back":"Escape","btn":{"X":"Space","S":"KeyE","T":"KeyQ","O":"KeyF","R2":"click","R1":"click","L2":"rclick","L1":"ShiftLeft","START":"Escape","L3":"ControlLeft","R3":"KeyR"}}'

def slug(t):
    import re, unicodedata
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')[:40] or 'juego'

def titulo_de(html, defecto):
    import re
    m = re.search(r'<title[^>]*>(.*?)</title>', html or '', re.I | re.S)
    t = (m.group(1).strip() if m else '') or defecto
    return re.sub(r'\s+', ' ', t)[:40]

def juegos_usb():
    out = []
    for d in sorted(glob.glob(JU + '/*/meta.json')):
        try: out.append(json.load(open(d)))
        except Exception: pass
    return out

def guardar_juego(nombre, origen_dir=None, html_file=None, zipf=None):
    tmp = JU + '/.nuevo'; shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    if origen_dir:
        def ign(d, fs): return [f for f in fs if os.path.isfile(os.path.join(d, f)) and os.path.getsize(os.path.join(d, f)) > 300 * 1048576]
        shutil.copytree(origen_dir, tmp + '/j', ignore=ign); raiz = tmp + '/j'
    elif html_file:
        os.makedirs(tmp + '/j'); shutil.copyfile(html_file, tmp + '/j/index.html'); raiz = tmp + '/j'
    else:
        with zipfile.ZipFile(zipf) as z: z.extractall(tmp + '/z')
        idx = sorted(glob.glob(tmp + '/z/**/index.html', recursive=True), key=len) or sorted(glob.glob(tmp + '/z/**/*.html', recursive=True), key=len)
        if not idx: shutil.rmtree(tmp, ignore_errors=True); return None
        raiz = os.path.dirname(idx[0])
        if not os.path.exists(raiz + '/index.html'): os.rename(idx[0], raiz + '/index.html')
    html = leer(raiz + '/index.html'); t = titulo_de(html, nombre); sl = slug(nombre)
    dest = JU + '/' + sl; shutil.rmtree(dest, ignore_errors=True); os.rename(raiz, dest); shutil.rmtree(tmp, ignore_errors=True)
    portada = next((os.path.basename(f) for f in glob.glob(dest + '/*') if os.path.basename(f).lower().split('.')[0] in ('cover', 'portada', 'icon', 'icono', 'logo') and f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))), '')
    meta = {'slug': sl, 'titulo': t, 'portada': portada, 'fecha': int(time.time())}
    json.dump(meta, open(dest + '/meta.json', 'w')); return meta

def leer_pendrive(dev):
    mnt = '/run/nova-usb/' + os.path.basename(dev); os.makedirs(mnt, exist_ok=True)
    USB.update(estado='leyendo', msg='Leyendo el pendrive…')
    if subprocess.run(['mount', '-o', 'ro', dev, mnt], capture_output=True).returncode != 0:
        USB.update(estado='nada', msg=''); return
    nuevos = []
    try:
        cand = []
        for base in [mnt] + [d for d in glob.glob(mnt + '/*') if os.path.isdir(d)]:
            for e in sorted(os.listdir(base)):
                p = os.path.join(base, e); low = e.lower()
                if e.startswith('.') or low in ('system volume information', '$recycle.bin'): continue
                if os.path.isdir(p) and os.path.exists(p + '/index.html'): cand.append(('dir', p, e))
                elif os.path.isfile(p) and low.endswith(('.html', '.htm')) and base == mnt and low != 'index.html': cand.append(('html', p, e.rsplit('.', 1)[0]))
                elif os.path.isfile(p) and low.endswith('.zip') and os.path.getsize(p) < 500 * 1048576: cand.append(('zip', p, e[:-4]))
            if os.path.exists(mnt + '/index.html'): cand.append(('dir', mnt, 'Juego del pendrive'))
        vistos = set()
        for k, p, n in cand[:30]:
            if p in vistos: continue
            vistos.add(p); USB['msg'] = 'Copiando «%s»…' % n
            try:
                m = guardar_juego(n, origen_dir=p if k == 'dir' else None, html_file=p if k == 'html' else None, zipf=p if k == 'zip' else None)
                if m: nuevos.append(m)
            except Exception: pass
    finally:
        subprocess.run(['umount', mnt], capture_output=True)
    USB['n'] += 1; USB.update(estado='listo', nuevos=nuevos, msg='')

def vigilar_usb():
    os.makedirs(JU, exist_ok=True)
    root = os.path.basename(os.path.realpath([l.split()[0] for l in leer('/proc/mounts').splitlines() if l.split()[1] == '/'][0])) if leer('/proc/mounts') else ''
    while True:
        try:
            for b in glob.glob('/sys/block/sd*'):
                name = os.path.basename(b)
                if root.startswith(name): continue
                if leer(b + '/removable').strip() != '1' and '/usb' not in os.path.realpath(b): continue
                parts = sorted(glob.glob(b + '/' + name + '[0-9]*')) or [b]
                for pt in parts:
                    dev = '/dev/' + os.path.basename(pt); clave = dev + ':' + leer(pt + '/size').strip()
                    if clave in USB['visto'] or leer(pt + '/size').strip() in ('', '0'): continue
                    USB['visto'].add(clave); leer_pendrive(dev)
            # si se quita el pendrive, se olvida para poder volver a leerlo al meterlo otra vez
            USB['visto'] = set(c for c in USB['visto'] if os.path.exists('/sys/class/block/' + os.path.basename(c.split(':')[0])))
        except Exception: pass
        time.sleep(3)

threading.Thread(target=vigilar_usb, daemon=True).start()


# ---------------- servidor de la consola (solo dentro del portátil) ----------------
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=APP, **k)
    def translate_path(self, path):
        if path.startswith('/juegos-usb/'):
            rel = urllib.parse.unquote(path.split('?')[0][len('/juegos-usb/'):])
            p = os.path.normpath(os.path.join(JU, rel))
            return p if p.startswith(JU) else JU
        return super().translate_path(path)
    def juego_usb_html(self):
        p = self.translate_path(self.path)
        if os.path.isdir(p): p = os.path.join(p, 'index.html')
        if not (p.lower().endswith(('.html', '.htm')) and os.path.isfile(p)): return False
        h = leer(p); inj = '<script src="/games/nova-audio.js"></script>'
        tail = '<script src="/games/nova-pad.js"></script><script>try{NovaPad.adapt(%s)}catch(e){}</script>' % MG_PAD
        import re
        h = re.sub(r'<head[^>]*>', lambda m: m.group(0) + inj, h, count=1, flags=re.I) if re.search(r'<head[^>]*>', h, re.I) else inj + h
        i = h.lower().rfind('</body>'); h = h[:i] + tail + h[i:] if i >= 0 else h + tail
        b = h.encode('utf-8', 'replace'); self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b); return True
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def json(self, o):
        b = json.dumps(o).encode(); self.send_response(200); self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        if self.path.startswith('/__nova/pantalla/oferta'):
            pid = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get('id', [''])[0]
            try:
                n = min(int(self.headers.get('Content-Length') or 0), 200000); d = json.loads(self.rfile.read(n) or b'{}')
                if pid in PANT: PANT[pid]['offer'] = d.get('sdp'); PANT[pid]['answer'] = None
            except Exception: pass
            self.send_response(204); self.end_headers(); return
        if self.path.startswith('/__nova/fps'):
            try:
                n = min(int(self.headers.get('Content-Length') or 0), 2000)
                d = json.loads(self.rfile.read(n) or b'{}'); d['t'] = time.time(); FPS.clear(); FPS.update(d)
            except Exception: pass
            self.send_response(204); self.end_headers(); return
        self.send_response(404); self.end_headers()
    def do_GET(self):
        if self.path.startswith('/juegos-usb/') and self.juego_usb_html(): return
        if self.path.startswith('/__nova/usb'):
            return self.json({'estado': USB['estado'], 'msg': USB['msg'], 'n': USB['n'], 'nuevos': USB['nuevos'], 'juegos': juegos_usb()})
        if self.path.startswith('/__nova/pantalla/estado'):
            pant_limpiar(); return self.json([{'id': k, 'ip': v['ip'], 'nombre': v['nombre'], 'oferta': bool(v['offer']), 'answer': v['answer'], 'codigo': v.get('codigo', '')} for k, v in PANT.items()])
        if self.path.startswith('/__nova/opciones'): return self.json(OPC)
        if self.path.startswith('/__nova/update/'):
            a = self.path[15:].split('?')[0]
            if a == 'buscar':
                try: r = ver_remota()
                except Exception as e: return self.json({'hay': False, 'error': str(e)[:80]})
                l = ver_local(); return self.json({'hay': num(r) > num(l), 'local': l, 'remota': r})
            if a == 'empezar' and not UPD['busy']:
                UPD['busy'] = True; UPD.update(fase='buscando', pct=0, msg='')
                threading.Thread(target=actualizar_ya, daemon=True).start()
            return self.json(dict((k, v) for k, v in UPD.items()))
        if self.path.startswith('/__nova/listo'):
            if 's' not in LISTO:
                try: LISTO['s'] = round(float(leer('/proc/uptime').split()[0]))
                except Exception: pass
                try: open('/run/nova-listo', 'w').write(str(LISTO.get('s', '')))
                except Exception: pass
            self.send_response(204); self.end_headers(); return
        if self.path.startswith('/__nova/connect/'):
            a = self.path[16:].split('?')[0]
            try:
                if a == 'on': connect_on()
                elif a == 'off': connect_off()
                return self.json(connect_estado())
            except Exception as e: return self.json({'on': False, 'error': str(e)})
        if self.path.startswith('/__nova/memoria-extra'):
            a = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query).get('accion', [''])[0]
            if a == 'on' and MEM['estado'] not in ('creando', 'apagando'): MEM['estado'] = 'creando'; threading.Thread(target=mem_encender, daemon=True).start()
            if a == 'off' and MEM['estado'] not in ('creando', 'apagando'): MEM['estado'] = 'apagando'; threading.Thread(target=mem_apagar, daemon=True).start()
            return self.json(mem_estado() if MEM['estado'] not in ('creando', 'apagando', 'error') else dict(MEM))
        if self.path.startswith('/__nova/escritorio'):
            if 'estado' in self.path: return self.json(ESC)
            if shutil.which('startlxde'):
                ESC['estado'] = 'listo'; self.json({'estado': 'saliendo'})
                threading.Timer(0.6, ir_al_escritorio).start(); return
            if ESC['estado'] not in ('instalando',):
                threading.Thread(target=instalar_escritorio, daemon=True).start()
            return self.json(ESC)
        if self.path.startswith('/__nova/'):
            c = ORDENES.get(self.path[8:].split('?')[0])
            self.send_response(200 if c else 404); self.end_headers()
            if c: subprocess.Popen(c)
            return
        super().do_GET()

# ---------------- escritorio Linux normal (Alt + Shift en la consola) ----------------
ESC = {'estado': 'listo' if shutil.which('startlxde') else 'falta', 'msg': ''}
PAQ_ESCRITORIO = ['lxde-core', 'lxterminal', 'lxtask', 'lxappearance', 'mousepad', 'gpicview', 'xarchiver', 'pavucontrol', 'network-manager-gnome']
# v64: discos duros (udisks2 + gvfs), NTFS/exFAT, que no se cuelgue (earlyoom) y YouTube ligero (mpv + yt-dlp)
LENTO = ['nice', '-n', '19', 'ionice', '-c', '3']   # instalaciones sin quitarle fuerza a lo que estás usando
PAQ_EXTRA = ['udisks2', 'gvfs', 'gvfs-backends', 'gvfs-fuse', 'ntfs-3g', 'exfatprogs', 'earlyoom', 'mpv', 'zenity', 'policykit-1']

YT_LIGERO = r'''#!/bin/bash
# YouTube ligero de NOVA OS: busca y reproduce vídeos con mpv (mucho más rápido que la web en este portátil)
# Siempre pide el formato H.264 (avc1): el procesador del portátil no puede con VP9 ni AV1.
fmt() { echo "bestvideo[height<=$1][vcodec^=avc1]+bestaudio[ext=m4a]/best[height<=$1][vcodec^=avc1]/bestvideo[height<=$1]+bestaudio/best[height<=$1]/worst"; }
q=$(zenity --entry --title="YouTube ligero" --width=420 --text="Escribe qué quieres ver (o pega un enlace de YouTube):") || exit 0
[ -z "$q" ] && exit 0
if echo "$q" | grep -qE '^https?://'; then url="$q"; else
  T=$(mktemp); ( yt-dlp --flat-playlist --print "%(id)s|%(title)s" "ytsearch12:$q" > "$T" 2>/dev/null; echo 100 ) | zenity --progress --pulsate --auto-close --no-cancel --text="Buscando «$q»…" --title="YouTube ligero"
  lista=$(cat "$T"); rm -f "$T"
  [ -z "$lista" ] && { zenity --error --text="No he encontrado nada (¿hay internet?)"; exit 0; }
  id=$(echo "$lista" | awk -F'|' '{print $1; sub(/^[^|]*\|/,""); print}' | zenity --list --title="YouTube ligero" --width=640 --height=420 --text="Elige un vídeo:" --column=id --column="Vídeo" --hide-column=1 --print-column=1) || exit 0
  [ -z "$id" ] && exit 0; url="https://www.youtube.com/watch?v=$id"
fi
ULT=~/.config/nova-yt-calidad; c=$(cat "$ULT" 2>/dev/null || echo 240)
cal=$(zenity --list --radiolist --title="YouTube ligero" --width=420 --height=340 --text="¿Con qué calidad? (cuanto más baja, más fluido)" --column="" --column="Calidad" --column="" \
  $( for h in 144 240 360 480 720 1080; do [ "$h" = "$c" ] && echo TRUE || echo FALSE; echo "$h"; case $h in 144) echo "La más fluida";; 240) echo "Recomendada en este portátil";; 360) echo "Buena, puede ir algo justa";; 480) echo "Puede ir a tirones";; *) echo "Va a ir a tirones";; esac; done ) --print-column=2) || exit 0
[ -z "$cal" ] && cal=240; mkdir -p ~/.config; echo "$cal" > "$ULT"
# controles: volumen con flechas arriba/abajo, + y -, o la rueda del ratón; calidad con las teclas 1 a 6
IN=~/.config/nova-yt-input.conf
{
  echo 'UP add volume 5'; echo 'DOWN add volume -5'; echo '+ add volume 5'; echo '- add volume -5'
  echo 'WHEEL_UP add volume 5'; echo 'WHEEL_DOWN add volume -5'; echo 'm cycle mute'; echo 'SPACE cycle pause'; echo 'q quit'; echo 'ESC quit'
  echo 'RIGHT seek 10'; echo 'LEFT seek -10'; echo 'f cycle fullscreen'
  n=1; for h in 144 240 360 480 720 1080; do
    echo "$n set ytdl-format \"$(fmt $h)\" ; set start \"\${=time-pos}\" ; loadfile \"\${path}\" ; show-text \"Calidad ${h}p (cargando...)\" 3000"; n=$((n+1))
  done
  echo 'h show-text "Volumen: flechas arriba/abajo o + -   ·   Calidad: 1=144p 2=240p 3=360p 4=480p 5=720p 6=1080p   ·   Pausa: espacio   ·   Salir: Q" 6000'
} > "$IN"
exec mpv --fs --hwdec=no --vo=xv,x11 --profile=fast --framedrop=vo --vd-lavc-skiploopfilter=all --vd-lavc-fast \
  --cache=yes --demuxer-max-bytes=30MiB --volume=80 --volume-max=150 --input-conf="$IN" \
  --osd-playing-msg="Volumen: flechas arriba/abajo  ·  Calidad: teclas 1-6 (144p a 1080p)  ·  Ayuda: H  ·  Salir: Q" --osd-duration=5000 \
  --ytdl-format="$(fmt $cal)" "$url"
'''

def escribir(p, txt, modo=0o644):
    try:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        if leer(p) != txt: open(p, 'w').write(txt)
        os.chmod(p, modo)
    except Exception as e: print('escribir', p, e)

MEM_SH = r"""#!/bin/bash
# 💾 Memoria extra en el disco duro (NOVA OS)
U=http://127.0.0.1:8080/__nova/memoria-extra
est() { wget -qO- "$U$1" 2>/dev/null | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d["estado"]+"|"+str(d.get("pct",0))+"|"+d.get("msg","")+"|"+str(d.get("usada",0))+"|"+d.get("disco",""))' 2>/dev/null; }
IFS='|' read e p m u d <<< "$(est '')"
if [ "$e" = encendida ]; then
  zenity --question --title="Memoria extra" --width=420 --text="La memoria extra de 4 GB está ENCENDIDA en: $d\n(ahora mismo se usan $u MB del disco)\n\n¿Quieres apagarla? Apágala siempre ANTES de desenchufar el disco." --ok-label="Apagar" --cancel-label="Dejarla encendida" || exit 0
  est '?accion=off' >/dev/null
else
  zenity --question --title="Memoria extra" --width=440 --text="Usar 4 GB de tu disco duro como memoria extra.\n\n• Solo se usa cuando la memoria normal ya está llena.\n• Es más lenta que la memoria normal, pero evita que se cierren cosas.\n• ¡No desenchufes el disco mientras esté encendida!\n\n¿La enciendo?" --ok-label="Encender" --cancel-label="Cancelar" || exit 0
  est '?accion=on' >/dev/null
fi
( while sleep 1; do IFS='|' read e p m u d <<< "$(est '')"; echo "$p"; echo "# $m"; case "$e" in encendida|apagada|error) break;; esac; done ) | zenity --progress --title="Memoria extra" --width=420 --auto-close --no-cancel --percentage=0
IFS='|' read e p m u d <<< "$(est '')"
if [ "$e" = error ]; then zenity --error --width=400 --text="$m"; else zenity --info --width=380 --text="$m"; fi
"""

def ajustes_escritorio():
    # Chromium del escritorio: menos procesos y menos memoria (las páginas ya no se quedan colgadas)
    escribir('/etc/chromium.d/nova-ligero', 'export CHROMIUM_FLAGS="$CHROMIUM_FLAGS --renderer-process-limit=2 --enable-low-end-device-mode --process-per-site --disk-cache-size=33554432 --disable-background-networking --disable-features=Translate,OptimizationHints,MediaRouter"\n')
    # bloqueador de anuncios (uBlock Origin Lite): YouTube y muchas webs pesan muchísimo menos
    escribir('/etc/chromium/policies/managed/nova.json', json.dumps({
        'ExtensionInstallForcelist': ['ddkjiahejlhfcafbddmgiahcphecmpfh;https://clients2.google.com/service/update2/crx'],
        'BackgroundModeEnabled': False, 'MetricsReportingEnabled': False, 'TranslateEnabled': False}))
    # earlyoom: si se acaba la memoria cierra la pestaña más pesada en vez de congelar el portátil horas
    escribir('/etc/default/earlyoom', 'EARLYOOM_ARGS="-r 0 -m 6 -s 15 --prefer \'(npm|node|mpv)$\' --avoid \'(^|/)(Xorg|openbox|lxpanel|lxsession|pcmanfm|python3|pulseaudio)$\'"\n')
    if shutil.which('earlyoom'):
        subprocess.run(['systemctl', 'enable', '--now', 'earlyoom.service'], capture_output=True)
        subprocess.run(['systemctl', 'restart', 'earlyoom.service'], capture_output=True)
    escribir('/opt/nova/youtube-ligero.sh', YT_LIGERO, 0o755)
    escribir('/opt/nova/memoria-extra.sh', MEM_SH, 0o755)
    escribir('/usr/share/applications/memoria-extra.desktop', '[Desktop Entry]\nType=Application\nName=Memoria extra (disco)\nComment=Usar 4 GB del disco duro como memoria\nIcon=drive-harddisk\nExec=/opt/nova/memoria-extra.sh\nCategories=System;\nTerminal=false\n')
    escribir('/usr/share/applications/youtube-ligero.desktop', '[Desktop Entry]\nType=Application\nName=YouTube ligero\nComment=Ver vídeos de YouTube sin que se cuelgue\nIcon=mpv\nExec=/opt/nova/youtube-ligero.sh\nCategories=AudioVideo;Video;\nTerminal=false\n')

def bajar_ytdlp():
    p = '/usr/local/bin/yt-dlp'
    try:
        if os.path.exists(p) and time.time() - os.path.getmtime(p) < 7 * 86400: return
        urllib.request.urlretrieve('https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp', p + '.tmp')
        if os.path.getsize(p + '.tmp') > 1000000: os.replace(p + '.tmp', p); os.chmod(p, 0o755)
    except Exception as e: print('yt-dlp', e)

# ---------------- Claude Code en el terminal ----------------
# El portátil es de 32 bits: la versión actual de Claude Code no funciona en él, pero la 2.1.112 (la última
# hecha solo en JavaScript) sí, con el Node 18 de Debian. Las actualizaciones automáticas van apagadas porque
# las versiones nuevas son de 64 bits y lo romperían.
CC_VER = '2.1.112'
CC_DIR = '/opt/nova/claude-code'
CC_JS = CC_DIR + '/lib/node_modules/@anthropic-ai/claude-code/cli.js'
CC_WRAP = """#!/bin/sh
# Claude Code en NOVA OS (versión %s, la última que funciona en procesadores de 32 bits)
export DISABLE_AUTOUPDATER=1 USE_BUILTIN_RIPGREP=0
exec node --max-old-space-size=320 %s "$@"
""" % (CC_VER, CC_JS)
CC_LANZA = """#!/bin/bash
# Abre Claude Code en una carpeta de proyectos (la primera vez te pide iniciar sesión)
mkdir -p ~/Proyectos && cd ~/Proyectos
echo "=== Claude Code en NOVA OS ==="
echo "Estás en la carpeta Proyectos. Escribe lo que quieras pedir y pulsa Enter."
echo "La primera vez: elige iniciar sesión, abre el enlace en el navegador y pega aquí el código."
echo "Para salir: escribe /exit"
echo
claude
echo; read -p "Claude Code se ha cerrado. Pulsa Enter para cerrar esta ventana."
"""
def instalar_claude_code():
    if os.path.exists(CC_JS) and leer('/usr/local/bin/claude') == CC_WRAP: return True
    import platform
    env = dict(os.environ, DEBIAN_FRONTEND='noninteractive', HOME='/root')
    if not shutil.which('node') or not shutil.which('npm') or not shutil.which('rg'):
        subprocess.run(LENTO + ['apt-get', 'install', '-y', '--no-install-recommends', 'nodejs', 'npm', 'ripgrep', 'git', 'ca-certificates'], env=env, timeout=3600, capture_output=True)
    if not shutil.which('npm'): return False
    r = subprocess.run(LENTO + ['npm', 'install', '-g', '--prefix', CC_DIR, '--no-audit', '--no-fund', '--omit=optional', '@anthropic-ai/claude-code@' + CC_VER], env=env, timeout=1800, capture_output=True, text=True)
    if not os.path.exists(CC_JS): print('claude-code', r.stderr[-300:]); return False
    escribir('/usr/local/bin/claude', CC_WRAP, 0o755)
    escribir('/opt/nova/claude-code.sh', CC_LANZA, 0o755)
    escribir('/usr/share/applications/claude-code.desktop', '[Desktop Entry]\nType=Application\nName=Claude Code\nComment=Claude Code en el terminal\nIcon=utilities-terminal\nExec=lxterminal --title="Claude Code" -e /opt/nova/claude-code.sh\nCategories=Development;\nTerminal=false\n')
    return True

def en_escritorio():
    return subprocess.run(['pgrep', '-x', 'lxsession'], capture_output=True).returncode == 0

def mejorar_escritorio():
    # para quien ya tenía el escritorio: instala lo nuevo cuando estás EN EL ESCRITORIO (nunca mientras juegas en la consola)
    if not shutil.which('startlxde'): return
    ajustes_escritorio(); preparar_escritorio()
    for i in range(100000):
        if not en_escritorio(): time.sleep(20); continue
        if all(shutil.which(c) for c in ('earlyoom', 'mpv', 'zenity', 'udisksctl')) and os.path.exists('/usr/local/bin/yt-dlp') and os.path.exists(CC_JS): instalar_claude_code(); preparar_escritorio(); break
        try:
            urllib.request.urlopen('https://deb.debian.org', timeout=8)
            env = dict(os.environ, DEBIAN_FRONTEND='noninteractive')
            subprocess.run(['apt-get', 'update'], env=env, timeout=900, capture_output=True)
            subprocess.run(LENTO + ['apt-get', 'install', '-y', '--no-install-recommends'] + PAQ_EXTRA, env=env, timeout=3600, capture_output=True)
            bajar_ytdlp(); ajustes_escritorio(); instalar_claude_code(); preparar_escritorio()
        except Exception as e: print('mejorar_escritorio', e)
        time.sleep(60)
    if en_escritorio(): bajar_ytdlp()

def preparar_escritorio():
    """Deja el escritorio listo: icono y menú para volver a NOVA."""
    u, uid = usuario()
    try:
        import pwd; h = pwd.getpwnam(u).pw_dir
    except Exception: h = '/home/' + u
    entrada = '[Desktop Entry]\nType=Application\nName=Volver a NOVA\nComment=Cierra el escritorio y vuelve a la consola\nIcon=/opt/nova/logo.png\nExec=/opt/nova/volver-nova.sh\nCategories=System;\nTerminal=false\n'
    open('/opt/nova/volver-nova.sh', 'w').write('#!/bin/sh\n# Cierra el escritorio: la consola NOVA se vuelve a abrir sola\npkill -u "$(id -u)" -x lxsession; pkill -u "$(id -u)" -x openbox; pkill -u "$(id -u)" -x lxpanel\n')
    os.chmod('/opt/nova/volver-nova.sh', 0o755)
    try: open('/usr/share/applications/volver-nova.desktop', 'w').write(entrada)
    except Exception as e: print('menu', e)
    cfg = {
        '.config/pcmanfm/LXDE/pcmanfm.conf': '[config]\nbm_open_method=0\n\n[volume]\nmount_on_startup=1\nmount_removable=1\nautorun=0\n\n[ui]\nshow_hidden=0\n',
        '.config/pcmanfm/LXDE/desktop-items-0.conf': '[*]\nwallpaper_mode=color\ndesktop_bg=#0b1730\ndesktop_fg=#ffffff\ndesktop_shadow=#000000\nshow_documents=0\nshow_trash=1\nshow_mounts=1\n',
    }
    for rel, txt in cfg.items():
        p = os.path.join(h, rel)
        if os.path.exists(p) and rel.endswith('desktop-items-0.conf') and 'show_mounts=1' in leer(p): continue
        try:
            os.makedirs(os.path.dirname(p), exist_ok=True)
            if rel.endswith('pcmanfm.conf') and os.path.exists(p) and 'mount_removable=1' in leer(p): continue
            open(p, 'w').write(txt)
            for q in (os.path.dirname(os.path.dirname(os.path.dirname(p))), os.path.dirname(os.path.dirname(p)), os.path.dirname(p), p): os.chown(q, uid, uid)
        except Exception as e: print('pcmanfm', e)
    for d in ('Escritorio', 'Desktop'):
        try:
            p = os.path.join(h, d); os.makedirs(p, exist_ok=True)
            f = os.path.join(p, 'volver-nova.desktop'); open(f, 'w').write(entrada); os.chmod(f, 0o755)
            os.chown(p, uid, uid); os.chown(f, uid, uid)
            mx = leer('/usr/share/applications/memoria-extra.desktop')
            if mx:
                f4 = os.path.join(p, 'memoria-extra.desktop'); open(f4, 'w').write(mx); os.chmod(f4, 0o755); os.chown(f4, uid, uid)
            c = leer('/usr/share/applications/claude-code.desktop')
            if c and os.path.exists(CC_JS):
                f3 = os.path.join(p, 'claude-code.desktop'); open(f3, 'w').write(c); os.chmod(f3, 0o755); os.chown(f3, uid, uid)
            y = leer('/usr/share/applications/youtube-ligero.desktop')
            if y and shutil.which('mpv'):
                f2 = os.path.join(p, 'youtube-ligero.desktop'); open(f2, 'w').write(y); os.chmod(f2, 0o755); os.chown(f2, uid, uid)
        except Exception as e: print('icono', e)

def instalar_escritorio():
    ESC.update(estado='instalando', msg='Descargando el escritorio (unos 150 MB)…')
    try:
        env = dict(os.environ, DEBIAN_FRONTEND='noninteractive')
        subprocess.run(['apt-get', 'update'], env=env, timeout=900, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        ESC['msg'] = 'Instalando el escritorio… (5-15 minutos)'
        r = subprocess.run(LENTO + ['apt-get', 'install', '-y', '--no-install-recommends'] + PAQ_ESCRITORIO + PAQ_EXTRA, env=env, timeout=3600, capture_output=True, text=True)
        if not shutil.which('startlxde'):
            ESC.update(estado='error', msg=('No se pudo instalar. ¿Hay internet? ' + (r.stderr or '')[-160:]).strip()); return
        bajar_ytdlp(); ajustes_escritorio(); preparar_escritorio()
        ESC.update(estado='listo', msg='¡Escritorio instalado! Pulsa otra vez Alt + Shift.')
    except Exception as e:
        ESC.update(estado='error', msg='Error al instalar: ' + str(e)[:120])

def ir_al_escritorio():
    u, uid = usuario()
    try:
        import pwd; h = pwd.getpwnam(u).pw_dir
    except Exception: h = '/home/' + u
    preparar_escritorio()
    f = os.path.join(h, '.nova-escritorio'); open(f, 'w').write('1'); os.chown(f, uid, uid)
    subprocess.Popen(['pkill', '-f', 'chromium'])

# ---------------- 💾 Memoria extra en el disco duro (swap de 4 GB) ----------------
# Solo se usa cuando la RAM y la memoria comprimida (zram) ya están llenas. Es mucho más lenta que la RAM,
# pero evita que se cierren cosas por falta de memoria. ¡No desenchufar el disco mientras está encendida!
MEM = {'estado': 'apagada', 'pct': 0, 'msg': '', 'disco': '', 'usada': 0}
MEM_NOMBRE = 'NOVA-memoria-extra.swap'
MEM_MARCA = '/opt/nova/.memoria-extra'

def mem_discos():
    try: d = json.loads(cmd(['lsblk', '-J', '-b', '-o', 'NAME,PATH,SIZE,FSTYPE,MOUNTPOINT,RM,TRAN,TYPE,LABEL,PKNAME'], 10))
    except Exception: return []
    raiz = os.path.basename(os.path.realpath([l.split()[0] for l in leer('/proc/mounts').splitlines() if l.split()[1] == '/'][0]))
    out = []
    def ver(n, usb):
        usb = usb or n.get('tran') == 'usb' or str(n.get('rm')) in ('1', 'True', 'true')
        if n.get('type') == 'part' and usb and (n.get('fstype') or '') in ('ntfs', 'exfat', 'vfat', 'ext4', 'ext3', 'ext2', 'btrfs', 'xfs') and not raiz.startswith((n.get('pkname') or 'zz')):
            out.append(n)
        for c in n.get('children') or []: ver(c, usb)
    for n in d.get('blockdevices', []):
        if raiz.startswith(n.get('name', 'zz')): continue
        ver(n, False)
    return sorted(out, key=lambda n: -int(n.get('size') or 0))

def mem_montar(n):
    dev, fs = n['path'], n['fstype']
    for l in leer('/proc/mounts').splitlines():
        p = l.split()
        if p[0] == dev:
            if p[2] != 'fuseblk': return p[1].replace('\\040', ' ')
            # montado con ntfs-3g (FUSE): para memoria no es seguro; se vuelve a montar con el driver del núcleo
            if subprocess.run(['umount', p[1].replace('\\040', ' ')], capture_output=True).returncode != 0:
                raise Exception('El disco se está usando: cierra las carpetas y programas que tengan algo abierto del disco y vuelve a probar.')
    mp = '/run/nova-mem/' + os.path.basename(dev); os.makedirs(mp, exist_ok=True)
    t = {'ntfs': 'ntfs3'}.get(fs, fs)
    o = 'rw,uid=1000,gid=1000' if t in ('ntfs3', 'exfat', 'vfat') else 'rw'
    r = subprocess.run(['mount', '-t', t, '-o', o, dev, mp], capture_output=True, text=True)
    if r.returncode != 0:
        if t == 'ntfs3': raise Exception('El disco no se quitó bien la última vez en Windows. Conéctalo a Windows, ábrelo y usa "Expulsar" antes de desenchufarlo; luego vuelve a probar aquí.')
        raise Exception('No he podido abrir el disco: ' + (r.stderr or '').strip()[:120])
    return mp

def mem_loop_activo():
    for l in leer('/proc/swaps').splitlines()[1:]:
        p = l.split()
        if p and p[0].startswith('/dev/loop'):
            bf = leer('/sys/block/%s/loop/backing_file' % os.path.basename(p[0])).strip()
            if bf.endswith(MEM_NOMBRE): return p[0], int(p[3]) // 1024, bf
    return None

def mem_estado():
    a = mem_loop_activo()
    if a: MEM.update(estado='encendida', usada=a[1], disco=MEM.get('disco') or os.path.dirname(a[2]))
    elif MEM['estado'] == 'encendida': MEM.update(estado='apagada', usada=0)
    return dict(MEM)

def mem_encender():
    try:
        if mem_loop_activo(): MEM['estado'] = 'encendida'; return
        MEM.update(estado='creando', pct=0, msg='Buscando el disco duro…')
        subprocess.run(['sync'], capture_output=True, timeout=120)
        discos = mem_discos()
        if not discos: MEM.update(estado='error', msg='No encuentro ningún disco duro o pendrive conectado por USB.'); return
        n = discos[0]
        MEM['msg'] = 'Abriendo el disco ' + (n.get('label') or n['path']) + '…'
        mp = mem_montar(n)
        f = os.path.join(mp, MEM_NOMBRE)
        tam = (3990 if n['fstype'] == 'vfat' else 4096) * 1048576      # en FAT32 un archivo no puede pasar de 4 GB
        MEM['disco'] = (n.get('label') or os.path.basename(n['path'])) + ' (' + str(int(n['size']) // 1000000000) + ' GB)'
        if not os.path.exists(f) or os.path.getsize(f) != tam:
            st = os.statvfs(mp)
            if st.f_bavail * st.f_frsize < tam + 512 * 1048576:
                MEM.update(estado='error', msg='El disco no tiene 4,5 GB libres.'); return
            ok = False
            if n['fstype'] in ('ext4', 'xfs', 'btrfs'):     # en estos discos se reserva al instante
                ok = subprocess.run(['fallocate', '-l', str(tam), f], capture_output=True, timeout=120).returncode == 0
            if not ok:
                # NTFS / exFAT / FAT32: se escribe de 4 en 4 MB, vaciando la memoria cada 64 MB (si no, el portátil se queda sin RAM)
                trozo = b'\0' * (4 * 1048576); total = tam // len(trozo); t0 = time.time()
                fd = os.open(f + '.tmp', os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
                try:
                    for i in range(total):
                        os.write(fd, trozo)
                        if i % 16 == 15:
                            os.fdatasync(fd)
                            try: os.posix_fadvise(fd, 0, 0, os.POSIX_FADV_DONTNEED)
                            except Exception: pass
                            hecho = (i + 1) * 4; v = hecho / max(1, time.time() - t0)
                            MEM['pct'] = int((i + 1) * 100 / total)
                            MEM['msg'] = 'Preparando 4 GB en el disco (solo la primera vez): %d de 4096 MB · faltan unos %d min' % (hecho, max(1, int((4096 - hecho) / max(v, 1) / 60) + 1))
                    os.fdatasync(fd)
                finally: os.close(fd)
                os.replace(f + '.tmp', f)
        MEM.update(pct=100, msg='Encendiendo la memoria extra…')
        subprocess.run(['modprobe', 'loop'], capture_output=True)
        os.chmod(f, 0o600)
        loop = cmd(['losetup', '-f', '--show', f], 20).strip()
        if not loop.startswith('/dev/loop'): MEM.update(estado='error', msg='No he podido preparar la memoria extra.'); return
        subprocess.run(['mkswap', loop], capture_output=True)
        r = subprocess.run(['swapon', '-p', '10', loop], capture_output=True, text=True)
        if r.returncode != 0:
            subprocess.run(['losetup', '-d', loop], capture_output=True)
            MEM.update(estado='error', msg='No he podido encender la memoria extra: ' + (r.stderr or '')[:100]); return
        open(MEM_MARCA, 'w').write(n['path'])
        MEM.update(estado='encendida', msg='¡4 GB de memoria extra encendidos!', usada=0)
    except Exception as e:
        MEM.update(estado='error', msg=str(e)[:220])

def mem_apagar():
    try:
        MEM.update(estado='apagando', msg='Pasando lo que hay en el disco a la memoria… (puede tardar un poco)')
        a = mem_loop_activo()
        if a:
            r = subprocess.run(['swapoff', a[0]], capture_output=True, text=True, timeout=900)
            if r.returncode != 0:
                MEM.update(estado='encendida', msg='No se puede apagar ahora: falta memoria. Cierra algún programa y vuelve a probar.'); return
            subprocess.run(['losetup', '-d', a[0]], capture_output=True)
            subprocess.run(['sync'], capture_output=True)
        try: os.remove(MEM_MARCA)
        except Exception: pass
        MEM.update(estado='apagada', msg='Memoria extra apagada. Ya puedes desenchufar el disco.', usada=0)
    except Exception as e:
        MEM.update(estado='error', msg=str(e)[:200])

def mem_al_encender():   # si estaba encendida, se vuelve a encender sola al arrancar (si el disco está puesto)
    time.sleep(90)
    if os.path.exists(MEM_MARCA) and not mem_loop_activo(): mem_encender()

def ajuste_arranque():   # el arreglo del arranque lento se pone ya, sin esperar al siguiente encendido
    try:
        if not os.path.exists('/opt/nova/.ajustes-4'):
            subprocess.run(['bash', '-c', "sed -n '/ajustes-4/,$p' /opt/nova/aplicar.sh | bash"], timeout=120)
    except Exception as e:
        print('ajuste_arranque', e)
if os.environ.pop('NOVA_TRAS_ACTUALIZAR', None):
    threading.Thread(target=ajuste_arranque, daemon=True).start()   # recién actualizado sin apagar: deja el sonido bien puesto
    threading.Thread(target=lambda: (time.sleep(6), arreglar_sonido()), daemon=True).start()
threading.Timer(25, mejorar_escritorio).start()
threading.Thread(target=mem_al_encender, daemon=True).start()   # escritorio: discos, memoria y YouTube ligero
S(('127.0.0.1', 8080), H).serve_forever()
