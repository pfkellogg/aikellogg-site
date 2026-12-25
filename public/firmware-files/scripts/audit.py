import sys,re,os,hashlib,collections
files=[l.strip() for l in sys.stdin if l.strip()]
W=10
win=collections.defaultdict(list); lines={}
for f in files:
    try: L=open(f,errors='replace').read().split('\n')
    except: continue
    norm=[]
    for i,l in enumerate(L):
        s=re.sub(r'\s+','',re.sub(r'//.*','',l))
        if len(s)>3 and s not in('{','}','};'): norm.append((i,s))
    lines[f]=(len(L),norm)
    for k in range(len(norm)-W+1):
        h=hashlib.md5('\n'.join(x[1] for x in norm[k:k+W]).encode()).hexdigest()
        win[h].append((f,k))
dup=collections.defaultdict(set)
for h,occ in win.items():
    if len(occ)>1:
        for f,k in occ:
            for j in range(k,k+W): dup[f].add(j)
tot=sum(len(n) for _,n in lines.values()); d=sum(len(v) for v in dup.values())
print(f"files {len(lines)} raw_lines {sum(a for a,_ in lines.values())} code_lines {tot} dup_code_lines {d} = {100*d/max(tot,1):.1f}%")
for f,v in sorted(dup.items(),key=lambda x:-len(x[1]))[:8]: print(f"  dup {len(v):5d}/{len(lines[f][1])} {f}")
# dead functions
src={f:open(f,errors='replace').read() for f in lines}
alltext='\n'.join(src.values())
defre=re.compile(r'^(?:static\s+|inline\s+|const\s+|unsigned\s+|signed\s+|struct\s+\w+\s*\*?\s*)*[A-Za-z_][\w\s\*]*?\b([A-Za-z_]\w*)\s*\([^;{)]*\)\s*\{',re.M)
dead=[]
for f,t in src.items():
    if not f.endswith(('.c','.inc','.cpp','.h')): continue
    for m in defre.finditer(t):
        n=m.group(1)
        if n in('if','for','while','switch','main','return','sizeof'): continue
        if len(re.findall(r'\b'+re.escape(n)+r'\b',alltext))<=1:
            dead.append(f"{f}:{t[:m.start()].count(chr(10))+1} {n}")
print("unreferenced functions:",len(dead))
for x in dead[:25]: print("  ",x)
if0=[]
for f,t in src.items():
    for i,l in enumerate(t.split('\n')):
        if re.match(r'\s*#\s*if\s+0\b',l): if0.append(f"{f}:{i+1}")
print("#if 0 blocks:",len(if0),if0[:10])
