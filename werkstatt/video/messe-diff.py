"""Restversatz nach dem Ausrichten: wendet die CSS-Lagekorrektur (Maßstab 0,9899, +2,5 px, +3,2 px) auf das Videobild an und misst die Verschiebung
von Wandstreifen (Fugen, Laterne, Rahmen) gegen das Szenenbild mit Phasenkorrelation, vorher und nachher; schreibt ein Differenzbild.
Aufruf: python3 messe-diff.py <szene.jpg> <videobild.png> <diff-vorher.png> <diff-nachher.png>   (beide 1280x714)"""
import cv2,numpy as np,sys,json
a=cv2.imread(sys.argv[1]);b=cv2.imread(sys.argv[2])
s,tx,ty=.9899,2.5,3.2
M=np.float32([[s,0,tx],[0,s,ty]])
c=cv2.warpAffine(b,M,(1280,714),borderMode=cv2.BORDER_REPLICATE)
def streifen(x0,y0,x1,y1,u,v):
    g=lambda im:np.float32(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)[y0:y1,x0:x1])
    w=cv2.createHanningWindow((x1-x0,y1-y0),cv2.CV_32F)
    (dx,dy),r=cv2.phaseCorrelate(g(u),g(v),w);return round(dx,2),round(dy,2)
R={'wand links (Fugen)':(110,20,380,700),'laterne+wand rechts':(900,20,1180,420),'rahmen oben':(400,0,900,150)}
out={}
for n,(x0,y0,x1,y1) in R.items():
    out[n]=dict(vorher=streifen(x0,y0,x1,y1,a,b),nachher=streifen(x0,y0,x1,y1,a,c))
def diff(u,v,p):
    d=cv2.absdiff(cv2.cvtColor(u,cv2.COLOR_BGR2GRAY),cv2.cvtColor(v,cv2.COLOR_BGR2GRAY));cv2.imwrite(p,np.clip(d*4,0,255).astype(np.uint8));return d
d0=diff(a,b,sys.argv[3]);d1=diff(a,c,sys.argv[4])
roi=(slice(0,714),slice(100,380))
out['mittlere Abweichung Wand links (0-255)']=dict(vorher=round(float(d0[roi].mean()),2),nachher=round(float(d1[roi].mean()),2))
print(json.dumps(out,ensure_ascii=False))
