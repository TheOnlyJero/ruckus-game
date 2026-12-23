from kit import *
A={}
def art(name,w,h):
    def d(f):
        a=Art(w,h,sum(map(ord,name))); f(a); A[name]=a; return f
    return d
def plankbody(a,x,w,y=0,h=12,seams=(),lit=True):
    """our Ruins plank: a sunlit golden top board, then brown boards with grain"""
    a.px(x,y,INK,w,h); a.px(x+1,y+1,GOLD[4],w-2,1); a.px(x+1,y+2,GOLD[3],w-2,1); a.px(x+1,y+3,GOLD[2],w-2,1); a.px(x+1,y+4,WOOD[0],w-2,1)
    a.px(x+1,y+5,WOOD[4],w-2,1); a.px(x+1,y+6,WOOD[3],w-2,2); a.px(x+1,y+8,WOOD[2],w-2,h-10); a.px(x+1,y+h-2,WOOD[1],w-2,1)
    for _ in range(w//7):
        l=a.r.randint(2,5); a.px(x+2+a.r.randrange(max(1,w-l-4)),y+2,GOLD[5] if a.r.random()<.5 else GOLD[2],l,1)
    for _ in range(w//3):
        l=a.r.randint(3,8); xx=x+1+a.r.randrange(max(1,w-l-2)); yy=y+6+a.r.randrange(h-8); a.tone(xx,yy,WOOD,-1,l,1)
    for q in seams: a.px(q,y+5,WOOD[0],1,h-6); a.tone(q+1,y+5,WOOD,1,1,h-6); a.pts(WOOD[0],(q-3,y+7),(q+4,y+7)); a.pts(GOLD[2],(q,y+3))
    for cx,cy in ((x,y),(x+w-1,y),(x,y+h-1),(x+w-1,y+h-1)): a.a[cy,cx]=0
def strap(a,x,y,w,h):
    a.px(x,y,INK,w,h); a.px(x+1,y+1,IRON[2],w-2,h-2); a.px(x+1,y+1,IRON[4],w-2,1); a.px(x+1,y+2,IRON[3],1,h-3); a.px(x+w-2,y+2,IRON[1],1,h-3)
@art('platforms/wood',48,12)
def f(a): plankbody(a,0,48,seams=(16,32))
@art('platforms/beam',96,12)
def f(a):
    plankbody(a,0,96,seams=(20,36,60,76))
    strap(a,43,0,10,12); a.pts(IRON[5],(46,3),(49,3),(46,8),(49,8)); a.pts(IRON[0],(47,4),(50,4),(47,9),(50,9))
    for x in (5,86): strap(a,x,0,5,12); a.pts(IRON[5],(x+2,4),(x+2,8))
@art('platforms/trapdoor',48,12)
def f(a):
    plankbody(a,0,48,seams=(12,36)); a.px(23,1,INK,2,10); a.px(22,2,GOLD[2],1,2)
    for x in (2,37): strap(a,x,4,9,5); a.pts(IRON[5],(x+2,6),(x+6,6))
    for x in (17,28): a.px(x,6,INK,3,4); a.pts(IRON[4],(x,6),(x+1,6),(x+2,6)); a.pts(IRON[2],(x,7),(x+2,7),(x,8),(x+2,8),(x+1,9))
def stonerow(a,x,y,w,h,cuts):
    xs=[x]+list(cuts)+[x+w]
    for i in range(len(xs)-1): a.put(a.rect(xs[i],y,xs[i+1]-xs[i],h,1),STONE,r=2.2,base=a.r.choice((-.05,0,.09)))
def chips(a,n,x,y,w,h):
    for _ in range(n): px,py=x+a.r.randrange(w-2),y+a.r.randrange(h); a.tone(px,py,STONE,-1,2,1); a.tone(px+1,py+1,STONE,1)
@art('platforms/stone',48,12)
def f(a):
    stonerow(a,0,0,48,7,(13,27,39)); stonerow(a,0,6,48,6,(7,20,34)); chips(a,9,3,3,42,6); a.sil()
    for x,l,d in ((2,8,1),(15,5,0),(22,3,1),(31,7,2),(42,4,0)): a.px(x,1,MOSS[4],l,1); a.px(x,2,MOSS[3],l-1,1); a.px(x+1,3,MOSS[2],max(1,l-4),d or 1); a.pts(MOSS[1],(x+2,4+d))
@art('platforms/ice',48,12)
def f(a):
    a.put(a.rect(0,0,48,12,1.5),CYAN,r=4,base=.06); a.tone(3,5,CYAN,-1,42,2)
    for x,l in ((4,10),(17,5),(27,12)): a.px(x,1,WHITE,l,1)
    for x,n in ((8,6),(11,4),(25,6),(36,7),(39,4)): a.line(x+n,2,x,2+n,CYAN[5])
    for p in ((15,8,19,5),(19,5,21,9),(31,9,33,6),(43,4,41,8)): a.line(*p,CYAN[1])
    a.sil()
@art('platforms/conveyor',48,12)
def f(a):
    a.px(0,0,INK,48,12); a.put(a.rect(0,0,48,12,4),DARK,r=3)
    for x in (6,18,30,42): a.put(a.ell(x,6.5,3.6),IRON,r=2.6); a.pts(IRON[0],(x-1,6),(x,6),(x-1,7),(x,7))
    a.px(4,1,DARK[4],40,1); a.px(3,2,DARK[2],42,1)
    for x in range(4,44,8):
        for i in range(3): a.px(x+i,1+i,GOLD[4] if i<2 else GOLD[3],3,1)
    for x in range(5,44,6): a.pts(DARK[4],(x,10))
    a.a[a.rect(0,0,48,12,4).reshape(12,Q,48,Q).mean((1,3))<.5]=0; a.sil()
@art('platforms/cloud',36,12)
def f(a):
    m=a.ell(7,8,6.6,3.9)|a.ell(14,5.6,6.4,5.4)|a.ell(23,5.2,6,4.8)|a.ell(29.5,8,6.2,3.9)|a.rect(5,7,26,4.8,2); a.put(m,CREAM,r=4.5,base=.16,out=None)
    a.tone(4,9,CREAM,-1,28,1); a.tone(5,10,CREAM,-2,26,2); a.sil(c('4b3d70'))
    for x,y in ((18,6),(25,7),(9,9)): a.tone(x,y,CREAM,-1,3,1)
@art('platforms/vine',12,60)
def f(a):
    pts=[(6+1.6*math.sin(y/7),y) for y in range(0,59,3)]; a.put(a.path(pts,1.7),LEAF,r=1.6,base=-.05)
    for i,y in enumerate(range(3,56,7)):
        d=1 if i%2 else -1; x=6+1.6*math.sin(y/7); tip=x+d*5.2; a.put(a.poly((x,y+1),(x+d*2,y-2.4),(tip,y-1),(x+d*3.4,y+2.6)),MOSS,r=1.8,base=.08 if d<0 else -.02); a.line(x+d,y,x+d*3,y-1,MOSS[1])
    a.sil(); 
    for y in (18,39): x=int(6+1.6*math.sin(y/7)); a.px(x-1,y,PURP[4],2,2); a.pts(GOLD[4],(x,y+1)); a.pts(PURP[5],(x-1,y))
@art('platforms/seesaw',72,12)
def f(a):
    a.put(a.poly((29,12),(34.5,5),(37.5,5),(43,12)),IRON,r=3); a.px(35,7,IRON[5],2,2)
    a.px(0,0,INK,72,7); a.px(1,1,GOLD[4],70,1); a.px(1,2,WOOD[4],70,1); a.px(1,3,WOOD[3],70,2); a.px(1,5,WOOD[1],70,1); a.grain(10,2,52,3,WOOD,20)
    for x in (0,60): a.px(x,0,INK,12,7); a.px(x+1,1,RED[4],10,1); a.px(x+1,2,RED[3],10,2); a.px(x+1,4,RED[2],10,1); a.px(x+1,5,RED[1],10,1); a.px(x+4,2,CREAM[4],4,3)
    strap(a,33,0,6,7); a.pts(GOLD[2],(20,1),(48,1))
    for x,y in ((0,0),(71,0),(0,6),(71,6)): a.a[y,x]=0
@art('platforms/glass',144,12)
def f(a):
    G=c('6e96eb',150); a.px(0,0,INK,144,12); a.px(1,1,G,142,10); a.px(1,1,CYAN[5],142,1); a.px(1,2,c('a0ecfc',190),142,1); a.px(1,9,c('4672d0',190),142,1); a.px(1,10,c('344e96',220),142,1)
    for i in range(6):
        x=i*24; 
        for k,o,l in ((c('ffffff',230),5,6),(c('e4f4ff',200),8,6),(c('e4f4ff',170),15,4)): 
            for j in range(l): a.pts(k,(x+o+5-j,3+j if l==6 else 4+j))
        if i: a.px(x-2,0,INK,4,12); a.px(x-1,1,GOLD[4],1,2); a.px(x,1,GOLD[3],1,2); a.px(x-1,3,GOLD[2],2,6); a.px(x-1,9,GOLD[1],2,2)
    for x in (1,141): a.px(x,1,GOLD[3],2,3); a.px(x,4,GOLD[2],2,5); a.px(x,9,GOLD[1],2,2); a.px(x+2 if x==1 else x-1,1,INK,1,10)
@art('platforms/domino',72,36)
def f(a):
    P={1:((0,0),),2:((-1,-1),(1,1)),3:((-1,-1),(0,0),(1,1)),4:((-1,-1),(1,-1),(-1,1),(1,1))}
    for i in range(6):
        x=i*12+1; a.put(a.rect(x,0,10,36,2),STONE,r=3,base=.03); a.px(x+2,17,STONE[0],6,1); a.px(x+2,18,STONE[4],6,1)
        for cy,n in ((9,1+(i*3+1)%4),(26,1+(i*2+2)%4)):
            for dx,dy in P[n]: a.px(x+4+dx*2,cy-1+dy*3,INK,2,2); a.pts(STONE[5],(x+5+dx*2,cy+1+dy*3))
        chips(a,4,x+2,3,7,30)
        if i%2==0: a.px(x+2,1,MOSS[3],5,1); a.px(x+2,2,MOSS[2],2,2)
    a.sil()
@art('platforms/drawbridge',60,12)
def f(a):
    plankbody(a,0,60,seams=(10,20,30,40,50))
    for x in (4,51): strap(a,x,0,5,12); a.pts(IRON[5],(x+2,4),(x+2,8))
    a.px(9,8,INK,42,3); a.px(9,9,IRON[3],42,1); a.px(9,8,IRON[4],42,1); a.px(9,10,IRON[1],42,1)
    for x in (15,25,35,45): a.pts(IRON[5],(x,9))
@art('platforms/elevator',36,24)
def f(a):
    a.put(a.poly((3,8),(33,8),(28,15),(21,20),(18,23.5),(14,20),(7,15)),ROCK,r=5,base=.12); 
    for p in ((10,11,13,15),(13,15,12,18),(25,10,22,13)): a.line(*p,ROCK[1])
    stonerow(a,0,0,36,10,(12,24)); chips(a,6,3,3,30,5); a.sil()
    a.px(1,1,MOSS[4],34,1); [a.px(x,2,MOSS[3],l,1) for x,l in ((1,7),(11,4),(18,9),(30,4))]; a.pts(MOSS[2],(3,3),(4,3),(21,3),(22,3),(32,3))
    for x,y,d in ((18,11,1),(18,18,-1)):
        for i in range(3): a.px(x-1-i,y+i*d,CYAN[5] if i==0 else CYAN[4],2+2*i,1)
    a.pts(CYAN[2],(14,14),(21,14),(14,15),(21,15))
@art('platforms/bubbles',96,12)
def f(a):
    for i in range(4):
        x=3+i*24; k=a.put(a.ell(x+9,6,9,6),BLUE,r=5,alpha=135,out=c('e4f4ff',235),base=.05); a.px(x+3,3,c('ffffff',245),4,1); a.px(x+2,4,c('ffffff',245),2,2); a.px(x+12,9,c('f0dcff',220),3,1); a.pts(c('c898ff',230),(x+15,7),(x+15,8)); a.pts(c('ffffff',220),(x+8,2))
@art('platforms/floater',48,24)
def f(a):
    for x,h,w in ((7,8,3.4),(16,12,3.8),(25,13,4.4),(34,11,3.6),(41,8,3)):
        a.put(a.poly((x-w,9),(x+w,9),(x+w*.8,11+h*.4),(x,11+h),(x-w*.8,11+h*.4)),CYAN,r=2.4,out='tint'); a.line(x-1,12,x-1,9+h*.6,CYAN[5]); a.line(x+1,12,x,9+h*.8,CYAN[2])
    stonerow(a,0,0,48,12,(12,24,36)); chips(a,8,3,3,42,6); a.sil()
    a.px(2,1,CYAN[5],44,1); a.px(2,2,CYAN[3],44,1)
    for x in (5,17,29,41): a.px(x,5,CYAN[3],2,3); a.pts(CYAN[5],(x,5)); a.pts(CYAN[1],(x+1,7))
@art('platforms/seed',24,24)
def f(a):
    a.put(a.ell(12,17.5,7.5,6),WOOD,r=6,base=.05)
    for p in ((8,14,7,19),(12,13,12,21),(16,14,17,19)): a.line(*p,WOOD[1])
    a.pts(WOOD[5],(9,14),(9,15),(10,14)); a.put(a.path([(12,13),(11.5,9),(13,5)],1.2),MOSS,r=1.2)
    a.put(a.poly((12,10),(8,3.5),(1,3),(4,8.5)),MOSS,r=2.6,base=.1); a.put(a.poly((12.5,8),(14,2),(22,0),(20,6)),MOSS,r=2.6,base=.14); a.line(4,5,10,8,MOSS[1]); a.line(19,3,14,6,MOSS[2]); a.sil(); a.line(5,5,9,7,MOSS[2])
@art('platforms/barricade',12,36)
def f(a):
    for y in (0,12,24): a.put(a.rect(0,y,12,12,2.5),WOOD,r=4,base=.04); a.px(4,y+2,WOOD[1],1,8); a.px(8,y+2,WOOD[1],1,8); a.px(2,y+2,WOOD[5],1,3)
    a.sil()
    for y in (3,8,15,20,27,32): a.px(0,y-1,INK,12,3) if 0 else None; a.px(1,y,IRON[3],10,1); a.px(2,y,IRON[5],2,1); a.px(1,y+1,IRON[1],10,1)
@art('platforms/island',96,36)
def f(a):
    H=[]
    for x in range(96):
        t=abs(x-47.5)/48; H.append(max(10,min(35.4,11+25*(1-t**1.55)-2.2*abs(math.sin(x*.42))-1.6*math.sin(x*.17+1)-(1.5 if (x//7)%2 else 0))))
    H[0]=H[95]=22 if 0 else H[0]
    body=np.zeros((36*Q,96*Q),bool)
    for x in range(96): body[:int(H[x]*Q),x*Q:(x+1)*Q]=1
    a.put(body,ROCK,r=7,base=-.02,out=None)
    r=random.Random(9); cells=[]
    for row,y in enumerate(range(8,38,6)):
        for x in range(-4,100,11): cells.append((x+(row%2)*5+r.uniform(-2,2),y+r.uniform(-1.4,1.4),r.uniform(5,6.6),r.uniform(3.2,4.4)))
    yy,xx=np.mgrid[0:36*Q,0:96*Q]; xx=xx/Q; yy=yy/Q; D=np.stack([np.hypot((xx-p)/u,(yy-q)/v) for p,q,u,v in cells]); own=D.argmin(0)
    for i in range(len(cells)):
        m=(own==i)&(D[i]<1.12)&body
        if m.sum()>Q*Q*6: a.put(m,ROCK,r=2.6,base=.10-.010*cells[i][1]+r.uniform(-.05,.05))
    for x,y in ((20,12),(52,17),(70,11),(38,25)): a.px(x,y,PURP[4],2,2); a.pts(PURP[5],(x,y)); a.pts(PURP[2],(x+1,y+2))
    k=a.a[...,3]>0
    a.px(0,0,MOSS[4],96,1); a.px(0,1,MOSS[4],96,1); a.px(0,2,MOSS[3],96,2); 
    for x in range(96):
        d=int(4+2*abs(math.sin(x*.55))+1.5*abs(math.sin(x*.23+2))); a.px(x,4,MOSS[2],1,max(0,d-4)); a.px(x,d,MOSS[1],1,1); a.px(x,d+1,ROCK[0],1,1)
        if x%5==2: a.pts(MOSS[5],(x,1),(x+1,1))
        if x%7==3: a.pts(MOSS[2],(x,2))
    a.a[~k]=0; a.sil()
# --- movement
@art('gadgets/fan',24,24)
def f(a):
    a.put(a.rect(1,19,22,5,1),IRON,r=2); a.put(a.poly((8,20),(10,16),(14,16),(16,20)),IRON,r=2); a.put(a.ell(12,9.5,11,9.5),IRON,r=2.4); a.put(a.ell(12,9.5,8.6,7.2),DARK,flat=.18,out=None)
    for i in range(4):
        t=math.radians(45+90*i); a.put(a.path([(12+2*math.cos(t),9.5+1.7*math.sin(t)),(12+6*math.cos(t+.35),9.5+5*math.sin(t+.35))],1.2,2.6),CYAN,r=2,base=.1,out=None)
    a.put(a.ell(12,9.5,2.6),GOLD,r=2); a.sil(); a.pts(CYAN[4],(4,22),(11,22),(12,22),(19,22))
@art('gadgets/umbrella',24,36)
def f(a):
    for x,t,R_,b in ((6.5,-1.2,RED,0),(17.5,1.2,BLUE,.05),(12,0,GOLD,0)):
        a.put(a.path([(x+t*1.2,30),(x+t*2.4,5)],1.0),WOOD,r=1); a.put(a.poly((x-3.6,25),(x+t*2-.8,7),(x+t*2+.8,7),(x+3.6,25)),R_,r=3,base=b); a.line(x,23,x+t*2,10,R_[1]); a.put(a.arc(x+t*2.4+1.6,4.2,1.8,180,370,.9),WOOD,r=1,out=None,base=.1)
    a.put(a.poly((2,23),(22,23),(20,35.9),(4,35.9)),IRON,r=4); a.sil(); a.px(4,25,GOLD[4],16,1); a.px(4,26,GOLD[2],16,1); a.px(5,32,GOLD[4],14,1); a.px(5,33,GOLD[1],14,1)
@art('gadgets/grapple',12,48)
def f(a):
    a.put(a.rect(4,9,4,37),WOOD,r=2); a.grain(5,12,2,30,WOOD,8,(1,2)); a.put(a.rect(0,43,12,5,1),STONE,r=2)
    a.put(a.ell(6,5.5,6,5.5)&~a.ell(6,5.5,2.3,2.1),GOLD,r=2); a.sil()
    for y in (12,38): a.px(3,y,INK,6,3); a.px(4,y,IRON[4],4,1); a.px(4,y+1,IRON[2],4,1)
    for y in (18,20,22): a.px(4,y,CREAM[3],4,1); a.px(4,y+1,CREAM[1],4,1)
@art('gadgets/skates',24,12)
def f(a):
    for x in (0,12):
        a.put(a.rect(x+2,0,6,6,1)|a.rect(x+2,3,9.5,4.6,1.6),RED,r=2.6,base=.04); a.px(x+3,1,CREAM[4],3,1); a.px(x+7,4,CREAM[4],2,1); a.px(x+2,7,IRON[4],9,1)
        for w in (3.6,9): a.put(a.ell(x+w,9.7,2.3),GOLD,r=2)
    a.sil(); a.pts(FIRE[4],(0,5),(12,5),(1,4),(13,4)); a.pts(FIRE[3],(0,6),(12,6),(1,6),(13,6)); a.pts(FIRE[2],(0,4),(12,4))
def post(a,R_):
    a.put(a.rect(4,6,4,40),IRON,r=2); a.put(a.rect(0,43,12,5,1),STONE,r=2); a.put(a.ell(6,6,6),R_,r=3); a.put(a.ell(6,6,3),IRON,r=2); a.sil(); a.px(5,5,IRON[0],2,2)
    for y in (16,28): a.px(4,y,R_[4],4,1); a.px(4,y+1,R_[2],4,1)
art('gadgets/zip',12,48)(lambda a:post(a,GOLD)); art('gadgets/zip_end',12,48)(lambda a:post(a,RED))
@art('gadgets/net',72,12)
def f(a):
    a.px(3,2,INK,66,3); a.px(3,2,BLUE[4],66,1); a.px(3,3,BLUE[3],66,1); a.px(3,4,BLUE[1],66,1)
    for x in range(6,66,6): a.line(x,5,x+3,8,CREAM[4]); a.line(x+3,8,x+6,5,CREAM[2]); a.pts(GOLD[4],(x+3,8))
    a.px(5,9,IRON[4],62,1); a.px(5,10,IRON[1],62,1); a.px(5,11,INK,62,1)
    for x in (0,66): a.put(a.rect(x,0,6,12,1.5),WOOD,r=2.4); a.px(x+1,3,RED[3],4,2); a.px(x+1,3,RED[4],4,1)
    k=a.a[:,:6]; 
    for x0 in (0,66):
        for y in range(12): a.a[y,x0]=INK; a.a[y,x0+5]=INK
        a.px(x0,0,INK,6,1); a.px(x0,11,INK,6,1)
@art('gadgets/glider',36,24)
def f(a):
    P=R('4b3d70','8084b0','b0b6d8','d8dcf0','f6f4fc','ffffff')
    a.put(a.poly((9,13),(35.5,8.5),(14,21)),P,flat=.22,out='tint'); a.put(a.poly((0,4),(35.8,8.2),(11,14)),P,flat=.78,out='tint'); a.put(a.poly((0,4),(35.8,8.2),(7,9.5)),P,flat=.60,out=None)
    a.line(2,5,33,8,P[5]); a.line(10,13,33,9,P[1]); a.line(14,19,30,10,P[2]); a.sil(); a.px(12,10,RED[3],5,1); a.px(13,11,RED[2],3,1); a.px(13,9,RED[4],3,1)
@art('gadgets/swap',24,36)
def f(a):
    for y,h,R_,w in ((0,12,PURP,18),(11,11,GOLD,16),(21,11,PURP,18)): a.put(a.rect(12-w/2,y,w,h,2.5),R_,r=4)
    a.put(a.rect(0,31,24,5,1),STONE,r=2)
    for x in (0,20): a.put(a.poly((x if x else 0,2),(x+4,4),(x+4,10),(x+(0 if x else 1),8)) if 0 else a.rect(x,3,4,5,1),PURP,r=2)
    a.sil()
    for y in (4,25): a.px(6,y,WHITE,4,3); a.px(14,y,WHITE,4,3); a.px(8,y+1,INK,2,2); a.px(14,y+1,INK,2,2)
    a.px(8,9,PURP[0],8,1); a.pts(CREAM[5],(9,9),(12,9),(14,9)); a.px(9,29,PURP[0],6,1)
    a.glyph(6,13,["....x.......","xxxxxx......","....x..o....","......oooooo",".......o...."],{'x':WHITE,'o':GOLD[0]})
@art('gadgets/flag',24,48)
def f(a):
    a.put(a.rect(2,3,4,42),IRON,r=2); a.put(a.rect(0,43,9,5,1),STONE,r=2); a.put(a.ell(4,3,3.2),GOLD,r=2.6)
    m=a.poly((6,6),(12,5),(17,7),(23.6,6.5),(20,12.5),(23.6,19),(17,19.5),(12,17.5),(6,18.5)); a.put(m,RED,r=4,base=.06); a.tone(11,7,RED,1,3,10); a.tone(16,8,RED,-1,2,11); a.sil()
    a.glyph(9,9,["..x..","..x..","xxxxx",".xxx.",".x.x."],{'x':GOLD[5]})
@art('gadgets/bomb_dispenser',36,36)
def f(a):
    a.put(a.rect(10,26,16,10,1),IRON,r=3); a.px(13,31,INK,10,5); a.put(a.rect(3,6,30,22,2),WOOD,r=3,base=.02); a.grain(5,8,26,18,WOOD,16); a.put(a.rect(0,0,36,9,2),IRON,r=3.4)
    a.put(a.ell(18,17,9.4),GOLD,r=2.4); a.put(a.ell(18,17,7.2),DARK,flat=.1,out=None); a.put(a.ell(17.4,18.2,5.6),IRON,r=5,base=-.12); a.sil()
    a.line(20,13,22,11,CREAM[3]); a.pts(FIRE[4],(23,10),(22,10)); a.pts(FIRE[2],(24,9),(24,11)); a.pts(FIRE[5],(23,9))
    for x in (6,29): a.nail(x,10); a.nail(x,24)
    for x in (4,17,30): a.pts(IRON[5],(x,4)); a.pts(IRON[0],(x+1,5))
    a.px(14,33,FIRE[2],8,1); a.px(15,34,FIRE[3],6,2)
@art('gadgets/vortex',48,48)
def f(a):
    yy,xx=np.mgrid[0:48,0:48]; dx=xx-23.5; dy=yy-23.5; r=np.hypot(dx,dy); an=np.arctan2(dy,dx)
    v=(an/(2*math.pi)*3+np.log(r+1)*1.35)%1; s_=np.minimum(v,1-v)*2      # 0 = middle of an arm
    wid=np.interp(r,[4,12,23.5],[1.0,.72,.22]); on=(s_<wid)&(r<23.5)&(r>=4); lv=np.clip(1-s_/np.maximum(wid,.01),0,1)*.75+np.interp(r,[4,10,23],[.45,.18,0])
    i=np.clip(np.floor(lv*5+(BAY[yy%4,xx%4]-.5)*.35),0,5).astype(int); a.a[on]=np.array(PURP,np.uint8)[i][on]
    e=(r<23.5)&(r>=4)&~on&(r<15); a.a[e]=c('1a0a34',225); a.a[(r<6.2)]=PURP[5]; a.a[r<5]=PURP[4]; a.a[r<4]=INK; a.pts(WHITE,(22,22),(23,22),(22,23))
    for x,y in ((6,12),(40,9),(37,40),(10,38)): a.pts(PURP[5],(x,y))
def portal(a,R_):
    o=a.ell(12,24,12,24); a.put(o&~a.ell(12,24,7.4,18.6),STONE,r=3); 
    for t in range(0,360,36): x,y=12+12*math.cos(math.radians(t+12)),24+24*math.sin(math.radians(t+12)); x2,y2=12+8*math.cos(math.radians(t+12)),24+19*math.sin(math.radians(t+12)); a.line(x,y,x2,y2,STONE[0])
    k=o.reshape(48,Q,24,Q).mean((1,3))>=.5; a.a[~k]=0
    yy,xx=np.mgrid[0:48,0:24]; d=np.hypot((xx-11.5)/7.4,(yy-23.5)/18.6); an=np.arctan2((yy-23.5)/2.5,xx-11.5); v=np.clip(1-d,0,1)*1.15+.16*np.sin(an*2+d*9); i=np.clip(np.floor(v*6+(BAY[yy%4,xx%4]-.5)*.3),0,5).astype(int); m=d<1; a.a[m]=np.array(R_,np.uint8)[i][m]
    a.sil(); 
    for x,y in ((11,2),(11,44),(1,23),(21,23)): a.px(x,y,R_[4],2,2); a.pts(R_[5],(x,y)); a.pts(R_[2],(x+1,y+1))
art('portals/portal_in',24,48)(lambda a:portal(a,BLUE)); art('portals/portal_out',24,48)(lambda a:portal(a,FIRE))
