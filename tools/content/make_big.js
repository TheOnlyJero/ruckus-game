// Big clean pictures (Fluent emoji 3D by Microsoft, MIT) turned into small sprites in the look of the game's own enemies and items (house.py has the numbers).
//   node tools/content/make_big.js <fluentui-emoji folder> <folder for the pictures>      (import_cc0.py calls this)
// Per picture: colour rules (which of our ramps each part gets), the light from the top left cut into few hard steps, shrunk by the most common colour, a 1 pixel outline.
const P=require('../../vendor/pixel.js'), FLUENT=process.argv[2], OUT=process.argv[3];
const fs=require('fs');
const H={stone:'322642 4b2d5f 6c5676 918091 baabba f0e8e4',steel:'25224d 464c6c 5e6e8f 94a1b6 c4cbdb f0e8e4',red:'490406 7a1434 cd283e e8604e f6a090',green:'143c24 227028 54c82c aaf06e',olive:'303721 47562f 607546 8d9a48 b7c584',blue:'1b2a4a 344e96 6e96eb cde1fa',teal:'082520 0e3f36 1f8a7a 2bc7ac a4fdf0',wood:'34291e 624630 826244 ad8b61 d8bc8c',clay:'3a1810 562c16 b0682e e49a48 f6c476',gold:'5a2c0c a85a14 fba70f fee955 fff6c0',violet:'24123c 4b2d5f 7c3ca0 b070e0 e4c4ff',pink:'4a1038 8c2060 d8488c f896c0',coal:'141016 28272a 403b3f 626f8d',cream:'8c5236 d0986a f6d8a0 fff6dc',bone:'6c5676 baabba f0e8e4 ffffff'};
const R={};for(const k in H)R[k]=H[k].split(' ').map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)));
const un=(v)=>[v&255,v>>>8&255,v>>>16&255,v>>>24], pk=(c)=>(255<<24|c[2]<<16|c[1]<<8|c[0])>>>0;
const hsl=([r,g,b])=>{r/=255;g/=255;b/=255;const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;let h=0;if(d)h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;return [h*60,d/(M||1),(M+m)/2,r*.3+g*.6+b*.1];};
// rules: [[ramp, (h,s,l,lum,x,y)=>bool], ...]; light: how much comes from the form (top left), the rest from the picture's own light
function pix(name,rules,size,o={}){
  let b=P.trim(P.load(o.file||`${FLUENT}/assets/${name}/3D/${name.toLowerCase().replace(/ /g,'_')}_3d.png`),0);
  if(o.pre)b=P.trim(o.pre(b),0); const w=b.w,h=b.h,A=new Uint8Array(w*h),reg=new Int8Array(w*h).fill(-1),L=new Float32Array(w*h);
  for(let i=0;i<w*h;i++){const c=un(b.px[i]);if(c[3]<128)continue;A[i]=1;const q=hsl(c);L[i]=q[3];reg[i]=rules.findIndex(r=>r[1](q[0],q[1],q[2],q[3],(i%w)/w,Math.floor(i/w)/h));}
  // the form: how deep inside the silhouette, looked at from the top left and from the bottom right
  const reach=(dx,dy,n)=>{const f=new Float32Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!A[y*w+x])continue;let k=0;for(;k<n;k++){const X=Math.round(x+dx*k),Y=Math.round(y+dy*k);if(X<0||Y<0||X>=w||Y>=h||!A[Y*w+X])break;}f[y*w+x]=k/n;}return f;};
  const n=Math.round(Math.max(w,h)*(o.deep||.3)),tl=reach(-.6,-.8,n),br=reach(.6,.8,n),form=o.form??.45;
  const out=new P.Buf(w,h);
  rules.forEach((r,k)=>{const v=[];for(let i=0;i<w*h;i++)if(reg[i]===k)v.push(L[i]);if(!v.length)return;v.sort((a,b)=>a-b);const lo=v[Math.floor(v.length*.05)],hi=v[Math.floor(v.length*.95)];const full=R[r[0]],a0=r[2]??0,a1=r[3]??1,ramp=o.tones?r[4].map((i)=>full[i]):full;
    for(let i=0;i<w*h;i++)if(reg[i]===k){const own=hi-lo<.03?.6:Math.max(0,Math.min(1,(L[i]-lo)/(hi-lo))),f=.5+.5*(br[i]-tl[i]);let t=own*(1-form)+f*form;t=(t-.12)/.76;if(o.hard)t=.5+(t-.5)*o.hard;t=o.tones?Math.max(0,Math.min(.999,t)):a0+(a1-a0)*Math.max(0,Math.min(.999,t));out.px[i]=pk(ramp[Math.min(ramp.length-1,Math.floor(t*ramp.length))]);}});
  let s=size/Math.max(w,h),q=P.resize(out,Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s)),{mode:true}); q=P.cleanup(q,{tol:o.tol??18}); if(o.smooth!==false)q=P.smoothEdge(q); if(o.post)q=o.post(q)||q; return P.trim(P.outline(q,pk(o.ink||[0,0,0])),0);
}
const any=()=>true, INK=[26,10,36], K=[0,0,0]; const dark=(h,s,l,L)=>L<.24, eyeR=(h,s,l,L)=>L<.2;
const flip=(b)=>{const o=new P.Buf(b.w,b.h);for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)o.px[y*b.w+x]=b.px[y*b.w+b.w-1-x];return o;};
const warp=(b,W,H,f)=>{const o=new P.Buf(W,H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const [u,v]=f(x+.5,y+.5),X=Math.floor(u),Y=Math.floor(v);if(X>=0&&Y>=0&&X<b.w&&Y<b.h)o.px[y*W+x]=b.px[Y*b.w+X];}return o;};
const rot=(b,deg)=>{const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),D=Math.ceil(Math.hypot(b.w,b.h));return P.trim(warp(b,D,D,(x,y)=>{x-=D/2;y-=D/2;return [c*x+s*y+b.w/2,-s*x+c*y+b.h/2];}),0);};
const stretch=(b,kx,ky)=>warp(b,Math.round(b.w*kx),Math.round(b.h*ky),(x,y)=>[x/kx,y/ky]);
// walk: below the belly the front half leans one way and the back half the other
const step=(b,top,k)=>warp(b,b.w,b.h,(x,y)=>{const d=Math.max(0,y/b.h-top)/(1-top);return [x-(x<b.w/2?-1:1)*k*d*b.w,y];});
const paint=(b,x,y,c)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&y>=0&&x<b.w&&y<b.h&&un(b.px[y*b.w+x])[3])b.px[y*b.w+x]=pk(c);};
const save=(b,n)=>P.save(b,`${OUT}/${n}.png`);
// ---- pets: name, picture, rules, size, eye (as a part of the picture, facing right), where the legs start
const PETS=[['cat','Cat',[['clay',(h,s,l,L)=>L<.55,0,.45],['clay',any,.4,1]],24,[.9,.3],.62,'54c82c'],['shadowcat','Black cat',[['stone',any,.05,.75]],24,[.9,.3],.62,'fee955'],['rat','Rat',[['red',(h,s)=>s>.35,.3,1],['stone',any,.1,.9]],23,[.87,.32],.75,'cd283e'],
 ['rex','T-rex',[['olive',any]],25,[.8,.12],.68,'cd283e'],['wyrm','Dragon',[['red',(h,s)=>s>.4&&(h>300||h<12)],['gold',(h,s)=>h<70&&s>.3],['teal',any,.1,.95]],27,[.68,.17],.75,'fee955'],['duck','Duck',[['gold',(h,s,l,L)=>h>30&&h<60&&s>.5&&L>.5],['green',(h,s)=>h>=60&&h<150&&s>.3,0,.7],['clay',(h,s,l,L)=>s>.25&&L<.45],['stone',any,.45,1]],21,[.76,.16],.9,'f0e8e4'],
 ['scorpion','Scorpion',[['red',any,0,.75]],24,null,.7],['hedgehog','Hedgehog',[['wood',(h,s,l,L)=>L<.52,0,.7],['cream',any,.2,1]],22,[.86,.62],.8],['turtle','Turtle',[['olive',(h)=>h<110,.3,1],['teal',any,.1,.8]],23,[.93,.52],.8],['crab','Crab',[['red',any]],24,null,.6],
 ['owl','Owl',[['coal',eyeR],['gold',(h,s,l,L)=>h>35&&h<65&&s>.7,.4,1],['wood',(h,s,l,L)=>L<.5,0,.8],['cream',any]],21,null,.9],['rooster','Rooster',[['red',(h,s)=>(h<8||h>330)&&s>.5],['teal',(h)=>h>90&&h<200],['clay',any]],25,[.84,.2],.82]];
