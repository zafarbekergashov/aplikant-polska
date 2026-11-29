import json,threading,time
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import os
ROOT='/home/claude/apl/mock/www'
tree={};ver=0;lock=threading.Lock()
def get(path):
    n=tree
    for p in [x for x in path.split('/') if x]:
        if not isinstance(n,dict) or p not in n: return None
        n=n[p]
    return n
def put(path,val):
    global tree
    ps=[x for x in path.split('/') if x]
    if not ps: tree=val or {};return
    n=tree
    for p in ps[:-1]:
        if not isinstance(n.get(p),dict): n[p]={}
        n=n[p]
    if val is None: n.pop(ps[-1],None)
    else: n[ps[-1]]=val
    prune(tree)
def prune(n):
    if isinstance(n,dict):
        for k in list(n):
            prune(n[k])
            if n[k]=={} : n.pop(k)
class H(SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def log_message(s,*a): pass
    def do_POST(s):
        global ver
        L=int(s.headers['Content-Length']);b=json.loads(s.rfile.read(L))
        with lock:
            op=b['op'];out={}
            if op=='get': out={'v':get(b['p']),'ver':ver,'t':time.time()*1000}
            elif op=='set': put(b['p'],b['v']);ver+=1
            elif op=='update':
                for k,v in b['v'].items(): put(b['p']+'/'+k,v)
                ver+=1
            elif op=='cas':
                cur=get(b['p'])
                if json.dumps(cur,sort_keys=True)==json.dumps(b['old'],sort_keys=True):
                    put(b['p'],b['v']);ver+=1;out={'ok':True}
                else: out={'ok':False,'cur':cur}
        d=json.dumps(out).encode();s.send_response(200);s.send_header('Content-Type','application/json');s.send_header('Content-Length',str(len(d)));s.end_headers();s.wfile.write(d)
ThreadingHTTPServer(('127.0.0.1',8796),H).serve_forever()
