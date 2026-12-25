import re,sys,os,collections
root,bsp,listfile=sys.argv[1],sys.argv[2],sys.argv[3]
proj=[l.strip()[2:] for l in open(listfile)]
defre=re.compile(r'^(?!\s)(?:static\s+|inline\s+|__attribute__\(\([^)]*\)\)\s+|const\s+|unsigned\s+|signed\s+|struct\s+\w+\s+|enum\s+\w+\s+|PLAT_RAM_CODE\s+)*[A-Za-z_][\w]*[\s\*]+\**([A-Za-z_]\w*)\s*\([^;]*$')
kw={'if','for','while','switch','return','sizeof'}
defs=[]
for f in proj:
    if not f.endswith('.c') and not f.endswith('.h'): continue
    for i,l in enumerate(open(os.path.join(root,f),errors='replace'),1):
        m=defre.match(l)
        if m and m.group(1) not in kw and not l.startswith('#') and not l.lstrip().startswith(('typedef','return','else')):
            defs.append((m.group(1),f,i,l.startswith('static')))
# corpus
words=collections.Counter()
for base in (root,bsp):
    for dp,dn,fn in os.walk(base):
        if '.git' in dp: continue
        for n in fn:
            if n.endswith(('.c','.h','.S','.s','.inc','.ld','.py','.js','.mjs','.toml','.sh','.html')):
                try: txt=open(os.path.join(dp,n),errors='replace').read()
                except: continue
                words.update(re.findall(r'[A-Za-z_]\w*',txt))
dead=[d for d in defs if words[d[0]]<=1]
print('defs',len(defs),'unreferenced',len(dead),'static_unref',sum(1 for d in dead if d[3]))
for d in dead: print(f"{d[1]}:{d[2]} {d[0]} {'static' if d[3] else ''}")
