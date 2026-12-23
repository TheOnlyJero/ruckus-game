from kit import *
A={}
def art(name,w,h):
    def d(f):
        a=Art(w,h,sum(map(ord,name))); f(a); A[name]=a; return f
    return d
P0,P1,P2,P3,P4=c('120a30'),c('241a48'),c('3a3566'),c('5a52a0'),c('8c84d0')
RAR={'common':IRON,'uncommon':MOSS,'rare':BLUE,'epic':PURP,'legendary':GOLD}
for n,T in RAR.items():
    def gem(a,T=T): a.glyph(0,0,["....k....","...kAk...","..kABCk..",".kABBCDk.","kABBCCDDk",".kBBCDDk.","..kBCDk..","...kDk...","....k...."],{'k':INK,'A':T[5],'B':T[4],'C':T[3],'D':T[2]}); a.pts(WHITE,(3,3))
    art('ui/rarity_'+n,9,9)(gem)
    def card(a,T=T):
        a.put(a.rect(0,0,64,80,3),T,r=2.2,base=.02,out=INK); a.px(3,3,INK,58,74); a.px(4,4,P2,56,72); a.px(4,4,P3,56,1); a.px(4,75,P1,56,1); a.px(4,5,INK,56,42); a.px(6,6,T[2],52,40)
        D=[P0,P0,P1]+[tuple(int(P1[k]*(1-f)+T[1][k]*f) for k in range(3))+(255,) for f in (.35,.7,1)]
        for y in range(40):
            for x in range(50):
                v=max(0,min(5.99,6*(1-math.hypot((x-24.5)/34,(y-23)/27)))); i=int(v+(BAY[y%4,x%4]-.5)*.28); a.a[y+6,x+7]=D[max(0,min(5,i))]
        a.px(7,46,T[4],50,1)
        for x,y in ((1,1),(56,1),(1,72),(56,72)): a.put(a.rect(x,y,7,7,1.6),T,r=2.4,base=.1,out=INK); a.px(x+3,y+3,T[5],1,1)
        for x,y in ((0,0),(63,0),(0,79),(63,79)): a.a[y,x]=0
    art('ui/card_'+n,64,80)(card)
for n,T in (('preview_ok',MOSS),('preview_bad',RED)):
    def g(a,T=T):
        F=T[3][:3]+(70,); a.px(0,0,F,12,12)
        for x,y,w,h in ((0,0,4,1),(8,0,4,1),(0,11,4,1),(8,11,4,1),(0,0,1,4),(0,8,1,4),(11,0,1,4),(11,8,1,4)): a.px(x,y,T[4],w,h)
    art('ui/'+n,12,12)(g)
def button(a,T,w=32,h=32): a.px(0,0,INK,w,h); a.px(1,1,T[3],w-2,h-5); a.px(1,1,T[4],w-2,1); a.px(1,2,T[4],1,h-7); a.px(w-2,2,T[2],1,h-6); a.px(1,h-5,T[2],w-2,1); a.px(1,h-4,T[1],w-2,3); a.px(2,2,T[5],2,1); [a.a.__setitem__((y,x),0) for x,y in ((0,0),(w-1,0),(0,h-1),(w-1,h-1))]
def icon(a,masks,col=WHITE,sh=CREAM[2]):
    """white, with a soft shade on its lower right and a black line round it"""
    m=masks[0]
    for q in masks[1:]: m=m|q
    k=m.reshape(a.h,Q,a.w,Q).mean((1,3))>=.5; from scipy.ndimage import binary_dilation as bd
    a.a[bd(k,np.ones((3,3)))]=INK; a.a[k]=col; low=k&~np.roll(k,-1,0); a.a[low]=sh
