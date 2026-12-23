from art1 import *
@art('platforms/conveyor',48,12)
def f(a):
    a.put(a.rect(0,0,48,12,5),DARK,r=2.4,base=.05); a.px(9,3,INK,30,6); a.sil()
    for x in (6,42): a.put(a.ell(x,6,3.6),IRON,r=2.6); a.px(x-1,5,IRON[0],2,2)
    for x in range(12,36,8):
        for i,yy in enumerate((3,4,5,6,7,8)): o=(0,1,2,2,1,0)[i]; a.px(x+o,yy,GOLD[4] if i<3 else GOLD[2],3,1)
    for x in range(5,44,5): a.px(x,1,DARK[5],2,1)
@art('platforms/domino',72,36)
def f(a):
    P={1:((0,0),),2:((-1,-1),(1,1)),3:((-1,-1),(0,0),(1,1)),4:((-1,-1),(1,-1),(-1,1),(1,1))}
    for i in range(6):
        x=i*12+1; a.put(a.rect(x,0,10,36,2.4),STONE,r=2.6,base=.08); a.px(x+1,17,STONE[0],8,1); a.px(x+2,18,STONE[5],6,1)
        for cy,n in ((9,1+(i*3+1)%4),(27,1+(i*2+2)%4)):
            for dx,dy in P[n]: X=x+(4 if not dx else 2 if dx<0 else 6); a.px(X,cy-1+dy*4,PURP[0],2,2)
    a.sil()
    for i in (0,2,3,5): x=i*12+1; a.px(x+2,1,MOSS[3],4+i%3,1); a.px(x+2,2,MOSS[2],2+i%2,2)
@art('platforms/vine',12,60)
def f(a):
    X=lambda y:6+1.3*math.sin(y/7); a.put(a.path([(X(y),y) for y in range(0,59,3)],1.7),MOSS,r=1.6,base=-.15)
    for i,y in enumerate(range(3,57,6)):
        d=1 if i%2 else -1; x=X(y); a.put(a.poly((x,y+1.5),(x+d*1.5,y-2.6),(x+d*4.5,y-2.4),(x+d*6,y+.6),(x+d*3.6,y+3)),MOSS,r=2,base=.14 if d<0 else .02)
    a.sil()
    for y in (18,42): x=int(X(y)); a.px(x-1,y-1,PURP[4],3,3); a.pts(GOLD[4],(x,y)); a.pts(PURP[5],(x-1,y-1))
@art('platforms/bubbles',96,12)
def f(a):
    for i in range(4):
        x=3+i*24; a.put(a.ell(x+9,6,9,6),R('4672d0','6e96eb','8cb4f4','a0d8fc','c8f0ff','f0ffff'),r=6,alpha=150,out=c('e4f4ff',240),base=.12); W=c('ffffff',250); a.px(x+4,2,W,4,1); a.px(x+3,3,W,2,2); a.px(x+11,9,c('f0b0f0',230),3,1); a.pts(c('f0b0f0',230),(x+14,8))
@art('platforms/elevator',36,24)
def f(a):
    a.put(a.poly((2,8),(34,8),(29,15),(22,20),(18,23.8),(14,20),(7,15)),ROCK,r=5,base=.14); stonerow(a,0,0,36,10,(12,24)); a.sil()
    a.px(1,1,MOSS[4],34,1); [a.px(x,2,MOSS[3],l,1) for x,l in ((1,7),(11,4),(18,9),(30,4))]; a.pts(MOSS[2],(3,3),(4,3),(21,3),(22,3),(32,3))
    a.put(a.ell(18,14.5,4.6,4.6),DARK,flat=.1); a.glyph(15,11,["..xx..",".xxxx.","xxxxxx","......","oooooo",".oooo.","..oo.."],{'x':CYAN[5],'o':CYAN[3]})
@art('platforms/island',96,36)
def f(a):
    H=[]
    for x in range(96):
        t=abs(x-47.5)/48; H.append(max(12,min(35.4,12+24*(1-t**1.5)-3*abs(math.sin(x*.26))-1.5*abs(math.sin(x*.61+1)))))
    body=np.zeros((36*Q,96*Q),bool)
    for x in range(96): body[:int(H[x]*Q),x*Q:(x+1)*Q]=1
    a.put(body,ROCK,flat=.2,out=None); r=random.Random(4); pts=[]
    while len(pts)<34:
        p=(r.uniform(-2,98),r.uniform(5,36)); 
        if all(math.hypot((p[0]-q[0])/1.45,p[1]-q[1])>5.2 for q in pts): pts.append(p)
        elif r.random()<.002: break
    yy,xx=np.mgrid[0:36*Q,0:96*Q]; xx=xx/Q; yy=yy/Q; D=np.stack([np.hypot((xx-p)/1.45,yy-q) for p,q in pts]); own=D.argmin(0)
    for i in range(len(pts)):
        m=(own==i)&body
        if m.sum()>Q*Q*5: a.put(m,ROCK,r=3.6,base=.13-.009*pts[i][1]+r.uniform(-.06,.06),out=ROCK[1] if pts[i][1]<22 else ROCK[0])
    for x,y in ((22,13),(50,21),(73,12)): a.px(x,y,PURP[3],3,3); a.px(x,y,PURP[5],2,1); a.pts(PURP[1],(x+2,y+2),(x+1,y+3))
    k=a.a[...,3]>0; a.px(0,0,MOSS[4],96,2); a.px(0,2,MOSS[3],96,2)
    for x in range(96):
        d=int(4+2*abs(math.sin(x*.55))+1.7*abs(math.sin(x*.23+2))); a.px(x,4,MOSS[2],1,d-4); a.px(x,d,MOSS[1],1,1); a.px(x,d+1,ROCK[0],1,1)
        if x%6==2: a.px(x,1,MOSS[5],2,1)
        if x%7==3: a.px(x,2,MOSS[2],1,2)
    a.a[~k]=0; a.sil()
@art('gadgets/skates',24,12)
def f(a):
    for x in (0,12): a.glyph(x,0,[".kkkkk.....","..krrsk.....","..krcckk....",".fkrrrsskk..","fokrrrrrsk..","ffkrdddddrk.",".fkiiiiiiik.","..kjjjjjjjk.","..kggkkkggk.",".kgyygkgyyg.",".kgoogkgoog.","..kkkk.kkkk."],{'k':INK,'r':RED[3],'s':RED[4],'d':RED[1],'c':CREAM[4],'i':IRON[4],'j':IRON[2],'g':GOLD[3],'y':GOLD[4],'o':GOLD[1],'f':FIRE[4]}|{'o':FIRE[2]})
    for x in (0,12):
        for w in (2,7): a.px(x+w,8,GOLD[3],2,1); 
