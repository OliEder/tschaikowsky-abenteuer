import sys
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
S,R=sys.argv[1],sys.argv[2]
plakat=Image.open(S+'/plakat-c-text.png').convert('RGB'); sw,sh=plakat.size
def warp(quad,box,K=4):
    bx0,by0,bx1,by1=box; dst=[((x-bx0)*K,(y-by0)*K) for x,y in quad]; s=[(0,0),(sw,0),(sw,sh),(0,sh)]; M=[];b=[]
    for (X,Y),(x,y) in zip(dst,s):
        M.append([X,Y,1,0,0,0,-x*X,-x*Y]);b.append(x);M.append([0,0,0,X,Y,1,-y*X,-y*Y]);b.append(y)
    c=np.linalg.solve(np.array(M,float),np.array(b,float))
    w=plakat.transform(((bx1-bx0)*K,(by1-by0)*K),Image.PERSPECTIVE,tuple(c),Image.BICUBIC).resize((bx1-bx0,by1-by0),Image.LANCZOS)
    p=Image.new('L',((bx1-bx0)*K,(by1-by0)*K),0); ImageDraw.Draw(p).polygon(dst,fill=255)
    return w,np.asarray(p.resize((bx1-bx0,by1-by0),Image.LANCZOS))>127
# ---- Totale vor dem Theater
alt=Image.open(R+'/img/szenen/aussen-theater.jpg').convert('RGB'); lose=Image.open(R+'/img/szenen/aussen-theater-plakat-lose.jpg').convert('RGB'); ohne=Image.open(R+'/img/szenen/aussen-theater-ohne-plakat.jpg').convert('RGB')
A=np.asarray(lose,dtype=int); B=np.asarray(ohne,dtype=int)
d=(np.abs(A-B).sum(axis=2)>45); d[:295]=False; d[500:]=False; d[:,:695]=False; d[:,795:]=False
M=np.asarray(Image.fromarray((d*255).astype('uint8')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5)))>0
Z=np.zeros_like(M); Sp=np.zeros_like(M)
for y in range(M.shape[0]):
    r=np.nonzero(M[y])[0]
    if len(r): Z[y,r.min():r.max()+1]=True
for x in range(M.shape[1]):
    r=np.nonzero(M[:,x])[0]
    if len(r): Sp[r.min():r.max()+1,x]=True
F=Z&Sp
quad=[(705.0,318.8),(786.0,302.1),(786.0,490.4),(705.0,481.5)]; box=(690,290,800,505); bx0,by0,bx1,by1=box
w,poly=warp(quad,box)
papier=F[by0:by1,bx0:bx1]
ecke=np.zeros_like(papier)
for y in range(by0,by1):
    for x in range(bx0,bx1):
        if (x-762)+(y-464)>=20: ecke[y-by0,x-bx0]=True
def setze(bild,maske):
    n=bild.copy(); n.paste(w,(bx0,by0),Image.fromarray((maske*255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.6))); return n
setze(lose,papier&~ecke&poly).save(R+'/img/szenen/aussen-theater-plakat-lose.jpg',quality=90)
# Fassung ohne lose Ecke: das Plakat füllt auch die Ecke; vor der Laterne (oben rechts, wo im alten Bild kein Papier war) bleibt das Bild
laterne=poly&~papier; laterne[int(papier.shape[0]*0.6):]=False
setze(alt,poly&~laterne).save(R+'/img/szenen/aussen-theater.jpg',quality=90)
# ---- Nahansicht der Plakatwand: neues Plakat auf der Fläche des alten Papiers (440,146 bis 840,656), die abstehende Ecke bleibt aus dem alten Bild
nah=Image.open(R+'/img/szenen/plakatwand.jpg').convert('RGB'); N=np.asarray(nah,dtype=int)
neu=nah.copy(); neu.paste(plakat.resize((400,510),Image.LANCZOS),(440,146))
r,g,bl=N[:,:,0],N[:,:,1],N[:,:,2]
creme=(r>215)&(g>195)&(bl>150)&(bl<236)&(r-bl>16)             # Rückseite der umgeschlagenen Ecke
brett=(r>140)&(r<225)&(g>95)&(g<180)&(bl>45)&(bl<140)&(r-bl>45) # freigelegtes Brett
dunkel=(N.max(axis=2)<110)                                     # Umrisslinien
rest=Image.fromarray(((creme|brett|dunkel)*255).astype('uint8'))
m=Image.new('L',nah.size,0); f=rest.copy(); ImageDraw.floodfill(f,(836,652),128,thresh=0)   # zusammenhängend ab der Ecke unten rechts
fa=np.asarray(f)==128; fa[:505]=False; fa[:,:700]=False; fa[:,841:]=False; fa[657:]=False
fa=np.asarray(Image.fromarray((fa*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)))>0
# Löcher schließen (je Zeile und Spalte zwischen erstem und letztem Pixel) und auf die Fläche der Ecke begrenzen
Zz=np.zeros_like(fa); Ss=np.zeros_like(fa)
for y in range(500,660):
    q=np.nonzero(fa[y])[0]
    if len(q): Zz[y,q.min():q.max()+1]=True
for x in range(700,845):
    q=np.nonzero(fa[:,x])[0]
    if len(q): Ss[q.min():q.max()+1,x]=True
fl=Image.new('L',nah.size,0); ImageDraw.Draw(fl).polygon([(703,659),(724,553),(841,503),(843,659)],fill=255)
fa=Zz&Ss&(np.asarray(fl)>0)
neu.paste(nah,(0,0),Image.fromarray((fa*255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.5)))
neu.save(R+'/img/szenen/plakatwand.jpg',quality=90); print('Ecke Nahansicht, Pixel:',int(fa.sum()))
# ---- flaches Plakat zum Ansehen
plakat.resize((720,964),Image.LANCZOS).save(R+'/img/gegenstaende/plakat.jpg',quality=88)
# ---- Bildfolgen (Streifen, Einzelbilder nebeneinander)
import os; os.makedirs(R+'/img/anim',exist_ok=True)
Image.open(S+'/pip-winkt-sheet.png').convert('RGBA').save(R+'/img/anim/pip-fetzen.webp',quality=88,method=6)
