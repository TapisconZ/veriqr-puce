import json
import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get('PORT', 8000))
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, 'veriqr_db.json')
DB_LOCK = threading.Lock()


class VeriQRHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, ngrok-skip-browser-warning')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def do_GET(self):
        clean_path = self.path.split('?', 1)[0]
        if clean_path == '/api/db':
            with DB_LOCK:
                if not os.path.exists(DB_FILE):
                    self.send_response(404)
                    self.send_header('Content-Type', 'application/json; charset=utf-8')
                    self.send_header('Cache-Control', 'no-store')
                    self.end_headers()
                    self.wfile.write(b'{"error":"not_initialized"}')
                    return
                with open(DB_FILE, 'rb') as f:
                    data = f.read()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()

    def do_POST(self):
        clean_path = self.path.split('?', 1)[0]
        if clean_path == '/api/db':
            try:
                length = int(self.headers.get('Content-Length', '0'))
                if length <= 0 or length > 20 * 1024 * 1024:
                    self.send_response(400)
                    self.end_headers()
                    return
                raw = self.rfile.read(length)
                parsed = json.loads(raw.decode('utf-8'))
                formatted = json.dumps(parsed, ensure_ascii=False).encode('utf-8')
                with DB_LOCK:
                    tmp_file = DB_FILE + '.tmp'
                    with open(tmp_file, 'wb') as f:
                        f.write(formatted)
                    os.replace(tmp_file, DB_FILE)
                self.send_response(200)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Cache-Control', 'no-store')
                self.end_headers()
                self.wfile.write(b'{"ok":true}')
            except Exception as e:
                self.send_response(500)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.end_headers()
                self.wfile.write(json.dumps({'ok': False, 'error': str(e)}).encode('utf-8'))
            return
        self.send_response(404)
        self.end_headers()


if __name__ == '__main__':
    os.chdir(BASE_DIR)
    server = ThreadingHTTPServer(('0.0.0.0', PORT), VeriQRHandler)
    print('==============================================================')
    print(f'  VeriQR Servidor Sincronizado activo en http://localhost:{PORT}')
    print('  PC y Telefono (via ngrok) comparten la misma base de datos.')
    print('  NO CIERRES esta ventana durante la presentacion.')
    print('==============================================================')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nServidor detenido.')
