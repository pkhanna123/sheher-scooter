# OSM -> compact city files (metres), with a real route through real roads. (c) OpenStreetMap contributors, ODbL
import glob,json,math,heapq,xml.etree.ElementTree as E,collections
CF={
'saharanpur':dict(o=(29.9660,77.5480),way=[(29.9618,77.5418),(29.9697,77.5538)]),
'ghaziabad':dict(src='indirapuram',o=(28.6385,77.3705),way=[(28.6330,77.3667),(28.6414,77.3770)]),
'noida':dict(o=(28.5690,77.3230),way=[(28.5653,77.3166),(28.56825,77.32495),(28.5736,77.3232)]),
}
WD={'motorway':15,'trunk':14,'primary':11,'secondary':9.5,'tertiary':8,'primary_link':7,'secondary_link':7,'tertiary_link':6.5,'trunk_link':7,'motorway_link':7,'unclassified':6.5,'residential':5.5,'living_street':5,'service':4.2}
def seg(p,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]; L=dx*dx+dy*dy; t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L)) if L else 0
    return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)
rep={}
for k,c in CF.items():
    la0,lo0=c['o']; kx=111320*math.cos(math.radians(la0)); P=lambda la,lo:(round((lo-lo0)*kx,1),round(-(la-la0)*110574*1.0024,1))
    N={};W={}
    for fn in sorted(glob.glob(f"data/{c.get('src',k)}_*.osm")):
        for w in E.parse(fn).getroot():
            t={x.get('k'):x.get('v') for x in w.findall('tag')}
            if w.tag=='node': N[w.get('id')]=(P(float(w.get('lat')),float(w.get('lon'))),t)
            elif w.tag=='way': W[w.get('id')]=([n.get('ref') for n in w.findall('nd')],t)
    roads=[];G=collections.defaultdict(list);nmain=set();metro=[];B=[]
    R=1250
    for i,(nd,t) in W.items():
        h=t.get('highway'); pts=[N[n][0] for n in nd if n in N]
        if not pts: continue
        near=min(math.hypot(*p) for p in pts)<R
        if h in WD and near and t.get('area')!='yes':
            ow=t.get('oneway') in('yes','1','true') or h=='motorway'; lay=int(float(t.get('layer','0') or 0))
            if t.get('oneway')=='-1': nd=nd[::-1]; pts=pts[::-1]; ow=True
            roads.append(dict(c=h,w=WD[h],n=t.get('name') or '',o=int(ow),b=int(t.get('bridge') is not None and lay>0),u=int(t.get('tunnel') is not None or lay<0),p=pts))
            if h not in('service','living_street') and lay>=0 and t.get('tunnel') is None:
                f=1.0 if h in('trunk','primary','secondary','tertiary') else 1.15 if 'link' in h else 1.6 if h=='unclassified' else 2.6
                if t.get('bridge') and lay>0: f=1.4
                q=[n for n in nd if n in N]
                for a,b in zip(q,q[1:]):
                    d=math.dist(N[a][0],N[b][0])*f; G[a].append((b,d)); nmain|={a,b}
                    if not ow: G[b].append((a,d))
        elif t.get('railway')=='subway' and t.get('bridge') and near: metro.append(pts)
        elif 'building' in t and near and len(pts)>3:
            lv=float(t.get('building:levels','0').split(';')[0] or 0) if t.get('building:levels','0').replace('.','').isdigit() else 0
            hh=t.get('height','').replace('m','').strip(); hh=float(hh) if hh.replace('.','').isdigit() else lv*3.1
            B.append(dict(p=pts[:-1],h=round(hh,1),n=t.get('name') or '',k=t.get('building')))
    def snap(ll):
        p=P(*ll); return min((n for n in nmain if G[n]),key=lambda n:math.dist(N[n][0],p))
    def near5(ll):
        p=P(*ll); return sorted((n for n in nmain if G[n]),key=lambda n:math.dist(N[n][0],p))[:9]
    path=[]
    for w0,w1 in zip(c['way'],c['way'][1:]):
        best=None
        for s0 in ([path[-1]] if path else near5(w0)):
            D={s0:0};pr={};H=[(0,s0)]
            while H:
                d,u=heapq.heappop(H)
                if d>D[u]: continue
                for v,l in G[u]:
                    if d+l<D.get(v,1e9): D[v]=d+l;pr[v]=u;heapq.heappush(H,(d+l,v))
            for e in near5(w1):
                if e in D and (best is None or D[e]<best[0]):
                    q=[e]
                    while q[-1]!=s0: q.append(pr[q[-1]])
                    best=(D[e],q[::-1])
        path+=best[1][1 if path else 0:]
    rt=[N[n][0] for n in path]; L=sum(math.dist(a,b) for a,b in zip(rt,rt[1:]))
    # width + name along the route
    wn={}
    for i,(nd,t) in W.items():
        if t.get('highway') in WD:
            for a,b in zip(nd,nd[1:]): wn[(a,b)]=wn[(b,a)]=(WD[t['highway']],t.get('name') or '',int(t.get('oneway')=='yes'))
    rw=[wn.get(e,(7,'',1)) for e in zip(path,path[1:])]
    keep=[]
    for b in B:
        d=min(seg(p,a,q) for p in b['p'] for a,q in zip(rt,rt[1:]))
        if d<7: continue
        keep.append(b)
    poi=[dict(n=t['name'],p=p) for p,t in N.values() if 'name' in t and ('shop' in t or 'amenity' in t) and math.hypot(*p)<R]
    json.dump(dict(o=c['o'],roads=roads,route=rt,rw=rw,metro=metro,b=keep,poi=poi[:260]),open(f'data/{k}.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    print(k,'roads',len(roads),'buildings',len(keep),'route m',round(L),'metro',len(metro),[(x[0],x[1]) for x in dict.fromkeys(rw)])
