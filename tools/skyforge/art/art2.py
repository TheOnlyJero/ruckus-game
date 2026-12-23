from kit import *
A={}
def art(name,w,h):
    def d(f):
        a=Art(w,h,sum(map(ord,name))); f(a); A[name]=a; return f
    return d
def base(a,x,y,w,R_=STONE): a.put(a.rect(x,y,w,a.h-y,1),R_,r=2.2)
Qm=["..xxxx..",".xxooxx.",".xx..xx.",".....xx.","....xxo.","...xxo..","...xx...","...oo...","...xx...","...xx..."]
def question(a,x,y,col,sh): a.glyph(x+1,y+1,Qm,{'x':INK,'o':INK}); a.glyph(x,y,Qm,{'x':col,'o':sh})
# ---------------------------------------------------------------- traps
@art('traps/alarm',24,24)
def f(a):
    base(a,2,20,20,IRON); a.put(a.rect(9,17,6,5),IRON,r=2); a.put(a.ell(12,10.5,10.5,10.3),RED,r=9,base=.04); a.sil()
    a.put(a.ell(12,11.5,4.6),DARK,r=2,base=-.2); a.px(11,10,IRON[5],2,2); a.pts(IRON[3],(12,11),(11,12)); a.px(6,4,WHITE,3,2); a.px(5,6,RED[5],1,2)
    a.put(a.ell(20.5,17,2.6),GOLD,r=2,out=INK)
@art('traps/axe',24,72)
def f(a):
    base_=a.put(a.rect(6,0,12,5,1),IRON,r=2)
    for i,y in enumerate(range(4,40,5)):
        if i%2==0: a.put(a.ell(12,y+2.8,2.6,3.4)&~a.ell(12,y+2.8,.9,1.7),IRON,r=1.3,base=.08)
        else: a.put(a.rect(11,y-.5,2,6.5,.8),IRON,r=1,out=None,base=-.1)
    a.put(a.rect(10,40,4,30,1),WOOD,r=2)
    for s,b in ((-1,.12),(1,-.10)): X=lambda v:12+s*v; a.put(a.poly((X(1.5),50),(X(5),49),(X(9.5),43.5),(X(11.6),50),(X(11.9),56),(X(11.2),62),(X(9),68),(X(5),61.5),(X(1.5),60)),IRON,r=4,base=b)
    a.sil()
    for s in (-1,1):
        X=[(9,46),(10,49),(11,53),(11,57),(10,62),(9,65)]
        for (x0,y0),(x1,y1) in zip(X,X[1:]): a.line(12+s*x0-(1 if s>0 else 0),y0,12+s*x1-(1 if s>0 else 0),y1,IRON[5] if s<0 else IRON[4])
    a.put(a.rect(8,50,8,10,1.5),GOLD,r=2.4,out=INK); a.px(11,53,RED[3],2,3); a.pts(RED[5],(11,53))
    for y in (42,45): a.px(10,y,INK,4,1); a.px(11,y,CREAM[3],2,1)
@art('traps/banana',24,12)
def f(a):
    a.put(a.poly((11,3),(14,4),(15.5,7),(23.5,8.4),(21,11.6),(14,11),(12,9)),GOLD,r=2.4,base=-.06); a.put(a.poly((11,3),(8.5,6),(0.4,8),(2,11.6),(9,11),(13,8)),GOLD,r=2.6,base=.08); a.put(a.poly((9.4,4),(14,4),(15,9),(13.4,11.8),(10,11.8),(9,8)),GOLD,r=2.4,base=.06)
    a.put(a.rect(10.2,0,3.4,5,1),GOLD,r=1.4); a.sil(); a.px(11,0,WOOD[0],2,1); a.px(11,1,WOOD[2],2,1); a.px(3,10,CREAM[3],5,1); a.px(16,10,GOLD[5],4,1); a.pts(GOLD[1],(12,8),(12,9),(11,10))
@art('traps/glove',24,24)
def f(a):
    a.put(a.rect(0,3,4,18,1),IRON,r=2)
    for i in range(3): x=3+i*2.6; a.put(a.path([(x,7),(x+2.2,17)],1.0),IRON,r=1,out=None,base=-.25); a.put(a.path([(x+.4,17),(x+2.6,7)],1.1),IRON,r=1,base=.12)
    a.put(a.rect(10,6,4.6,13,1),DARK,r=2); a.put(a.ell(17.4,10,6.6,8.2)|a.rect(13,3,6,14,3),RED,r=7,base=.05); a.put(a.path([(14.5,17),(19,17.6)],3.2),RED,r=3,base=.02); a.sil(); a.px(11,9,CREAM[4],2,6); a.px(15,4,RED[5],4,1); a.px(14,5,RED[5],2,2)
def teeth(a,x0,x1,y,up,n):
    w=(x1-x0)/n
    for i in range(n): x=x0+i*w; m=x+w/2; a.put(a.poly((x,y),(m,y-up),(x+w,y)),IRON,r=1.2,base=.1); 
