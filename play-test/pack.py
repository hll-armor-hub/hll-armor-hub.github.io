"""python3 pack.py file file ... : rebuilds /home/user/pk (comparison page) from /home/user/g with these tank files ready"""
import re,sys,os,shutil
G='/home/user/g/';K='/home/user/pk/';L=sys.argv[1:]
h=open(G+'index.html').read();names=re.findall(r'<script src="([^"]+)"></script>',h);out=[';0;\nwindow.HDREADY='+repr(L)+';']
for n in names+['tanks-view.js']:
    out.append('//# '+n+'\n;'+open(G+n,encoding='utf-8').read()+'\n;')
open(K+'app.js','w',encoding='utf-8').write('\n'.join(out))
h=re.sub(r'<script src="[^"]+"></script>\n?','',h).replace('<!--VIEW-->','<script src="app.js"></script>')
h=re.sub(r'<title>.*?</title>','<title>Tanks, today and new</title>',h);h=re.sub(r'(<meta name="claude:search" content=")[^"]*','\\1A turnable 3D comparison of the tanks in a browser tank game: the simple ones in the game today beside new, more detailed metal ones. You pick a tank, drag to turn, zoom, change camouflage and gear, see it knocked out, run a speed test with 40 tanks, and drive the new one in a match.',h)
open(K+'index.html','w').write(h);D=K+'tankhd/';shutil.rmtree(D,ignore_errors=True);os.makedirs(D)
for f in L:shutil.copy(G+f'tankhd/{f}.1024.js',D);shutil.copy(G+f'tankhd/{f}.gear.js',D)
shutil.copy(G+'tankhd/gear.js',D);print(len(names),os.path.getsize(K+'app.js')>>20,'MB')
