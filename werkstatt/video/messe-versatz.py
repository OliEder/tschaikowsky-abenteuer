"""Misst den Versatz zwischen Szenenbild und Videobild (SIFT, Ähnlichkeitsabbildung). Aufruf: python3 messe-versatz.py <szene.jpg> <videobild.png> <name>
   Beide Bilder 1280x714 (Pixel der Szene). Ausgabe: JSON."""
import cv2,numpy as np,json,sys
def messe(szene,vid,name):
    a=cv2.imread(szene,0);b=cv2.imread(vid,0)
    sift=cv2.SIFT_create(4000);ka,da=sift.detectAndCompute(a,None);kb,db=sift.detectAndCompute(b,None)
    m=cv2.BFMatcher().knnMatch(db,da,k=2);g=[x for x,y in m if x.distance<.75*y.distance]
    src=np.float32([kb[x.queryIdx].pt for x in g]);dst=np.float32([ka[x.trainIdx].pt for x in g])
    # Versatz ohne Ausgleich: Median der Verschiebung der Treffer
    d0=dst-src;med=np.median(d0,0);
    M,inl=cv2.estimateAffinePartial2D(src,dst,method=cv2.RANSAC,ransacReprojThreshold=3)
    inl=inl.ravel().astype(bool);p=cv2.transform(src[None],M)[0]
    res=np.linalg.norm(p-dst,axis=1)[inl]
    raw=np.linalg.norm(d0,axis=1)
    s=np.hypot(M[0,0],M[1,0]);ang=np.degrees(np.arctan2(M[1,0],M[0,0]))
    # Versatz an Ankerpunkten (Rahmen links oben, Mitte, rechts unten; Szene 1280x714)
    pts=np.float32([[160,90],[640,357],[1120,624],[640,100]])
    q=cv2.transform(pts[None],M)[0]  # Video->Szene Abbildung; wir brauchen Szene->Video-Versatz: Position des Videopunkts in Szene minus Punkt
    # Videopunkt p in Szene liegt bei M p ; unausgeglichen liegt er bei p. Versatz = M p - p
    off=(q-pts)
    out=dict(name=name,treffer=len(g),inlier=int(inl.sum()),
      versatz_median_px=[round(float(x),1) for x in med],versatz_median_betrag=round(float(np.linalg.norm(med)),1),
      treffer_abstand_median=round(float(np.median(raw[inl])),1),treffer_abstand_p90=round(float(np.percentile(raw[inl],90)),1),
      massstab=round(float(s),4),drehung_grad=round(float(ang),2),verschiebung=[round(float(M[0,2]),1),round(float(M[1,2]),1)],
      rest_nach_ausgleich_median=round(float(np.median(res)),2),rest_p90=round(float(np.percentile(res,90)),2),
      anker=[dict(punkt=pts[i].tolist(),versatz=[round(float(x),1) for x in off[i]],betrag=round(float(np.linalg.norm(off[i])),1)) for i in range(len(pts))],M=M.tolist())
    return out

print(json.dumps(messe(sys.argv[1],sys.argv[2],sys.argv[3]),ensure_ascii=False))