for(const [n,pic,rules,size,eye,legs,col] of PETS)for(let f=0;f<4;f++){ if(f===3&&!eye)continue;
  let b=pix(pic,rules,size,{smooth:false,form:.5,pre:(q)=>{q=['Scorpion','Crab','Owl'].includes(pic)?q:flip(q);return f===1?step(q,legs,.13):f===2?step(q,legs,-.1):q;}});
  if(eye){const x=eye[0]*(b.w-2)+.5,y=eye[1]*(b.h-2)+.5,c=col?[0,2,4].map(i=>parseInt(col.slice(i,i+2),16)):[240,232,228]; if(f===3){paint(b,x,y,K);paint(b,x+1,y,K);paint(b,x-1,y,K);}else{paint(b,x,y,c);paint(b,x+1,y,K);paint(b,x,y+1,K);paint(b,x+1,y+1,K);}}
  if(pic==='Crab'||pic==='Scorpion'){const y=(pic==='Crab'?.38:.6)*b.h;for(const e of [-2,1]){paint(b,b.w/2+e,y,[254,233,85]);}}
  save(b,`pet_${n}_${f}`);}
// ---- the little ones that run about on the ground
for(const [n,pic,rules,size,legs] of [['mouse','Rat',[['red',(h,s)=>s>.35,.3,1],['stone',any,.1,.9]],15,.75],['turtle','Turtle',[['olive',(h)=>h<110,.3,1],['teal',any,.1,.8]],15,.8],['snail','Snail',[['violet',(h,s,l,L)=>L<.52,0,.8],['cream',any]],14,.95],['rex','T-rex',[['olive',any]],16,.68],['crab','Crab',[['red',any]],15,.6],['scorpion','Scorpion',[['clay',any,0,.75]],15,.7],['bat','Bat',[['violet',any,0,.8]],16,.5],['grasshopper','Cricket',[['green',any]],16,.6]])
  for(let f=0;f<2;f++)save(pix(pic,rules,size,{smooth:false,form:.5,pre:(q)=>{q=['Scorpion','Crab','Bat'].includes(pic)?q:flip(q);return f?step(q,legs,.14):q;}}),`crit_${n}${f}`);
