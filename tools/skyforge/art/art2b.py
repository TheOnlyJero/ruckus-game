from art2 import *
from kit import _L
@art('traps/glove',24,24)
def f(a):
    a.put(a.rect(0,4,3.4,16,1),IRON,r=2)
    a.sil()
    for i in range(3): 
        x=3+i*2; a.line(x,8,x+1,15,IRON[2])
    for i in range(3): x=3+i*2; a.px(x,7,IRON[5],2,1); a.px(x,16,IRON[3],2,1); a.px(x,8,IRON[4],1,8); a.px(x+1,8,INK,1,8)
    a.px(3,6,INK,6,1); a.px(3,17,INK,6,1)
    a.put(a.rect(8.4,5,5,14,1.2),CREAM,r=2.4,out=INK); a.px(9,9,RED[3],3,1); a.px(9,14,RED[3],3,1)
    a.put(a.rect(12,2,12,17,6),RED,r=6,out=INK,base=.05); a.put(a.rect(12,13,9.4,7.6,3.6),RED,r=3.4,out=INK,base=.08); a.px(15,4,RED[5],4,1); a.px(14,5,RED[5],2,2); a.px(14,15,RED[5],3,1)
@art('traps/spring',24,12)
def f(a):
    a.px(3,4,INK,18,6)
    for i in range(4):
        x=4+i*4
        a.line(x+2,4,x,8,IRON[2]); a.line(x,4,x+3,8,IRON[5]); a.line(x+1,4,x+4,8,IRON[3])
    a.put(a.rect(0,0,24,4.4,1),RED,r=2,base=.05,out=INK); a.put(a.rect(1,8.6,22,3.4,1),IRON,r=1.6,out=INK); a.px(2,1,RED[4],20,1); a.px(3,1,RED[5],8,1); a.px(9,2,CREAM[4],6,1); a.px(2,9,IRON[4],20,1); a.px(2,10,IRON[2],20,1)
@art('turrets/cannon',48,36)
def f(a):
    a.put(a.poly((3,32),(3,23),(9,23),(9,20),(15,20),(15,18),(34,18),(38,32)),WOOD,r=3,out=INK); a.grain(6,24,28,7,WOOD,10)
    b=-.24; a.put(a.poly((6,8),(40,8.6),(40,20.4),(6,22)),IRON,r=7.5,base=b,out=INK); a.put(a.ell(1.9,14.6,2.4),IRON,r=2,out=INK,base=-.1); a.put(a.ell(9,14.6,7.4,8),IRON,r=7.5,base=b,out=INK); a.put(a.rect(39,5.6,8.6,17.6,2.4),IRON,r=5,base=-.16,out=INK)
    a.put(a.rect(16,6.6,4.8,16.2,1),GOLD,r=2.4,out=INK); a.put(a.rect(31,7,4,14.6,1),GOLD,r=2,out=INK); a.px(21,10,IRON[4],9,1); a.px(5,9,IRON[5],3,2)
    for x in (11,30): a.put(a.ell(x,29,6.8),WOOD,r=3,out=INK,base=.05); a.px(x-1,24,WOOD[1],1,10); a.px(x-5,28,WOOD[1],10,1); a.put(a.ell(x,29,2.6),GOLD,r=2.2,out=INK)
    a.px(45,9,INK,3,11); a.px(44,10,IRON[1],1,9); a.line(9,6,11,3,CREAM[3]); a.pts(FIRE[3],(11,2),(12,3)); a.pts(FIRE[5],(12,2)); a.pts(FIRE[2],(13,1),(13,3),(12,1))
@art('sabotage/decoy',24,48)
def f(a):
    a.put(a.rect(2,43,20,5,1.4),STONE,r=2.4,out=INK); a.put(a.rect(9.4,26,5.4,18,1),WOOD,r=2.6,out=INK); a.put(a.path([(2.6,17.4),(21.4,17.4)],2.3),WOOD,r=2,out=INK,base=.05); a.put(a.rect(6,12,12,16,3),SKIN,r=5,out=INK,base=-.02); a.put(a.ell(12,6.6,6.4,6.6),SKIN,r=6,out=INK,base=.03)
    a.put(a.ell(12,20,4.4),CREAM,r=3,out=RED[2],base=.1); a.put(a.ell(12,20,2),RED,r=2,out=None,base=.05); a.px(9,6,INK,2,2); a.px(13,6,INK,2,2); a.px(10,10,INK,4,1); a.px(8,3,SKIN[5],3,1)
    for x in (2,20): a.px(x,15,CREAM[4],2,5); a.px(x,19,CREAM[2],2,1)
    for y in (31,38): a.px(10,y,CREAM[4],4,1); a.px(10,y+1,CREAM[2],4,1)
    a.px(7,26,SKIN[1],10,1)
