"""Exécute un fichier JSX dans l'After Effects ouvert, via le pont MCP du projet. python ae_run.py script.jsx   (vérifie toujours d'abord le projet ouvert)"""
import json, os, subprocess, sys, threading, queue, time
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); v = json.load(open(os.path.join(ROOT, '.mcp.json'), encoding='utf-8-sig'))['mcpServers']['after-effects']
p = subprocess.Popen([v['command']] + v['args'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL); q = queue.Queue(); threading.Thread(target=lambda: [q.put(l) for l in p.stdout], daemon=True).start(); n = 0
def send(m): p.stdin.write((json.dumps(m) + '\n').encode()); p.stdin.flush()
def rq(m, a, t=100):
    global n; n += 1; send({'jsonrpc': '2.0', 'id': n, 'method': m, 'params': a}); end = time.time() + t
    while time.time() < end:
        try: d = json.loads(q.get(timeout=max(.1, end - time.time())))
        except queue.Empty: break
        except ValueError: continue
        if d.get('id') == n: return d
    return {'error': 'délai dépassé'}
rq('initialize', {'protocolVersion': '2025-06-18', 'capabilities': {}, 'clientInfo': {'name': 'brodiro-run', 'version': '1'}}); send({'jsonrpc': '2.0', 'method': 'notifications/initialized'})
code = open(sys.argv[1], encoding='utf-8').read().replace('__ROOT__', ROOT.replace('\\', '/')); r = rq('tools/call', {'name': 'ae_run_jsx', 'arguments': {'code': code, 'args': {}, 'mode': 'unsafe', 'description': os.path.basename(sys.argv[1])}}); x = r.get('result', r)
print('\n'.join(c.get('text', '') for c in x.get('content', [])) if 'content' in x else json.dumps(x)); p.stdin.close()
try: p.wait(5)
except Exception: p.terminate()