@art('traps/bear',24,12)
def f(a):
    teeth(a,0.5,11,9.4,7.6,3); teeth(a,13,23.5,9.4,7.6,3); a.put(a.rect(0,8,24,4,1.6),IRON,r=2,base=-.12); a.put(a.ell(12,8,3.6,2),RED,r=2); a.sil()
    for x in (2,6,9,14,18,21): a.pts(IRON[5],(x,4),(x,5))
    for x in (3,19): a.pts(FIRE[2],(x,10),(x+1,10))
@art('traps/bear_shut',24,12)
def f(a):
    a.put((a.ell(12,11,9.6,10.6)&~a.ell(12,12,5.4,6))&a.rect(0,0,24,10),IRON,r=2,base=-.02)
    for i in range(5): a.pts(IRON[5],(7+i*2,3+(0 if 0<i<4 else 1))); a.pts(IRON[0],(8+i*2,4))
    a.put(a.rect(0,8,24,4,1.6),IRON,r=2,base=-.12); a.sil()
    for x in (3,19): a.pts(FIRE[2],(x,10),(x+1,10))
@art('traps/bumper',24,24)
def f(a):
    a.put(a.ell(12,12,12),IRON,r=2.6,base=.05); a.put(a.ell(12,12,9.2),RED,r=5); a.put(a.ell(12,12,5.6),CREAM,r=2); a.put(a.ell(12,12,3.8),GOLD,r=3.6,base=.05); a.sil()
    a.px(6,5,WHITE,3,1); a.px(5,6,WHITE,1,2); 
    for x,y in ((11,1),(11,21),(1,11),(21,11)): a.px(x,y,IRON[5],2,2); a.pts(IRON[2],(x+1,y+1))
@art('traps/fakebox',24,24)
def f(a):
    a.put(a.rect(0,0,24,24,3),BLUE,r=4,base=.04); a.put(a.rect(3,3,18,18,2),PURP,flat=.42); a.px(4,4,PURP[4],16,1); a.px(4,19,PURP[1],16,1); a.sil()
    for x,y in ((1,1),(18,1),(1,18),(18,18)): a.px(x,y,GOLD[2],5,5); a.px(x,y,GOLD[4],5,1); a.px(x,y,GOLD[4],1,5); a.px(x+4,y+1,GOLD[1],1,4); a.px(x+1,y+4,GOLD[1],4,1); a.px(x+2,y+2,IRON[5],1,1)
    for x,y in ((1,1),(22,1),(1,22),(22,22)): a.pts(INK,(x,y))
    question(a,8,7,CREAM[5],CREAM[3])
@art('traps/glue',48,12)
def f(a):
    G=R('8a6a3c','c8a458','e8cc80','f8e8a8','fff8d8','ffffff'); a.put(a.ell(24,9.4,22,2.9)|a.ell(12,7.6,8.4,4)|a.ell(31,7.2,9,4.6)|a.ell(41,9,5.6,2.8),G,r=4.4,base=.05); a.sil(c('4a2c20')); a.px(8,5,WHITE,5,1); a.px(27,4,WHITE,6,1); a.px(26,5,WHITE,2,1); a.px(39,8,WHITE,3,1)
    a.put(a.ell(21,3,2,2),G,r=2,out=c('4a2c20'))
@art('traps/lava',24,24)
def f(a):
    a.put(a.arc(12,9,8.6,180,360,1.1,ry=8.4),IRON,r=1); a.put(a.poly((1.4,8),(22.6,8),(19.4,23.8),(4.6,23.8)),IRON,r=6,base=-.06); a.put(a.ell(12,8.5,10.4,3.6),FIRE,r=3.4,base=.18); a.sil()
    a.px(7,7,FIRE[5],5,1); a.px(5,8,FIRE[5],2,1); a.pts(FIRE[1],(14,9),(17,8),(9,10)); 
    a.px(16,11,FIRE[2],3,7); a.px(16,11,FIRE[4],2,5); a.pts(FIRE[5],(16,12),(16,13)); a.pts(INK,(16,18),(17,18),(18,18),(15,16),(19,16)); a.px(3,14,IRON[4],12,1); a.px(3,15,IRON[1],12,1); a.px(5,20,IRON[4],14,1); a.px(5,21,IRON[1],14,1)
    a.pts(FIRE[4],(6,4),(18,3)); a.pts(FIRE[2],(12,3))
@art('traps/mirror',12,48)
def f(a):
    a.put(a.rect(0,0,12,48,5),GOLD,r=2.4,base=.04); a.put(a.rect(2,3,8,41,3),BLUE,flat=.62); a.sil()
    for y in (6,26):
        for i in range(6): a.pts(CYAN[5],(3+i,y+6-i),(3+i,y+7-i)); 
        for i in range(6): a.pts(CYAN[4],(3+i,y+11-i))
    a.px(3,41,BLUE[2],6,2); a.px(8,6,BLUE[2],1,36); a.px(5,0,RED[3],2,2); a.pts(RED[5],(5,0)); a.px(1,45,GOLD[1],10,1)
