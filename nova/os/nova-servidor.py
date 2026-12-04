#!/usr/bin/env python3
# NOVA OS: sirve la consola en http://127.0.0.1:8080 y deja que el botón ⏻ apague o reinicie el portátil
import http.server, socketserver, subprocess
APP = '/opt/nova/app'
ORDENES = {'apagar': ['systemctl', 'poweroff'], 'reiniciar': ['systemctl', 'reboot']}
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=APP, **k)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
    def do_GET(self):
        if self.path.startswith('/__nova/'):
            cmd = ORDENES.get(self.path[8:].split('?')[0])
            self.send_response(200 if cmd else 404); self.end_headers()
            if cmd: subprocess.Popen(cmd)
            return
        super().do_GET()
class S(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True; allow_reuse_address = True
S(('127.0.0.1', 8080), H).serve_forever()
