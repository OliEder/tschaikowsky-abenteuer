import sys,glob,numpy as np
from PIL import Image,ImageFilter,ImageChops
ziel=Image.open(sys.argv[1]).convert('RGB'); W,H=ziel.size
roh=Image.open('../akt4/loge4-roh.png').convert('RGB'); rw,rh=roh.size
# Beschnitt finden: links 8,5 Prozent, Höhe 91,5 Prozent, senkrechte Lage suchen
x0=round(.085*rw); cw=rw-x0; ch=round(cw*H/W)
za=np.asarray(ziel.resize((320,178)),float); best=None
for y0 in range(0,rh-ch+1,4):
    a=np.asarray(roh.crop((x0,y0,x0+cw,y0+ch)).resize((320,178)),float)
    e=np.abs(a-za).mean()
    if best is None or e<best[0]: best=(e,y0)
print('Beschnitt y0',best[1],'von',rh-ch,'Fehler',round(best[0],2))
y0=best[1]; f=1376/rw
box=(x0*f,y0*f,(x0+cw)*f,(y0+ch)*f)
# Suchfeld um die Bühnenöffnung (Bildpixel im Ziel)
B=(770,290,1215,575)
za=np.asarray(ziel,np.int16); kach=[]
for p in sorted(q for q in glob.glob('[1-8]-*.png') if 'maske' not in q):
    neu=Image.open(p).convert('RGB').resize((W,H),Image.LANCZOS,box=box)
    d=np.abs(np.asarray(neu,np.int16)-za).max(axis=2)
    m=np.zeros((H,W),np.uint8); t=d[B[1]:B[3],B[0]:B[2]]>38; m[B[1]:B[3],B[0]:B[2]]=t*255
    M=Image.fromarray(m).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(4))
    aus=Image.composite(neu,ziel,M); name=p[:-4]
    aus.save(name+'-ganz.jpg',quality=88); M.save(name+'-maske.png'); neu.save(name+'-roh-eingepasst.jpg',quality=88)
    ausserhalb=np.abs(np.asarray(neu,np.int16)-za).max(axis=2); ausserhalb[B[1]:B[3],B[0]:B[2]]=0
    print(name,'Maske %',round((np.asarray(M)>128).mean()*100,1),'Abweichung außerhalb (Mittel)',round(ausserhalb.mean(),1))
    kach.append(aus.crop((740,250,1250,600)))
bl=Image.new('RGB',(510*4,350*2))
for i,k in enumerate(kach): bl.paste(k,((i%4)*510,(i//4)*350))
bl.save('blatt.jpg',quality=85)
