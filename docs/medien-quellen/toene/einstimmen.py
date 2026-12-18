"""Entwurf „Das Orchester stimmt ein“: Die Oboe gibt das a, die anderen übernehmen es, die Streicher prüfen ihre Quinten.
Quelle: VSCO 2 CE (CC0). Die Oktavzahl der Dateinamen ist um eins zu tief (A#3 = ais4); jede Aufnahme wird gemessen, nicht nach dem Namen gestimmt.
Aufruf: python3 einstimmen.py <VSCO-Ordner> <ziel.wav>"""
import sys, os, re, glob, subprocess, numpy as np
wurzel, ziel = sys.argv[1], sys.argv[2]; sr = 44100; rng = np.random.default_rng(1892)
def lade(f):
    return np.frombuffer(subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,dtype=np.float32).astype(np.float64)
def grundton(x):
    env=np.abs(x); st=np.argmax(env>0.1*env.max()); seg=x[st+int(.3*sr):st+int(.3*sr)+32768]
    if len(seg)<32768: seg=np.pad(seg,(0,32768-len(seg)))
    s=np.abs(np.fft.rfft(seg*np.hanning(32768),131072))**2; fr=np.fft.rfftfreq(131072,1/sr); s[fr<50]=0; m=(fr>60)&(fr<3000); p=fr[np.argmax(s*m)]; ges=s.sum()
    for k in range(1,9):  # höchster Grundton, auf dessen Vielfachen fast die ganze Energie liegt
        f=p/k
        if f<55: break
        n=np.round(fr/f); nah=(n>=1)&(np.abs(fr-n*f)<0.02*f+3)
        if s[nah].sum()>=0.85*ges: return f
    return p
_puffer={}
def ton(ordner, hz, dauer, muster='*'):
    """nächstgelegene Aufnahme des Ordners auf die Frequenz hz bringen (Umrechnen der Abtastrate), höchstens vier Halbtöne"""
    if (ordner,muster) not in _puffer:
        l=[]
        for f in sorted(glob.glob(os.path.join(wurzel,ordner,muster+'.wav'))):
            x=lade(f); l.append((grundton(x),x,os.path.basename(f)))
        _puffer[(ordner,muster)]=l
    f0,x,name=min(_puffer[(ordner,muster)],key=lambda e:abs(np.log2(e[0]/hz)))
    v=hz/f0; assert abs(12*np.log2(v))<=4.5,(ordner,hz,name,f0)
    env=np.abs(x); st=np.argmax(env>0.05*env.max()); n=int(dauer*sr); idx=st+np.arange(n)*v; idx=idx[idx<len(x)-1]
    y=np.interp(idx,np.arange(len(x)),x); y/=max(1e-9,np.sqrt(np.mean(y[:int(.8*sr)]**2))); return y,name
aus=np.zeros(int(15*sr)); genutzt=set()
def setze(ordner,hz,t,dauer,laut,muster='*',ein=.15,ab=.6,gleiten=0):
    hz2=hz*2**(gleiten/1200); y,name=ton(ordner,hz2,dauer,muster); genutzt.add(ordner+'/'+name)
    n=len(y); h=np.ones(n); a=int(ein*sr); b=int(ab*sr); h[:a]=np.linspace(0,1,a); h[-b:]*=np.linspace(1,0,b)
    i=int(t*sr); aus[i:i+n]+=y[:len(aus)-i][:n]*h[:len(aus)-i][:n]*laut
A=440.0
setze('Woodwinds/Oboe/Sus',A,0.0,6.5,0.30,'*A#3_v3*',ein=.03,ab=1.2)           # die Oboe gibt das a
setze('Strings/Violin Section/susVib',A,1.6,5.5,0.16,gleiten=-18); setze('Strings/Violin Section/susVib',A,2.1,6.0,0.14,gleiten=9)
setze('Strings/Violin Section/susVib',A/2,2.6,5.0,0.12,gleiten=12)
setze('Strings/Cello Section/susvib',A/2,3.0,5.5,0.14,gleiten=-10)
setze('Woodwinds/Flute/susNV',A*2,3.4,2.5,0.07)
# Quinten der leeren Saiten: g-d-a-e (Geigen), c-g-d-a (Celli)
for t,hz,ordner,laut in [(4.6,A*2/3,'Strings/Violin Section/susVib',.11),(5.3,A*3/2,'Strings/Violin Section/susVib',.10),(6.0,A*4/9,'Strings/Violin Section/susVib',.09),(5.0,A/3,'Strings/Cello Section/susvib',.12),(6.4,A*2/9,'Strings/Cello Section/susvib',.11),(7.2,A/2,'Strings/Cello Section/susvib',.10),(7.6,A,'Strings/Violin Section/susVib',.10),(8.4,A*3/2,'Strings/Violin Section/susVib',.08)]:
    setze(ordner,hz,t,3.2+rng.random(),laut,gleiten=rng.uniform(-14,14))
ende=int(12.5*sr); aus=aus[:ende]; aus[-int(2.5*sr):]*=np.linspace(1,0,int(2.5*sr))**1.5; aus[:int(.02*sr)]*=np.linspace(0,1,int(.02*sr)); aus*=0.89/np.abs(aus).max()
import wave
with wave.open(ziel,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((aus*32767).astype('<i2').tobytes())
print('Dauer %.1f s, benutzt:'%(ende/sr)); [print(' ',g) for g in sorted(genutzt)]
