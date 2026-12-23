"""a small shading kit: shapes -> lit by their own roundness -> flat tones of our palette -> tinted inner lines, black silhouette"""
import numpy as np, random, math
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, binary_erosion
Q=6
def c(h,a=255): return tuple(int(h[i:i+2],16) for i in (0,2,4))+(a,)
def R(*h): return [c(x) for x in h]
INK=c('0a060e'); WHITE=c('ffffff')
# dark -> light. Measured from the Ruins planks, the golem, the slime, the goblin, the bomber, the bomb
WOOD=R('45202c','6b3530','8a4731','b8713c','d6904b','f0b868')
GOLD=R('6b1340','a84a10','e3780a','ffb41e','ffdf4d','fff5b0')
STONE=R('322642','4b2d5f','6c5676','918091','baabba','f0e8e4')
IRON=R('201c3c','343a5c','56648a','8494b4','bccadf','f4f8ff')
STEEL=IRON
DARK=R('140e24','221c38','342e50','4c4a70','7276a0','b4bcdc')
MOSS=R('10342c','227028','359c2a','54c82c','8ae048','c8f88c')
LEAF=R('1c3020','34501e','47682e','6c8c3a','98a966','c8d088')
RED=R('4c0e30','7a1434','b01c38','e03c3c','ff7a50','ffc09a')
PURP=R('28104c','482480','6c3cb4','9860e4','c898ff','f0dcff')
BLUE=R('1c2458','344e96','4672d0','6e96eb','a0c8ff','e4f4ff')
CYAN=R('0c3458','1c6090','2c94c4','54c8e8','a0ecfc','f0ffff')
FIRE=R('6b1340','b02c18','e85c10','ff9a1e','ffdf4d','fffbe0')
CREAM=R('5a4a68','8a7a98','bcb0c4','e0d8e0','f6f2f4','ffffff')
ROCK=R('1e0a2c','30123c','4a1e54','68306e','884888','a868a0')
SKIN=R('5a2434','8a4038','c07048','e09c68','f4c890','ffe8c0')
_L=np.array([-.52,-.70,.58]); _L=_L/np.linalg.norm(_L)
BAY=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32
class Art:
    def __init__(s,w,h,seed=1): s.w,s.h=w,h; s.a=np.zeros((h,w,4),np.uint8); s.r=random.Random(seed)
    # ---- masks (fine grid)
    def _m(s,f):
        im=Image.new('1',(s.w*Q,s.h*Q)); f(ImageDraw.Draw(im)); return np.array(im)
    def rect(s,x,y,w,h,r=0):
        b=[x*Q,y*Q,(x+w)*Q-1,(y+h)*Q-1]; return s._m(lambda d:d.rounded_rectangle(b,r*Q,fill=1) if r else d.rectangle(b,fill=1))
    def ell(s,cx,cy,rx,ry=None):
        ry=rx if ry is None else ry; return s._m(lambda d:d.ellipse([(cx-rx)*Q,(cy-ry)*Q,(cx+rx)*Q-1,(cy+ry)*Q-1],fill=1))
    def poly(s,*p): return s._m(lambda d:d.polygon([(x*Q,y*Q) for x,y in p],fill=1))
    def cap(s,x0,y0,x1,y1,r0,r1=None):
        r1=r0 if r1 is None else r1; yy,xx=np.mgrid[0:s.h*Q,0:s.w*Q]; xx=(xx+.5)/Q; yy=(yy+.5)/Q; dx,dy=x1-x0,y1-y0; t=np.clip(((xx-x0)*dx+(yy-y0)*dy)/max(1e-6,dx*dx+dy*dy),0,1)
        return np.hypot(xx-x0-t*dx,yy-y0-t*dy)<=r0+(r1-r0)*t
    def path(s,pts,r,r1=None):
        n=len(pts)-1; r1=r if r1 is None else r1; m=np.zeros((s.h*Q,s.w*Q),bool)
        for i in range(n): m|=s.cap(*pts[i],*pts[i+1],r+(r1-r)*i/n,r+(r1-r)*(i+1)/n)
        return m
    def arc(s,cx,cy,rad,a0,a1,r,ry=None,n=14):
        ry=rad if ry is None else ry; return s.path([(cx+rad*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+ry*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)],r)
    # ---- paint
    def put(s,m,ramp,r=4,out='tint',base=0.,gain=1.,dith=.05,alpha=None,flat=None,grad=None):
        """r: how round the edge is (px). out: 'tint' (darkest tone), None, or a colour: the 1 px line just inside the shape. flat: one value 0..1. grad=(top,bottom) added by height"""
        cov=m.reshape(s.h,Q,s.w,Q).mean((1,3)); k=cov>=.5
        if not k.any(): return k
        if flat is None:
            p=np.pad(m,1); d=edt(p)[1:-1,1:-1]/Q; t=np.clip(d/r,0,1); H=r*np.sqrt(np.clip(1-(1-t)**2,0,1)); gy,gx=np.gradient(H,1/Q); n=np.sqrt(gx*gx+gy*gy+1); v=(-gx*_L[0]-gy*_L[1]+_L[2])/n; v=np.where(m,v,0); v=v.reshape(s.h,Q,s.w,Q).sum((1,3))/np.maximum(1,m.reshape(s.h,Q,s.w,Q).sum((1,3)))
        else: v=np.full((s.h,s.w),float(flat))
        v=v*gain+base
        if grad: ys=np.where(k.any(1))[0]; v=v+np.interp(np.arange(s.h),[ys[0],max(ys[0]+1,ys[-1])],grad)[:,None]
        N=len(ramp); lo=1 if out=='tint' else 0; f=np.clip(v,0,.999)*(N-lo)+lo; i=np.floor(f); fr=f-i; b=BAY[np.arange(s.h)[:,None]%4,np.arange(s.w)[None]%4]
        i=np.where(fr>1-dith,np.where((fr-(1-dith))/dith*.5>b,i+1,i),np.where(fr<dith,np.where(.5+fr/dith*.5>b,i,i-1),i)); i=np.clip(i,lo,N-1).astype(int)
        col=np.array(ramp,np.uint8)[i]
        if out is not None:
            e=k&~binary_erosion(k,border_value=0); col[e]=ramp[0] if out=='tint' else out
        if alpha is not None: col[...,3]=alpha
        s.a[k]=col[k]; return k
    def px(s,x,y,col,w=1,h=1):
        x,y=int(x),int(y); s.a[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=col
    def pts(s,col,*l):
        for x,y in l:
            if 0<=x<s.w and 0<=y<s.h: s.a[int(y),int(x)]=col
    def line(s,x0,y0,x1,y1,col):
        n=int(max(abs(x1-x0),abs(y1-y0))); s.pts(col,*[(round(x0+(x1-x0)*i/max(1,n)),round(y0+(y1-y0)*i/max(1,n))) for i in range(n+1)])
    def tone(s,x,y,ramp,d,w=1,h=1):
        """move pixels d steps along their ramp (only pixels of that ramp)"""
        L=[tuple(q) for q in ramp]
        for yy in range(max(0,y),min(s.h,y+h)):
            for xx in range(max(0,x),min(s.w,x+w)):
                q=tuple(int(v) for v in s.a[yy,xx])
                if q in L: s.a[yy,xx]=ramp[max(0,min(len(L)-1,L.index(q)+d))]
    def sil(s,col=INK,keep=None):
        """the black line round everything drawn so far"""
        k=s.a[...,3]>0; e=k&~binary_erosion(k,border_value=0)
        if keep is not None: e&=~keep
        s.a[e]=col
    def grain(s,x,y,w,h,ramp,n,ln=(2,6),d=-1):
        for _ in range(n): l=s.r.randint(*ln); s.tone(x+s.r.randrange(max(1,w-l+1)),y+s.r.randrange(h),ramp,d,l,1)
    def nail(s,x,y,R_=IRON): s.pts(R_[4],(x,y)); s.pts(R_[1],(x,y+1))
    def glyph(s,x,y,rows,cols):
        for j,row in enumerate(rows):
            for i,ch in enumerate(row):
                if ch in cols: s.pts(cols[ch],(x+i,y+j))
    def img(s): return Image.fromarray(s.a)