@art('traps/mushroom',24,24)
def f(a):
    a.put(a.poly((9,12),(15,12),(16.4,23.8),(7.6,23.8)),CREAM,r=4,base=.02); a.put(a.ell(12,11.6,12,11.4)&a.rect(0,0,24,13.4),PURP,r=8,base=.03); a.px(2,13,PURP[0],20,1); a.px(4,14,CREAM[2],16,1); a.sil(); 
    for x,y,w,h in ((5,6,4,3),(12,2,4,2),(16,7,3,3),(10,9,3,2),(2,10,2,2)): a.px(x,y,CREAM[4],w,h); a.px(x,y+h-1,CREAM[2],w,1); a.px(x,y,WHITE,w-1,1)
    a.px(9,18,INK,2,1); a.px(13,18,INK,2,1); a.pts(PURP[2],(11,20),(12,20)); a.pts(CREAM[1],(4,15),(19,15)) if 0 else None
@art('traps/piano',48,24)
def f(a):
    a.put(a.rect(3,2,42,12,1),WOOD,r=3,base=-.02); a.grain(5,5,38,8,WOOD,14); a.put(a.rect(0,0,48,4,1),WOOD,r=2,base=.12); 
    for x in (3,40): a.put(a.rect(x,15,5,9,1),WOOD,r=2)
    a.put(a.rect(11,14,26,8),DARK,flat=.12); a.put(a.rect(0,11,48,8,1),WOOD,r=2.4,base=.02); a.sil()
    a.px(2,13,CREAM[4],44,3); a.px(2,16,CREAM[2],44,1)
    for i,x in enumerate(range(5,45,3)):
        a.px(x-1,13,CREAM[2],1,4)
        if i%7 not in (2,6): a.px(x-2 if 0 else x-1,13,INK,2,2)
    a.px(18,5,CREAM[4],12,5); a.px(18,9,CREAM[2],12,1)
    for x,y in ((20,6),(24,7),(27,6)): a.px(x,y,INK,1,2); a.pts(INK,(x-1,y+1))
    for x in (21,25): a.px(x,20,GOLD[3],3,1); a.pts(GOLD[5],(x,20))
@art('traps/spikes',24,12)
def f(a):
    for x in (0,6,12,18): a.put(a.poly((x+.2,9),(x+2.6,0),(x+3.4,0),(x+5.8,9)),IRON,r=2,base=.05)
    a.put(a.rect(0,8,24,4,1),IRON,r=2,base=-.14); a.sil()
    for x in (0,6,12,18): a.px(x+2,3,IRON[5],1,4); a.px(x+3,3,IRON[2],1,5); a.pts(WHITE,(x+2,1),(x+2,2)); a.pts(IRON[4],(x+3,9))
@art('traps/spring',24,12)
def f(a):
    for i in range(4): x=4+i*4.4; a.put(a.path([(x+2,3.6),(x-.6,9)],.95),IRON,r=1,out=None,base=-.3); 
    for i in range(4): x=4+i*4.4; a.put(a.path([(x-.4,3.6),(x+2.4,9)],1.0),IRON,r=1,out=None,base=.15)
    a.put(a.rect(0,0,24,4.4,1),RED,r=2,base=.05); a.put(a.rect(1,9,22,3,1),IRON,r=1.6); a.sil(); a.px(2,1,RED[5],14,1); a.px(9,2,CREAM[4],6,1)
@art('traps/tesla',12,48)
def f(a):
    a.put(a.rect(0,41,12,7,1),DARK,r=2.4,base=.08); a.put(a.rect(3,10,6,33),SKIN,r=3,base=-.04); 
    for y in range(12,42,2): a.tone(4,y,SKIN,-1,4,1)
    a.put(a.ell(6,6.5,6,5.2),IRON,r=4,base=.08); a.sil(); a.px(5,42,PURP[4],2,2); a.pts(PURP[5],(5,42)); a.px(2,45,GOLD[3],8,1); a.px(3,4,WHITE,2,1); a.pts(PURP[5],(8,8),(9,7)); a.px(2,11,INK,8,1)
@art('traps/whoopee',24,12)
def f(a):
    P=R('6b1c48','a83c70','d8608c','f48cac','ffb8c8','ffe4e8'); a.put(a.poly((14,6),(20,6.4),(23.8,4),(23.8,11.8),(20,10),(14,11)),P,r=2,base=-.08); a.put(a.ell(8.8,7,8.8,5),P,r=5,base=.06); a.sil()
    for x in range(2,17,3): a.pts(P[1],(x,9)); 
    a.px(5,3,P[5],4,1); a.px(4,4,P[5],1,1); a.px(22,6,P[0],1,4)