@art('sabotage/termites',24,24)
def f(a):
    a.put(a.rect(1,8,22,15,5),WOOD,r=6,base=-.02,out=INK); a.put(a.ell(18.6,15.5,4.6,7.2),WOOD,r=1.6,base=.12,out=INK); a.put(a.ell(18.6,15.5,2.4,4.4),WOOD,flat=.2,out=WOOD[2]); a.grain(2,10,12,11,WOOD,8,(1,3))
    for x,y,w,h in ((3,11,3,3),(9,13,4,3),(5,18,3,2)): a.px(x,y,INK,w,h); a.px(x,y+h,WOOD[4],w,1)
    B=[".kkkkk..","kRrkRrk.","kRrkrrwk",".kkkkkk.","k.k.k.k."]
    for x,y in ((1,4),(10,4),(8,17)): a.glyph(x,y,B,{'k':INK,'R':RED[4],'r':RED[3],'w':WHITE})
    a.glyph(15,1,B,{'k':INK,'R':RED[4],'r':RED[3],'w':WHITE})
@art('sabotage/fogbank',312,204)
def f(a):
    r=random.Random(3); T=R('523060','66407a','7a5088','90648f','a878a2','c494b8'); 
    for row,(n,rad,ry,sp) in enumerate(((4,46,50,84),(5,48,82,108),(5,46,122,108),(4,40,158,86))):
        o=list(range(n)); r.shuffle(o); m=np.zeros((204*Q,312*Q),bool)
        for i in o:
            X=156+(i/(n-1)*2-1)*sp+r.uniform(-8,8); Y=ry+r.uniform(-6,6); R0=rad*r.uniform(.85,1.08)
            a.put(a.ell(X,Y,R0*1.08,R0*.82),T,r=R0*.95,base=.02-.045*row,out=None,dith=.12)
        for i in range(n+2):
            X=156+(i/(n+1)*2-1)*(sp+22)+r.uniform(-8,8); Y=ry-rad*.35+r.uniform(-6,14); R0=rad*r.uniform(.36,.5); a.put(a.ell(X,Y,R0*1.1,R0*.85),T,r=R0,base=.05-.045*row,out=None,dith=.12)
@art('sabotage/fogbank',312,204)
def f(a):
    r=random.Random(8); T=R('523060','66407a','7a5088','90648f','a878a2','c494b8'); yy,xx=np.mgrid[0:204,0:312].astype(float); H=np.zeros((204,312))-99
    L=[]
    for _ in range(4000):
        t=r.random()*6.283; d=r.random()**.5; X=156+math.cos(t)*d*118; Y=104+math.sin(t)*d*68; R0=r.uniform(22,38)
        if X-R0<3 or X+R0>309 or Y-R0*.8<3 or Y+R0*.8>201: continue
        if all(math.hypot(X-p,(Y-q)*1.3)>.8*(R0+s)/1.5 for p,q,s in L): L.append((X,Y,R0))
    E=np.zeros((204,312))
    for X,Y,R0 in L: q=1-((xx-X)/R0)**2-((yy-Y)/(R0*.8))**2; z=R0*np.sqrt(np.clip(q,0,1)); E+=np.where(q>0,np.exp(z/5)-1,0)
    H=5*np.log(E+1); gy,gx=np.gradient(H); n=np.sqrt(gx*gx+gy*gy+1.6); v=(-gx*_L[0]-gy*_L[1]+1.26*_L[2])/n; v=np.clip(v*.62+.20+.20*(1-yy/204)-.02,0,.999)*6; i=np.floor(v); fr=v-i; b=BAY[yy.astype(int)%4,xx.astype(int)%4]; i=np.clip(np.where(fr>.86,i+((fr-.86)/.14>b),i),0,5).astype(int); k=H>5; a.a[k]=np.array(T,np.uint8)[i][k]
