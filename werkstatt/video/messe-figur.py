"""Misst Lage und Maßstab der Spielfigur (Rückenansicht) gegen das Kind im Video: Schal (rot) und Haar (dunkelbraun) per Farbmaske in einem Suchfenster,
dann Suche über Maßstab und Verschiebung mit größter Überdeckung (IoU) der Masken von Schal und Haar (der Zopf bleibt außen vor: er ist im Video länger).
Aufruf: python3 messe-figur.py <sprite.webp> <videobild.png> <x0> <y0> <x1> <y1> [überlagerung.png]    Bild 1280x714 (Pixel der Szene). Ausgabe JSON."""
import cv2,numpy as np,json,sys
from PIL import Image
sp=np.array(Image.open(sys.argv[1]).convert('RGBA'));vid=cv2.imread(sys.argv[2])
x0,y0,x1,y1=[int(a) for a in sys.argv[3:7]]
def hsv(b):return cv2.cvtColor(b,cv2.COLOR_BGR2HSV)
def rot(h):return(((h[...,0]<9)|(h[...,0]>170))&(h[...,1]>95)&(h[...,2]>45))
def haar(h):return(h[...,0]>=4)&(h[...,0]<=24)&(h[...,1]>40)&(h[...,2]<115)
sb=cv2.cvtColor(sp,cv2.COLOR_RGBA2BGR);sh=hsv(sb);a=sp[...,3]>128
# Sprite: Kopf und Schal = oberer Teil (Zopf unterhalb des Schals ausgeschlossen: nur y < 160 des 500 hohen Bildes)
S=np.zeros(a.shape,np.uint8)
sr=rot(sh)&a;shh=haar(sh)&a
sr[170:]=0;shh[125:]=0
Sm=(sr|shh)
# Video im Suchfenster
vh=hsv(vid);vr=rot(vh)&(vh[...,1]>120)&(vh[...,2]>100);vhh=haar(vh)
fen=np.zeros(vr.shape,bool);fen[y0:y1,x0:x1]=True
Vr=vr&fen;Vhh=vhh&fen
# Zopf im Video (unterhalb des Schals) abschneiden: Schal-Unterkante
ys=np.nonzero(Vr)[0];sch_u=int(np.percentile(ys,98))
Vhh[sch_u-10:]=0;Vm=Vr|Vhh
def iou(s,tx,ty):
    h,w=Sm.shape;M=np.float32([[s,0,tx],[0,s,ty]])
    T=cv2.warpAffine(Sm.astype(np.uint8),M,(Vm.shape[1],Vm.shape[0]),flags=cv2.INTER_NEAREST)>0
    i=(T&Vm).sum();u=(T|Vm).sum();return i/max(1,u)
best=(0,)
ys_,xs_=np.nonzero(Sm);cs=(xs_.mean(),ys_.mean());yv,xv=np.nonzero(Vm);cvv=(xv.mean(),yv.mean())
for s in np.arange(.8,2.2,.02):
    tx0=cvv[0]-s*cs[0];ty0=cvv[1]-s*cs[1]
    for dx in range(-30,31,3):
        for dy in range(-30,31,3):
            v=iou(s,tx0+dx,ty0+dy)
            if v>best[0]:best=(v,s,tx0+dx,ty0+dy)
v,s,tx,ty=best
for s2 in np.arange(s-.03,s+.031,.005):
    for dx in range(-4,5):
        for dy in range(-4,5):
            vv=iou(s2,tx+dx,ty+dy)
            if vv>best[0]:best=(vv,s2,tx+dx,ty+dy)
v,s,tx,ty=best
u=100/714.0                       # Einheiten je Pixel der Szene (Bühne 160x100; die Szene 1280x714 füllt die Höhe, seitlich wird geschnitten)
rand=(1280-714*1.6)/2             # linker Rand, der bei 16:10 wegfällt (Pixel)
fuss_px=(tx+150*s,ty+498*s)       # Fußmitte des Sprites (Füße 2 px über dem Rand)
out=dict(iou=round(float(v),3),massstab_px=round(float(s),3),ursprung_px=[round(float(tx),1),round(float(ty),1)],
  groesse_px=[round(300*s,1),round(500*s,1)],hoehe_einheiten=round(500*s*u,1),breite_einheiten=round(300*s*u,1),
  fusspunkt_einheiten=[round((fuss_px[0]-rand)*u,1),round(fuss_px[1]*u,1)],
  massstab_gegen_spielgroesse_30=round(500*s*u/30,2),massstab_gegen_spielgroesse_20_basis=round(500*s*u/20,2),
  schal_video_unterkante_px=sch_u)
def wc(m):
    M=np.float32([[s,0,tx],[0,s,ty]]);T=cv2.warpAffine(m.astype(np.uint8),M,(1280,714),flags=cv2.INTER_NEAREST)>0
    return T
def schw(m):
    y,x=np.nonzero(m);return np.array([x.mean(),y.mean()])
out['rest_haar_px']=[round(float(a),1) for a in schw(Vhh)-schw(wc(shh))]
out['rest_schal_px']=[round(float(a),1) for a in schw(Vr)-schw(wc(sr))]
out['rest_haar_hoehe_px']=[int(np.nonzero(Vhh)[0].min()-np.nonzero(wc(shh))[0].min())]
if len(sys.argv)>7:
    M=np.float32([[s,0,tx],[0,s,ty]]);T=cv2.warpAffine(sb,M,(1280,714));A=cv2.warpAffine(sp[...,3],M,(1280,714))>128
    o=vid.copy();o[A]=(0.5*o[A]+0.5*T[A]).astype(np.uint8);cv2.imwrite(sys.argv[7],o[y0-60:min(714,y1+120),max(0,x0-150):x1+250])
print(json.dumps(out,ensure_ascii=False))
