# real roads + buildings from OpenStreetMap (ODbL), three centres
import urllib.request as r,concurrent.futures as f,os
os.makedirs('data',exist_ok=True)
C={'saharanpur':(29.9660,77.5480),'indirapuram':(28.6385,77.3705),'noida':(28.5690,77.3230)}
def one(k,i,j):
    la,lo=C[k]; s=.0065; w=.0075
    b=(lo+(i-1)*w,la+(j-1)*s,lo+i*w,la+j*s); fn=f'data/{k}_{i}{j}.osm'
    if not os.path.exists(fn):
        d=r.urlopen(r.Request('https://api.openstreetmap.org/api/0.6/map?bbox=%.5f,%.5f,%.5f,%.5f'%b,None,{'User-Agent':'city-map-demo/1.0'}),timeout=60).read(); open(fn,'wb').write(d)
    return fn,os.path.getsize(fn)
with f.ThreadPoolExecutor(2) as e:
    for x in e.map(lambda a:one(*a),[(k,i,j) for k in C for i in(0,1) for j in(0,1)]): print(x)
