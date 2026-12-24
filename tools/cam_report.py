import json, sys, numpy as np
m=json.load(open(sys.argv[1])); fps=m['fps']
p=np.array([f['cam'] for f in m['frames']]); l=np.array([f['look'] for f in m['frames']])
d=l-p; dist=np.linalg.norm(d,axis=1); f=d/dist[:,None]; T=np.arange(1,len(p))/fps
ang=np.degrees(np.arctan2(np.linalg.norm(np.cross(f[:-1],f[1:]),axis=1),(f[:-1]*f[1:]).sum(1)))
turn=ang*fps; v=np.diff(p,axis=0)*fps
tj=np.r_[0,np.linalg.norm(np.diff(np.diff(f,axis=0),axis=0),axis=1)]*57.3*fps
pj=np.r_[0,np.linalg.norm(np.diff(v,axis=0),axis=1)]/dist[1:]
def show(name,x,lim):
    idx=np.where(x>lim)[0]
    if len(idx)==0: print(name,'ok'); return
    groups=[]; s=idx[0]; prev=idx[0]
    for i in idx[1:]:
        if i-prev>6: groups.append((s,prev)); s=i
        prev=i
    groups.append((s,prev))
    print(name, len(idx), ' '.join(f"{T[a]:.2f}-{T[b]:.2f} max {x[a:b+1].max():.2f}" for a,b in groups))
show('turn',turn,10.); show('sudden turn',tj,2.); show('push',pj,.05)
