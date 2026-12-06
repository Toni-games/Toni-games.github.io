#!/usr/bin/env python3
# NOVA OS: sirve la consola en http://127.0.0.1:8080, deja que el botón ⏻ apague o reinicie el portátil
# y, si activas NOVA Connect en la consola, enseña los datos del portátil a otro ordenador de tu wifi (puerto 8765, con PIN).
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
        'dmesg': '\n'.join(cmd(['dmesg']).splitlines()[-20:]), 'disco': cmd(['df', '-h', '/']).splitlines()[-1:],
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

class LAN(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def enviar(self, code, body, tipo='application/json; charset=utf-8'):
        b = body.encode() if isinstance(body, str) else body
        self.send_response(code); self.send_header('Content-Type', tipo); self.send_header('Cache-Control', 'no-store')
        self.send_header('Access-Control-Allow-Origin', '*'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        if u.path == '/hola': return self.enviar(200, json.dumps({'nova': True, 'nombre': socket.gethostname()}))
        if u.path in ('/', '/index.html'): return self.enviar(200, leer(PANEL) or 'NOVA Connect', 'text/html; charset=utf-8')
        if q.get('pin', [''])[0] != CON['pin']:
            time.sleep(1); return self.enviar(403, '{"error":"PIN incorrecto"}')
        CON['clientes'][self.client_address[0]] = time.time()
        if u.path == '/datos': return self.enviar(200, json.dumps(datos()))
        if u.path == '/opciones':
            for k in ('escala', 'fondo', 'fps30', 'suave'):
                if k in q: v = q[k][0][:12]; (OPC.__setitem__(k, v) if v else OPC.pop(k, None))
            return self.enviar(200, json.dumps(OPC))
        if u.path == '/accion':
            c = ACCIONES.get(q.get('a', [''])[0])
            if not c: return self.enviar(404, '{"error":"no existe"}')
            subprocess.Popen(c); return self.enviar(200, '{"ok":true}')
        self.enviar(404, '{}')

class S(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True; allow_reuse_address = True

def connect_on():
    if CON['on']: return
    CON['pin'] = '%04d' % random.randint(0, 9999); CON['clientes'] = {}
    srv = S(('0.0.0.0', CONNECT_PORT), LAN); CON['srv'] = srv; CON['on'] = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()

def connect_off():
    if not CON['on']: return
    CON['on'] = False; srv = CON['srv']; CON['srv'] = None
    threading.Thread(target=lambda: (srv.shutdown(), srv.server_close()), daemon=True).start()

def connect_estado():
    vivos = [ip for ip, t in CON['clientes'].items() if time.time() - t < 6]
    return {'on': CON['on'], 'ip': mi_ip(), 'puerto': CONNECT_PORT, 'pin': CON['pin'] if CON['on'] else '', 'viendo': vivos}


# ---------------- servidor de la consola (solo dentro del portátil) ----------------
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=APP, **k)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def json(self, o):
        b = json.dumps(o).encode(); self.send_response(200); self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        if self.path.startswith('/__nova/fps'):
            try:
                n = min(int(self.headers.get('Content-Length') or 0), 2000)
                d = json.loads(self.rfile.read(n) or b'{}'); d['t'] = time.time(); FPS.clear(); FPS.update(d)
            except Exception: pass
            self.send_response(204); self.end_headers(); return
        self.send_response(404); self.end_headers()
    def do_GET(self):
        if self.path.startswith('/__nova/opciones'): return self.json(OPC)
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
        if self.path.startswith('/__nova/'):
            c = ORDENES.get(self.path[8:].split('?')[0])
            self.send_response(200 if c else 404); self.end_headers()
            if c: subprocess.Popen(c)
            return
        super().do_GET()

S(('127.0.0.1', 8080), H).serve_forever()