@art('ui/confirm',32,32)
def f(a): button(a,MOSS); icon(a,[a.path([(9,14.5),(14,19.5),(23,8.5)],2.1)])
@art('ui/invalid',32,32)
def f(a): button(a,RED); icon(a,[a.path([(10.5,8.5),(21.5,19.5)],2.1),a.path([(21.5,8.5),(10.5,19.5)],2.1)])
@art('ui/rotate',32,32)
def f(a): button(a,BLUE); icon(a,[a.arc(16,14.5,7,-20,235,1.7),a.poly((18.4,13.4),(27,13.4),(22.8,7))])
@art('ui/more',32,32)
def f(a): button(a,PURP); icon(a,[a.path([(9.5,8),(15,14),(9.5,20)],1.9),a.path([(17,8),(22.5,14),(17,20)],1.9)])
@art('ui/map',32,32)
def f(a): button(a,PURP); icon(a,[a.ell(13.8,11.8,7.4)&~a.ell(13.8,11.8,4.6),a.path([(19.4,17.4),(23.6,21.4)],2)]); k=a.ell(13.8,11.8,4.5).reshape(32,Q,32,Q).mean((1,3))>=.5; a.a[k]=BLUE[3]; a.px(11,9,BLUE[5],3,1); a.px(11,10,BLUE[5],1,2)
@art('ui/slot',32,32)
def f(a): a.px(0,0,INK,32,32); a.px(1,1,P3,30,30); a.px(2,2,c('2a2548'),28,28); a.px(2,2,c('1a1436'),28,2); a.px(2,2,c('1a1436'),2,28); a.px(2,22,c('1e1a38'),28,8); a.px(1,1,P4,30,1); a.px(1,30,P2,30,1); [a.a.__setitem__((y,x),0) for x,y in ((0,0),(31,0),(0,31),(31,31))]
@art('ui/slot_selected',32,32)
def f(a): a.px(0,0,INK,32,32); a.px(1,1,GOLD[3],30,30); a.px(1,1,GOLD[5],30,1); a.px(1,2,GOLD[4],1,28); a.px(1,30,GOLD[1],30,1); a.px(30,2,GOLD[2],1,28); a.px(2,2,GOLD[2],28,28); a.px(3,3,c('4a4488'),26,26); a.px(3,3,P4,26,1); a.px(3,22,c('342e64'),26,7); [a.a.__setitem__((y,x),0) for x,y in ((0,0),(31,0),(0,31),(31,31))]
@art('ui/bet_plus',30,24)
def f(a): button(a,MOSS,30,24); icon(a,[a.rect(9,8.5,12,3),a.rect(13.5,4,3,12)])
@art('ui/bet_minus',30,24)
def f(a): button(a,RED,30,24); icon(a,[a.rect(9,8.5,12,3)])
@art('ui/bet_chip',11,11)
def f(a): a.put(a.ell(5.5,5.5,5.5),GOLD,r=2,base=.05); a.sil(); a.px(4,3,GOLD[1],3,5); a.px(4,3,GOLD[5],1,5); a.px(5,3,GOLD[4],1,5)
# ---------------------------------------------------------------- the six card pictures
def paper(a,T):
    a.put(a.rect(3,0,26,32,3),T,r=2.2,out=INK,base=.02); a.px(6,3,INK,20,26); a.px(7,4,T[0],18,24)
    for y in range(24):
        for x in range(18):
            if 1-math.hypot((x-8.5)/13,(y-12)/15)+(BAY[y%4,x%4]-.5)*.2>.45: a.a[y+4,x+7]=T[1]
@art('icons/tax',32,32)
def f(a):
    paper(a,MOSS); a.put(a.poly((11,7),(20,7),(18,11),(23,18),(23,25),(20,27.4),(10,27.4),(7.4,25),(7.4,18),(13,11)),SKIN,r=6,out=INK); a.px(12,11,RED[3],7,1); a.px(12,12,RED[1],7,1); a.put(a.ell(20.6,21.6,5.6),GOLD,r=2,out=INK,base=.05); a.px(20,19,GOLD[1],2,5); a.px(20,19,GOLD[5],1,5); a.px(10,16,SKIN[5],1,4)
@art('icons/thief',32,32)
def f(a):
    paper(a,BLUE); a.put(a.path([(23,9),(28.4,5.6)],1.2),DARK,r=1.2,out=INK); a.put(a.path([(24,11),(29,12)],1.2),DARK,r=1.2,out=INK); a.put(a.rect(5,7,21,9.4,4),DARK,r=4,out=INK,base=.06)
    for x in (9,17): a.put(a.ell(x+2.5,11.6,3,2.2),CREAM,flat=.95,out=None); a.px(x+2,11,INK,2,2)
    g=a.ell(16,22.6,4)
    for i in range(8): t=i*math.pi/4; g=g|a.path([(16,22.6),(16+5*math.cos(t),22.6+5*math.sin(t))],1.0)
    a.put(g&~a.ell(16,22.6,1.6),GOLD,r=2,out=INK,base=.1)
