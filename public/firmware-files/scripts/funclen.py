import re,sys,os
root,lst=sys.argv[1],sys.argv[2]
defre=re.compile(r'^(?!\s)(?!typedef|#)[A-Za-z_][^;=]*?\b([A-Za-z_]\w*)\s*\([^;]*$')
out=[]
for f in [l.strip()[2:] for l in open(lst)]:
    if not f.endswith(('.c','.h')): continue
    L=open(os.path.join(root,f),errors='replace').read().split('\n')
    i=0
    while i<len(L):
        m=defre.match(L[i])
        if m and m.group(1) not in ('if','for','while','switch'):
            j=i
            while j<len(L) and j<i+6 and '{' not in L[j]: j+=1
            if j<len(L) and L[j].startswith('{') or (j<len(L) and L[j].rstrip().endswith('{') and j==i):
                k=j+1
                while k<len(L) and not L[k].startswith('}'): k+=1
                out.append((k-i+1,f,i+1,m.group(1))); i=k
        i+=1
out.sort(reverse=True)
n=len(out); print('functions',n,'>100 lines',sum(1 for o in out if o[0]>100),'>200',sum(1 for o in out if o[0]>200))
for o in out[:10]: print(o)
