"""可选本机入口。只开放解压目录，只绑定本机。"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript; charset=utf-8','.md':'text/plain; charset=utf-8','.json':'application/json; charset=utf-8'}
    def list_directory(self,path):
        self.send_error(404)
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
if __name__=='__main__':
    port=int(sys.argv[1]) if len(sys.argv)>1 else 8765
    with ThreadingHTTPServer(('127.0.0.1',port),partial(Handler,directory=str(root))) as server:
        print('请在本机打开 http://127.0.0.1:%d/   Ctrl+C 结束'%server.server_port,flush=True)
        try:server.serve_forever()
        except KeyboardInterrupt:pass