@art('icons/repo',32,32)
def f(a):
    paper(a,FIRE); a.put(a.rect(10,18,12,10,1),WOOD,r=2,out=INK); a.line(12,20,19,25,WOOD[5]); a.line(12,21,18,25,WOOD[1]); a.px(15,3,INK,3,7); a.px(16,3,IRON[4],1,6)
    for s in (-1,1): a.put(a.path([(16+s*2,11),(16+s*7,14.4),(16+s*6.2,20),(16+s*3.6,21.6)],1.5),IRON,r=1.4,out=INK,base=.1)
    for s in (-1,1): a.line(16+s*3,11,16+s*7-(1 if s>0 else 0),14,IRON[4]); a.line(16+s*7-(1 if s>0 else 0),15,16+s*6-(1 if s>0 else 0),19,IRON[4])
    a.put(a.rect(11.6,8,8.8,5,1.6),RED,r=2.4,out=INK,base=.1)
@art('icons/paint',32,32)
def f(a):
    paper(a,PURP); a.put(a.path([(18,13),(26,3.6)],1.4),WOOD,r=1.3,out=INK,base=.1); a.put(a.arc(14.6,14,7,180,360,.9,ry=7.4),IRON,r=1,out=None); a.put(a.poly((6.4,13),(22.6,13),(21,27.6),(8,27.6)),IRON,r=5,out=INK); a.put(a.ell(14.5,13.4,8.4,2.8),MOSS,r=2,out=INK,base=.16)
    for x,l in ((8,6),(11,3),(16,9),(19,4)): a.px(x,14,MOSS[4],2,l); a.px(x+1,15,MOSS[2],1,l-1); a.px(x,14+l,INK,2,1)
    a.px(24,3,INK,5,4); a.px(25,3,MOSS[4],3,3)
@art('icons/insurance',32,32)
def f(a):
    paper(a,RED); a.px(15,14,INK,3,13); a.px(16,14,WOOD[4],1,12); a.put(a.arc(13.6,25,2.6,0,180,1.0),WOOD,r=1,out=None,base=.1); a.put(a.ell(16,16,9.6,10.4)&a.rect(0,0,32,16),CREAM,r=8,out=INK,base=.05)
    a.put(a.ell(16,16,3.6,10)&a.rect(0,0,32,15.4),RED,r=5,out=RED[1],base=.12)
    for x in (6,12,20,26): a.put(a.ell(x,16.4,2.4,1.8),RED,flat=.0,out=None) if 0 else None
    a.px(15,4,GOLD[4],2,2); a.put(a.ell(21.4,23.6,3.4),GOLD,r=2,out=INK,base=.08); a.px(21,22,GOLD[1],1,4)
@art('icons/double',32,32)
def f(a):
    paper(a,GOLD); a.put(a.rect(13,13.4,13,13,2.4),CREAM,r=3,out=INK,base=.03); a.put(a.poly((11,3.4),(19.4,9.4),(13.4,18),(4.6,11.8)),CREAM,r=3,out=INK,base=.1)
    for x,y in ((16,16),(21,16),(16,21),(21,21),(11,9)): a.px(x,y,RED[2],2,2); a.pts(RED[4],(x,y))
    a.px(18,18,RED[2],3,3) if 0 else None
@art('mode_skyforge',64,64)
def f(a):
    for cx,cy,w in ((14,43,13.4),(50,43,13.4)):
        a.put(a.poly((cx-w,cy),(cx+w,cy),(cx+w*.8,cy+8),(cx+w*.35,cy+13),(cx,cy+20.6),(cx-w*.4,cy+13),(cx-w*.8,cy+8)),ROCK,r=6,out=INK,base=.16); a.line(cx-6,cy+8,cx-2,cy+14,ROCK[1]); a.line(cx+6,cy+8,cx+3,cy+13,ROCK[1])
        a.put(a.rect(cx-w-.4,cy-3,2*w+.8,7,2.4),MOSS,r=3.4,out=INK,base=.08)
        for i in range(-9,10,4): a.px(cx+i,cy+3,MOSS[2],2,2+(i%3))
    a.put(a.path([(24,34),(45,20)],3.1) if 0 else a.path([(22,38),(41,16)],2.9),WOOD,r=2.8,out=INK,base=.08)
    a.put(a.poly((25.6,8),(33,0.6),(56,20.4),(48.6,28)),IRON,r=6,out=INK,base=.02); a.put(a.poly((49,15.4),(51.6,12.6),(60.4,20.4),(48.6,33),(41,25.4),(43.6,22.6)),IRON,r=4,out=INK,base=.1) if 0 else None
    a.put(a.path([(36.6,9.6),(44,16.2)],0.1),GOLD,out=None) if 0 else None
    a.put(a.poly((34,7.4),(39.6,1.8+4),(46.8,12.4),(41,18.4)) if 0 else a.poly((36,17.2),(43.4,9.4),(47,12.6),(39.6,20.2)),GOLD,r=2.4,out=INK,base=.05)
    a.px(21,37,GOLD[4],2,2)
    for x,y,k in ((31,36,4),(35,40,3),(28,44,3),(36,32,5),(32,29,4)): a.px(x,y,FIRE[k],2,2); a.pts(FIRE[5],(x,y))
