import re,sys,os,collections
root,bsp,listfile=sys.argv[1],sys.argv[2],sys.argv[3]
names=set()
for base in (root,bsp):
    for dp,dn,fn in os.walk(base):
        names.update(fn)
proj=[l.strip()[2:] for l in open(listfile)]
cre=re.compile(r'/\*.*?\*/|//[^\n]*',re.S)
tot=0;miss=collections.Counter();where=collections.defaultdict(list)
for f in proj:
    txt=open(os.path.join(root,f),errors='replace').read()
    for m in cre.finditer(txt):
        for r in re.findall(r'\b([A-Za-z_][\w\-]*\.(?:c|h|S|py|ld))\b',m.group(0)):
            tot+=1
            if r not in names:
                miss[r]+=1; where[r].append(f"{f}:{txt.count(chr(10),0,m.start())+1}")
print('file refs in comments',tot,'to files not in fm1-base or felucca-bsp',sum(miss.values()),'distinct',len(miss))
for r,c in miss.most_common(40): print(c,r,where[r][:3])