# ---------------------------------------------------------------- turrets (they face right)
def wheel(a,cx,cy,r,n=8,R_=WOOD):
    a.put(a.ell(cx,cy,r)&~a.ell(cx,cy,r*.68),R_,r=1.6,base=.05)
    for i in range(n//2): t=math.pi*i/(n//2)+.4; a.put(a.path([(cx-r*.75*math.cos(t),cy-r*.75*math.sin(t)),(cx+r*.75*math.cos(t),cy+r*.75*math.sin(t))],.62),R_,r=1,out=None,base=.05)
    a.put(a.ell(cx,cy,max(1.8,r*.3)),GOLD,r=2)
@art('turrets/cannon',48,36)
def f(a):
    a.put(a.poly((3,32),(3,23),(8,23),(8,20),(14,20),(14,18),(34,18),(37,32)),WOOD,r=3); a.grain(6,24,28,7,WOOD,12)
    a.put(a.poly((6,8),(40,8.6),(40,20.4),(6,22)),IRON,r=7.5,base=-.14); a.put(a.ell(8.5,14.6,7.6,8),IRON,r=7.5,base=-.12); a.put(a.ell(1.9,14.6,2.4),IRON,r=2); a.put(a.rect(39,5.6,8.6,17.6,2.4),IRON,r=5,base=-.06)
    a.put(a.rect(16,6.6,4.4,16.2,1),GOLD,r=2.4); a.put(a.rect(31,7,3.4,14.6,1),GOLD,r=2); 
    for x in (11,29): wheel(a,x,29,6.8)
    a.sil(); a.px(45,9,INK,3,11); a.px(44,10,IRON[1],1,9); a.line(8,7,10,3,CREAM[2]); a.pts(FIRE[3],(10,2),(11,3)); a.pts(FIRE[5],(11,2)); a.pts(FIRE[2],(12,1),(12,3))
    a.px(5,20,INK,0,0) if 0 else None
@art('turrets/cannon_ball',11,11)
def f(a): a.put(a.ell(5.5,5.5,5.5),IRON,r=5.2,base=-.12); a.sil(); a.px(3,2,IRON[5],2,2)
@art('turrets/dart',24,24)
def f(a):
    base(a,2,20,18); a.put(a.rect(14,8.6,10,8,1.4),IRON,r=3); a.put(a.rect(1,4,16,17,1.6),WOOD,r=3,base=.03); a.sil(); a.px(3,9,WOOD[1],12,1); a.px(3,15,WOOD[1],12,1); a.grain(3,6,12,13,WOOD,6)
    for x,y in ((2,5),(13,5),(2,17),(13,17)): a.px(x,y,GOLD[3],3,3); a.pts(GOLD[5],(x,y)); a.pts(GOLD[1],(x+2,y+2))
    a.px(22,10,INK,2,5); a.put(a.rect(5,0,7,5.4,1.6),MOSS,r=2.4,out=INK,base=.08); a.px(18,9,IRON[5],2,1)
@art('turrets/dart_shot',13,5)
def f(a): a.glyph(0,0,["rrk....kk....","krrk..kkiik..","kwwwwwwwwiiik","kddk..kkijk..","ddk....kk...."],{'r':RED[3],'k':INK,'w':WOOD[4],'i':IRON[5],'j':IRON[3],'d':RED[1]})
@art('turrets/laser',24,36)
def f(a):
    a.put(a.rect(2,31,20,5,1.5),STONE,r=2.4); a.put(a.rect(9,20,6,13),IRON,r=3); a.put(a.poly((3,14),(8,14),(9,20),(15,20),(16,14),(20,14),(18,24),(5,24)),GOLD,r=2.4); a.put(a.rect(4,0,12,4.6,1.6),GOLD,r=2.2)
    a.put(a.rect(0,4,19,11.4,3),PURP,r=5,base=.04); a.put(a.rect(17,3,7,13.4,1.6),GOLD,r=2.6); a.sil(); a.px(21,6,CYAN[3],2,7); a.px(21,7,CYAN[5],2,3); a.px(3,6,PURP[5],9,1); a.put(a.ell(7.5,10,3.2),CYAN,r=3,out=PURP[0],base=.1); a.px(13,8,PURP[1],1,5); a.px(15,8,PURP[1],1,5)
@art('turrets/slimegun',36,24)
def f(a):
    a.put(a.rect(3,19,26,5,1),STONE,r=2); a.put(a.rect(17,7,15,11,1),IRON,r=4.4); a.put(a.rect(30,4,6,17,2),IRON,r=2.6); a.put(a.rect(2,3,18,15,3),MOSS,r=6,base=.03); a.put(a.rect(1,0,20,4.6,1.4),IRON,r=2); a.put(a.rect(1,16,20,4.6,1.4),IRON,r=2); a.sil()
    a.px(4,5,c('d8f8e0'),14,1); a.px(4,6,MOSS[5],14,1); a.px(4,8,WHITE,1,5); a.px(5,8,MOSS[5],1,3); a.px(9,9,INK,2,3); a.px(14,9,INK,2,3); a.pts(WHITE,(9,9),(14,9)); a.px(11,13,MOSS[1],3,1)
    a.px(34,8,INK,2,9); a.px(34,9,MOSS[4],1,6); a.px(34,15,MOSS[2],1,1); a.px(33,17,MOSS[3],1,3); a.pts(MOSS[4],(33,17)); a.px(23,8,IRON[5],6,1); a.pts(MOSS[4],(6,14),(16,13))
@art('turrets/bubblegun',24,24)
def f(a):
    P=R('6b1c48','a83c70','d8608c','f48cac','ffb8c8','ffe4e8'); base(a,3,20,15); a.put(a.rect(5,14,8,8),IRON,r=3); a.put(a.rect(1,7,15,12,4),P,r=5,base=.03); a.put(a.ell(18.4,12.4,5.6,7.6)&~a.ell(18.4,12.4,2.8,4.8),GOLD,r=2,base=.05); a.sil()
    a.a[a.ell(18.4,12.4,2.6,4.6).reshape(24,Q,24,Q).mean((1,3))>=.5]=c('a0ecfc',150); a.pts(WHITE,(17,10),(17,11),(18,9)); a.put(a.ell(7,3.6,3.2),CYAN,r=3,out=CYAN[2],base=.16); a.pts(WHITE,(6,2)); a.put(a.ell(12.4,4.8,1.9),CYAN,r=2,out=CYAN[2],base=.16); a.px(5,11,P[5],5,1); a.px(5,14,P[1],6,2); a.px(5,14,CYAN[4],4,1)
@art('turrets/freeze',24,24)
def f(a):
    base(a,3,20,15); a.put(a.rect(6,14,8,8),IRON,r=3); a.put(a.poly((1,6),(14,5),(20,3),(20,20),(14,18),(1,17)),CREAM,r=5.6,base=-.02); a.put(a.rect(18,2,6,19,2.4),CYAN,r=3,base=.05); a.sil(); a.px(21,6,INK,3,11); a.px(20,6,CYAN[1],1,11); a.px(22,9,CYAN[4],2,5); a.px(22,10,WHITE,2,2)
    a.px(6,6,BLUE[2],3,12); a.px(6,6,BLUE[4],3,2); a.px(6,8,BLUE[3],1,8)
    for x,l in ((11,3),(14,4)): a.px(x,18,CYAN[5],1,l); a.px(x+1,18,CYAN[3],1,l-1)
    a.glyph(11,9,["x.x.x",".xxx.","xx.xx",".xxx.","x.x.x"],{'x':CYAN[2]})
@art('turrets/harpoon',36,24)
def f(a):
    G=R('1c4048','2c6c68','4c9c8c','84c8b0','b8e8d0','ecfff4'); base(a,8,20,18); a.put(a.poly((11,12),(23,12),(20.6,22),(13.4,22)),G,r=3,base=-.08)
    a.put(a.rect(4,6,23,9,2),G,r=4.4,base=.04); a.put(a.rect(2,4,5,13,1.6),RED,r=2.4); a.put(a.path([(3,16),(1.6,21)],1.4),RED,r=1.3); a.put(a.ell(17,12.6,3),GOLD,r=2.4); a.sil()
    a.px(27,8,INK,5,5); a.px(27,9,WOOD[4],5,1); a.px(27,10,WOOD[2],5,2); a.glyph(29,5,["k......","kkk....","kiikk..","kiiiikk","kjjjkk.","kjjkk..","kkk....","k......"],{'k':INK,'i':IRON[5],'j':IRON[3]}); a.px(9,7,G[5],10,1); a.px(23,6,GOLD[3],2,9); a.px(23,6,GOLD[5],1,3)
@art('turrets/chicken',12,12)
def f(a): a.glyph(0,0,["......kRRk..",".kk..kRWRkk.","kWWk.kWWWWkk","kWWWkkWWeWoo","kWWWWWWWWWko","kWWWWWWWWRk.","kwWWsWWWWk..",".kwWsssWwk..",".kkwwwwwk...","..kkkkkk....","...o.o......","...oo.oo...."],{'k':INK,'R':RED[3],'W':CREAM[4],'w':CREAM[2],'s':CREAM[3],'e':INK,'o':GOLD[2]})
@art('turrets/chickengun',24,24)
def f(a):
    base(a,2,21,16); a.put(a.rect(14,12,9.8,9,1.4),IRON,r=3); a.put(a.rect(0,10,17,12,1),WOOD,r=2.4); a.sil(); a.px(3,13,WOOD[1],11,6); a.px(3,13,WOOD[0],11,1)
    for i in range(6): a.px(3+i*2-(1 if i else 0),18-i,WOOD[4],2,1)
    a.nail(1,11); a.nail(15,11); a.px(22,14,INK,2,5); a.px(16,13,IRON[5],3,1)
    a.glyph(2,0,["......kRRk..",".kk..kRWRkk.","kWWk.kWWWWkk","kWWWkkWWeWoo","kWWWWWWWWWko","kWWWWWWWWRk.","kwWWsWWWWk..",".kwWsssWwk..","yykwwwwwkyy.","yYyyYyyYyyYy"],{'k':INK,'R':RED[3],'W':CREAM[4],'w':CREAM[2],'s':CREAM[3],'e':INK,'o':GOLD[2],'y':GOLD[3],'Y':GOLD[4]})
@art('turrets/catapult',36,24)
def f(a):
    a.put(a.path([(28,4),(9,16)],1.7),WOOD,r=1.6,base=.12); a.put(a.path([(15,20),(20,7)],1.5),WOOD,r=1.4); a.put(a.path([(25,20),(20,7)],1.5),WOOD,r=1.4,base=-.08); a.put(a.rect(1,17,34,4.4,1),WOOD,r=2,base=.03)
    for x in (7,29): wheel(a,x,20,3.9,6)
    a.put(a.ell(7,14,4.4),IRON,r=4,base=-.05); a.put(a.rect(24,1,11,4.2,1.6)|a.rect(32,0,3.4,5,1),RED,r=2.2,base=.05); a.sil(); a.px(18,8,CREAM[4],5,1); a.px(18,9,CREAM[2],5,1); a.px(18,11,CREAM[3],4,1); a.px(26,2,RED[5],4,1); a.px(5,12,IRON[5],2,1); a.px(12,18,GOLD[4],2,2); a.px(22,18,GOLD[4],2,2)
@art('turrets/echo',36,24)
def f(a):
    base(a,3,20,18); a.put(a.rect(2,9,15,12,2),WOOD,r=3); a.put(a.poly((9,8),(16,8),(25,5),(33,.4),(33,23.6),(25,18),(16,15),(9,15)),PURP,r=7,base=.03)
    for p in ((17,9,30,3),(18,13,31,17)): a.line(*p,PURP[1])
    a.put(a.ell(32,12,4,12),GOLD,r=1.8); a.put(a.ell(32.4,12,2.4,9.6),PURP,flat=.02,out=None); a.sil(); a.px(31,14,PURP[1],2,5); a.px(32,11,PURP[4],1,3); a.put(a.ell(7.4,14.8,3.4),CYAN,r=3,out=INK,base=.06); a.px(6,13,WHITE,1,1); a.px(12,9,PURP[5],7,1)
@art('turrets/confetti',24,24)
def f(a):
    base(a,1,20,18); a.put(a.rect(4,16,12,6,1),IRON,r=2.4); a.put(a.poly((3.6,17),(9.4,5),(20.6,9.4),(15,21)),RED,r=6,base=.04)
    for i,(p,q) in enumerate((((5.5,13),(16.6,17.4)),((8,8.8),(18.8,13)))): a.put(a.path([p,q],.9),CREAM,r=1,out=None)
    a.put(a.path([(9,4.6),(21,9.2)],1.9),GOLD,r=1.8,base=.05); a.sil(); a.px(11,4,INK,0,0) if 0 else None
    for x,y,k in ((12,0,CYAN[4]),(17,1,GOLD[4]),(21,4,PURP[4]),(15,3,MOSS[4]),(20,0,RED[4]),(23,1,CYAN[4]),(9,1,PURP[4])): a.px(x,y,k,1 if x>22 else 2,1); a.px(x,y+1,k,1,1)
@art('turrets/magnet',12,48)
def f(a):
    a.put(a.rect(0,43,12,5,1),STONE,r=2); a.put(a.rect(4,15,4,30),IRON,r=2); m=(a.ell(6,12,6,6.6)|a.rect(0,0,12,12))&~(a.rect(4,0,4,12)|a.ell(6,12,2,2.4)); a.put(m,RED,r=2.2,base=.05); a.sil()
    for x in (0,8): a.px(x+1,1,IRON[5],2,3); a.px(x,4,INK,4,1); a.pts(IRON[3],(x+2,2),(x+2,3))
    for y in (24,34): a.px(4,y,GOLD[4],4,1); a.px(4,y+1,GOLD[2],4,1)
@art('turrets/sun',36,36)
def f(a):
    base(a,7,31,22); a.put(a.rect(15.4,25,5.2,8),IRON,r=2.4); a.put(a.arc(18,14.4,14.4,20,160,1.5),IRON,r=1.4); a.put(a.ell(18,13.6,13.4),GOLD,r=3,base=.05); a.put(a.ell(18,13.6,9.6),CYAN,r=9,base=.12); a.sil()
    for i in range(7): a.pts(WHITE,(12+i,14-i),(12+i,15-i)); a.pts(CYAN[5],(15+i,17-i))
    a.put(a.ell(20,16.6,2.6),FIRE,r=2.4,base=.25,out=None)
    for x in (3.8,32.2): a.put(a.ell(x,13.6,2.6),GOLD,r=2,out=INK)
@art('turrets/gatling',36,24)
def f(a):
    a.put(a.path([(14,18),(2,22.4)],1.6),WOOD,r=1.4)
    for y,b in ((11.4,-.18),(4.4,.1),(7.9,-.02)): a.put(a.rect(16,y,18,3.8,1),IRON,r=1.9,base=b)
    a.put(a.rect(6,3,12,13,2),GOLD,r=5); a.put(a.rect(9,0,5,4.4,1),IRON,r=2); a.put(a.rect(24,3,3.4,13.4,1),GOLD,r=2); a.put(a.rect(32,3,4,13.4,1.4),IRON,r=2); a.put(a.path([(1.6,6),(1.6,10.6),(6,10.6)],1.1),IRON,r=1); a.put(a.ell(1.9,4.6,1.9),RED,r=2); wheel(a,17,17,7,8); a.sil()
    for y in (5,9,13): a.px(34,y,INK,2,2)
    a.px(8,5,GOLD[5],5,1)
@art('turrets/bubble_shot',10,10)
def f(a): a.put(a.ell(5,5,5),R('4672d0','6e96eb','8cb4f4','a0d8fc','c8f0ff','f0ffff'),r=5,alpha=160,out=c('e4f4ff',245),base=.12); a.px(3,2,WHITE,2,1); a.px(2,3,WHITE,1,2); a.px(6,7,c('f0b0f0',235),1,1)
@art('turrets/ice_shot',10,8)
def f(a): a.glyph(0,0,["....kk....","..kkwakk..",".kwwaabbk.","kwwaaabbck","kwaaabbcck",".kaabbcck.","..kkbckk..","....kk...."],{'k':INK,'w':WHITE,'a':CYAN[4],'b':CYAN[3],'c':CYAN[2]})
@art('turrets/hook',8,8)
def f(a): a.glyph(0,0,[".....kk.","....kIk.","kkkkkkIk","kIIIIIIk","kjjkkIjk","kkk.kjk.","...kjk..","...kk..."],{'k':INK,'I':IRON[5],'j':IRON[3]})
@art('turrets/echo_rang',10,10)
def f(a): a.glyph(0,0,["...kkkk...",".kkPPPPk..","kPPpppPPk.","kPpkkkpPPk","kPk...kpPk","......kpPk",".....kppqk","..kkkppqk.",".kPppqqk..","..kkkkk..."],{'k':INK,'P':PURP[5],'p':PURP[4],'q':PURP[2]})
# ---------------------------------------------------------------- tricks
@art('sabotage/bell',24,36)
def f(a):
    a.put(a.rect(0,31,24,5,1),STONE,r=2); 
    for x in (0,20): a.put(a.rect(x,3,4,30,.6),WOOD,r=2)
    a.put(a.rect(0,0,24,5,1),WOOD,r=2.2,base=.06); a.put(a.path([(12,25),(12,28)],2),IRON,r=1.8); a.put(a.poly((9.6,9),(14.4,9),(16.6,12),(17.4,19),(19.8,24),(19.8,26),(4.2,26),(4.2,24),(6.6,19),(7.4,12)),GOLD,r=5.4,base=.02); a.sil(); a.put(a.rect(9.4,4,5.2,5.4,1),IRON,r=2,out=INK)
    a.px(5,23,GOLD[5],8,1); a.px(5,24,GOLD[1],14,1); a.px(8,14,GOLD[1],8,1); a.px(9,11,WHITE,1,4)
@art('sabotage/bubble',24,24)
def f(a):
    a.put(a.poly((5,3),(19,3),(18,8),(13.4,12),(18,16),(19,21),(5,21),(6,16),(10.6,12),(6,8)),CYAN,r=4,base=.14); a.put(a.poly((7.4,7),(16.6,7),(12.6,11),(11.4,11)),GOLD,flat=.6,out=None); a.put(a.poly((6.6,20),(17.4,20),(16,17),(12,15.4),(8,17)),GOLD,r=3,out=None,base=.1); a.px(11,11,GOLD[4],2,5)
    for x in (2.6,18.6): a.put(a.rect(x,2,2.8,20),WOOD,r=1.4)
    for y in (0,19.6): a.put(a.rect(1,y,22,4.4,1.4),GOLD,r=2.2)
    a.sil(); a.pts(WHITE,(7,5),(7,6),(8,17))
@art('sabotage/crate',24,24)
def f(a):
    a.put(a.rect(0,0,24,24,1),WOOD,r=2,base=.04); a.put(a.rect(4,4,16,16),WOOD,flat=.24)
    for y in (8,12,16): a.px(5,y,WOOD[0],14,1)
    a.grain(5,5,14,14,WOOD,6); a.grain(1,1,22,3,WOOD,4); a.sil()
    for x,y in ((1,1),(19,1),(1,19),(19,19)): a.px(x,y,IRON[2],4,4); a.px(x,y,IRON[4],4,1); a.pts(IRON[5],(x+1,y+2)); a.px(x+3,y+1,IRON[1],1,3)
    question(a,8,7,GOLD[4],GOLD[2])
@art('sabotage/decoy',24,48)
def f(a):
    a.put(a.rect(2,43,20,5,1.4),STONE,r=2.4); a.put(a.path([(12,30),(17.5,35),(15,42)],1.9),WOOD,r=1.8,base=-.06); a.put(a.rect(7.6,8,8.8,36,2),WOOD,r=4.4)
    for p in (((12,16),(1.9,14)),((12,16),(22,14)),((12,24.6),(21.6,26))): a.put(a.path(list(p),2.0,1.5),WOOD,r=1.7,base=.1)
    a.put(a.ell(12,6.5,6.4,6.5),WOOD,r=6,base=.05); a.put(a.rect(6.6,18,10.8,7,1),CREAM,r=3); a.sil(); a.put(a.ell(12,21.5,3),RED,r=2,out=None,base=.1); a.pts(CREAM[5],(12,21),(11,21)); a.px(9,6,INK,2,2); a.px(13,6,INK,2,2); a.px(10,10,WOOD[0],4,1)
    for y in (30,32,38): a.px(8,y,CREAM[4],8,1); a.px(8,y+1,CREAM[1],8,1)
@art('sabotage/fog',24,24)
def f(a):
    a.put(a.rect(1,12,17,11,2),DARK,r=3.4,base=.14); a.put(a.rect(16,14,7,6,1),IRON,r=2.4); a.put(a.arc(9,12,4.4,180,360,1.0,ry=4),IRON,r=1); a.sil()
    a.px(4,15,INK,6,5); a.px(5,16,PURP[3],4,1); a.px(5,18,PURP[3],4,1); a.px(13,15,RED[4],2,2); a.px(13,19,MOSS[4],2,1)
    F=R('5b4878','8068a0','a890c4','ccbce0','e8e0f4','ffffff'); a.put(a.ell(20,9.4,3.8,3.2)|a.ell(16,5.6,4.4,3.4)|a.ell(21,3.4,2.8,2.4),F,r=3.4,base=.1); a.px(3,23,INK,3,1); a.px(13,23,INK,3,1)
@art('sabotage/duck',24,24)
def f(a):
    a.put(a.poly((0.4,9),(5,12),(6,18),(2,17)),GOLD,r=2,base=.05); a.put(a.ell(11,16.6,10.6,7.2),GOLD,r=7,base=.06); a.put(a.ell(15,7.2,6.8,7),GOLD,r=6,base=.08); a.put(a.path([(19.6,8),(22.4,8.6)],1.7),FIRE,r=1.6); a.put(a.ell(9,16.4,5,3.4),GOLD,r=3,base=-.03,out=GOLD[1]); a.sil(); a.px(16,5,INK,2,3); a.pts(WHITE,(16,5)); a.px(12,2,WHITE,2,1); a.px(4,20,CYAN[4],14,1) if 0 else None
@art('sabotage/termites',24,24)
def f(a):
    a.put(a.rect(1,8,22,15,5),WOOD,r=6,base=-.02); a.put(a.ell(19,15.5,4.6,7.2),WOOD,r=1.6,base=.12); a.put(a.ell(19,15.5,2.4,4.4),WOOD,flat=.2,out=WOOD[2]); a.sil()
    for x,y,w,h in ((3,11,4,3),(9,10,3,2),(8,15,5,4),(3,18,3,2)): a.px(x,y,INK,w,h); a.px(x,y+h,WOOD[4],w,1)
    a.grain(2,10,12,11,WOOD,8,(1,3))
    for x,y in ((4,5),(10,5),(15,6),(10,16),(1,21)): a.px(x,y,RED[4],2,2); a.px(x+2,y,RED[3],2,2); a.pts(INK,(x+3,y),(x,y+2),(x+2,y+2)) if y<8 else a.pts(INK,(x+3,y)); 
    for x in (1,3,6,19,22): a.pts(GOLD[4],(x,23))
@art('sabotage/fogbank',312,204)
def f(a):
    r=random.Random(12); T=R('4a2c58','5e3a68','744a7a','8c5c8c','a4709c','bc88ac'); L=[]
    for row,(n,rad,ry) in enumerate(((7,34,54),(8,33,82),(9,32,112),(8,30,142),(7,25,166))):
        for i in range(n):
            u=(i+.5)/n*2-1; R0=rad*r.uniform(.8,1.12); X=156+u*(150-R0)*(1-.18*abs(row-2)/2)*(.86 if row==0 else 1); Y=ry+r.uniform(-7,7)+(10*abs(u) if row<2 else -8*abs(u) if row>2 else 0); L.append((row,X,Y,R0))
    for k,(row,X,Y,R0) in enumerate(L):
        m=a.ell(X,Y,R0*1.15,R0*.86)
        for j in range(5): t=r.uniform(math.pi*1.05,math.pi*1.95); m|=a.ell(X+R0*math.cos(t)*.95,Y+R0*.72*math.sin(t),R0*r.uniform(.3,.46),R0*r.uniform(.26,.4))
        a.put(m,T,r=R0*.8,base=-.06+.02*(row==0)-.035*row,out=None,gain=1.02,dith=.06)