def small(a):
    q=A['mode_skyforge']; im=q.img().resize((21,21),Image.BOX); im=np.array(im); 
    for x0 in (1,14):
        a.put(a.poly((x0,16),(x0+9,16),(x0+6.6,20),(x0+4.5,23.6),(x0+2.4,20)),ROCK,r=3,out=INK,base=.2); a.px(x0,14,INK,9,3); a.px(x0+1,14,MOSS[4],7,1); a.px(x0+1,15,MOSS[3],7,1)
    a.put(a.path([(8,15.6),(15,8)],1.7),WOOD,r=1.4,out=INK,base=.15); a.put(a.poly((9,4.6),(13.4,.4),(21.6,7.6),(17.2,12)),IRON,r=3,out=INK,base=.1); a.line(9,14,14,9,WOOD[4]); a.line(13,2,18,6,IRON[5])
art('mode_skyforge_s',24,24)(small)
@art('ui/card_back',64,80)
def back(a):
    a.put(a.rect(0,0,64,80,3),GOLD,r=2.2,base=.02,out=INK); a.px(4,4,INK,56,72); a.px(5,5,PURP[1],54,70)
    for y in range(5,75):
        for x in range(5,59):
            u,v=(x-5+y-5)%12,(x-5-(y-5))%12; e=u==0 or v==0
            if e: a.a[y,x]=PURP[2]
            elif (u,v) in ((6,6),): a.px(x,y,PURP[3],1,1)
    a.px(5,5,PURP[3],54,1); a.px(5,5,PURP[3],1,70); a.px(5,74,PURP[0],54,1); a.px(58,5,PURP[0],1,70)
    a.put(a.poly((32,14),(56,40),(32,66),(8,40)),GOLD,r=2,out=INK,base=.04); a.put(a.poly((32,18.4),(52,40),(32,61.6),(12,40)),PURP,flat=.1,out=INK)
    for y in range(20,60):      # a soft light behind the hammer
        for x in range(13,51):
            if tuple(a.a[y,x])==PURP[1]:
                v=1-math.hypot((x-31.5)/17,(y-38)/18)+(BAY[y%4,x%4]-.5)*.14
                if v>.55: a.a[y,x]=PURP[3]
                elif v>.2: a.a[y,x]=PURP[2]
    a.put(a.poly((21,49),(43,49),(39,53),(34.6,55),(32,59.6),(29,55),(25,53)),ROCK,r=3,out=INK,base=.2); a.px(20,46,INK,24,4); a.px(21,47,MOSS[4],22,1); a.px(21,48,MOSS[3],22,1); a.pts(MOSS[2],(24,49),(25,49),(33,49),(38,49),(39,49))
    a.put(a.rect(30,32,4.4,15,1),WOOD,r=2,out=INK,base=.08); a.put(a.rect(22,24,20,10,1.6),IRON,r=4,out=INK,base=.04); a.px(30,25,GOLD[3],4,8); a.px(30,25,GOLD[5],4,1); a.px(30,32,GOLD[1],4,1)
    for x,y in ((1,1),(56,1),(1,72),(56,72)): a.put(a.rect(x,y,7,7,1.6),GOLD,r=2.4,base=.1,out=INK); a.px(x+3,y+3,RED[3],1,1); a.px(x+2,y+2,GOLD[5],1,1)
    for x,y in ((32,14),(32,65),(9,40),(54,40)): a.glyph(x-1 if x==32 else x-1,y-1,[".x.","xXx",".x."],{'x':GOLD[5],'X':WHITE})
    for x,y in ((0,0),(63,0),(0,79),(63,79)): a.a[y,x]=0