// ---- items: SIMPLE, like the bomb and the yo-yo. Two or three flat tones per part, clean edges, one glint, nothing else
const G={ink:INK,smooth:false,tones:1,hard:1.1,form:.8,tol:70}, W0=[255,255,255];
const dots=(b,l)=>{for(const [x,y,c] of l)paint(b,x,y,c);};
const fullRect=(b,x0,y0,x1,y1,c)=>{for(let y=Math.round(y0*b.h);y<y1*b.h;y++)for(let x=Math.round(x0*b.w);x<x1*b.w;x++)if(un(b.px[y*b.w+x]||0)[3])b.px[y*b.w+x]=pk(c);};
const RED=[1,2,3], N=null;
{ const b=pix('Jar',[['clay',(h,s,l,L,x,y)=>y<.17,N,N,[2,3]],['blue',any,N,N,[1,2,3]]],18,G), cx=b.w/2,cy=b.h*.62;
  for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){const d=Math.hypot(x+.5-cx,y+.5-cy);if(d<2.3)paint(b,x,y,[20,16,22]);else if(d<3.7)paint(b,x,y,R.violet[2]);} dots(b,[[2,6,W0],[2,7,W0],[3,6,W0]]); save(b,'item_holejar'); }
for(const [n,sq] of [['button',1],['button_down',.6]]){const b=pix('Police car light',[['steel',(h,s,l,L,x,y)=>y>(sq===1?.74:.6),N,N,[2,4]],['red',any,N,N,RED]],18,{...G,form:.95,pre:b=>{const t=Math.round(b.h*.27);b=P.crop(b,0,t,b.w,b.h-t);const m=b.h*.74;return sq===1?b:warp(b,b.w,Math.round(b.h-m*(1-.45)),(x,y)=>[x,y<m*.45?y/.45:y+m*.55]);}});
  const t=sq===1?3:2; dots(b,[[7,t,W0],[7,t+1,W0]]); save(b,'item_'+n);}
save(pix('Crayon',[['violet',(h,s,l,L)=>L<.3,N,N,[2]],['bone',(h)=>h<100,N,N,[1,2]],['violet',any,N,N,[2,3]]],22,{...G,deep:.12,form:.9,pre:(b)=>rot(flip(b),-42)}),'item_chalk');
{ const b=pix('Toolbox',[['coal',(h,s,l,L,x,y)=>L<.36&&y<.3,N,N,[2]],['red',any,N,N,RED]],21,{...G,form:.95}), m=Math.round(b.h*.5); for(let x=1;x<b.w-1;x++)paint(b,x,m,INK); for(const x of [4,b.w-7])for(let i=0;i<3;i++){paint(b,x+i,m,R.steel[4]);paint(b,x+i,m+1,R.steel[2]);} dots(b,[[3,m-3,W0],[4,m-3,W0]]); save(b,'item_junk'); }
{ const b=pix('Fuel pump',[['steel',(h,s,l,L,x,y)=>y>.93,N,N,[2,4]],['red',any,N,N,RED]],33,{...G,form:.95,deep:.16,pre:(q)=>{q=P.crop(q,0,0,Math.round(q.w*.79),q.h);fullRect(q,.0,.0,1,.93,[232,32,52]);return P.trim(stretch(q,1.02,1),0);}});
  const W=b.w,S=[R.gold[3],R.green[2],R.blue[2]],r=(x,y,w,h,c)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)paint(b,x+i,y+j,c);}, n=Math.floor((W-9)/3); r(3,4,n*3+1,15,INK); r(4,5,n*3-1,13,R.steel[0]); for(let j=0;j<3;j++)for(let i=0;i<n;i++)r(4+i*3,6+j*4,2,3,S[(i+j)%3]); r(W-5,6,2,5,INK); r(W-5,13,2,2,R.gold[3]); r(4,23,W-9,4,INK); save(b,'item_vending'); }
{ const n=pix('Worm',[['gold',any,N,N,[2,3]]],33,{...G,form:.85,deep:.08,pre:(b)=>rot(b,-55)}), m=new P.Buf(200,200); for(let y=0;y<200;y++)for(let x=0;x<200;x++)if(Math.hypot(x-100,y-100)<95)m.px[y*200+x]=pk([150,90,60]); P.save(m,OUT+'/ball.png'); const ball=pix('',[['clay',any,N,N,[1,2]]],8,{...G,file:OUT+'/ball.png',form:1});
  const o=new P.Buf(56,Math.max(n.h,13)+4), at=(s,X,Y)=>{for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(un(s.px[y*s.w+x])[3])o.px[(Y+y)*o.w+X+x]=s.px[y*s.w+x];}; const col=(x)=>{let a=[];for(let y=0;y<n.h;y++)if(un(n.px[y*n.w+x])[3])a.push(y);return (a[0]+a[a.length-1])/2;}; const y0=Math.round(col(1))+2,y1=Math.round(col(n.w-2))+2;
  at(n,10,2); at(ball,10+n.w-5,Math.max(0,y1-5)); const g=new P.Buf(13,6); for(let y=0;y<6;y++)for(let x=0;x<13;x++){const e=x===0||y===0||x===12||y===5;if((x===0||x===12)&&(y===0||y===5))continue;g.px[y*13+x]=pk(e?INK:y>2?R.red[1]:R.red[2]);} at(g,0,Math.max(0,y0-3)); save(P.trim(o,0),'item_noodle'); fs.writeFileSync(OUT+'/noodle.json',JSON.stringify({grip:y0})); }
