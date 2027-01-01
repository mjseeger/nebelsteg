/* Weg 1 – model: landmark tables -> lofted surfaces. Model space: faces +Z, her left = +X, 1 unit = 1/2.4 of her height.
   Landmarks measured from ref/front.png (centre x=260px, soles y=675px, 1px = .003647 units). */
(function(){
'use strict';
const T=THREE,W=window.__W1,{V,lerp,ss,clamp,rr,prof,grid,sweep,loft,ball}=W;
const PI=Math.PI, sin=Math.sin, cos=Math.cos;

/* ---------- skeleton ---------- */
const B=[]; const bone=(name,parent,p,o)=>{B.push(Object.assign({name,parent,p:V(...p)},o||{}));};
const AD=V(Math.SQRT1_2,-Math.SQRT1_2,0);                           // bind arm direction (45 deg)
const J={ hips:[0,1.15,0],spine:[0,1.30,0],chest:[0,1.48,0],neck:[0,1.77,-.01],head:[0,1.86,0],sh:[.165,1.70,-.01],ua:.265,fa:.25,hip:[.095,1.10,0],knee:[.104,.60,.008],ank:[.108,.12,-.02] };
bone('hips',null,J.hips);bone('spine','hips',J.spine);bone('chest','spine',J.chest);bone('neck','chest',J.neck);bone('head','neck',J.head);
for(const [S,s] of [['L',1],['R',-1]]){ const sh=V(J.sh[0]*s,J.sh[1],J.sh[2]),d=V(AD.x*s,AD.y,0),el=sh.clone().addScaledVector(d,J.ua),wr=el.clone().addScaledVector(d,J.fa);
  bone('ua'+S,'chest',sh.toArray());bone('fa'+S,'ua'+S,el.toArray());bone('ha'+S,'fa'+S,wr.toArray());
  bone('th'+S,'hips',[J.hip[0]*s,J.hip[1],J.hip[2]]);bone('sn'+S,'th'+S,[J.knee[0]*s,J.knee[1],J.knee[2]]);bone('ft'+S,'sn'+S,[J.ank[0]*s,J.ank[1],J.ank[2]]); }
const bp=n=>B.find(b=>b.name===n).p;
// hand spaces: X = finger direction, Y = thumb side, Z = X x Y
function handM(s){ const F=V(AD.x*s,AD.y,0),U=V(0,0,1),N=V().crossVectors(F,U); return new T.Matrix4().makeBasis(F,U,N).setPosition(bp(s>0?'haL':'haR')); }
const HL=handM(1),HR=handM(-1), GRIP=[.084,0,.03];
const staffM=HL.clone().multiply(new T.Matrix4().makeTranslation(...GRIP));
const sp=(x,y,z)=>V(x,y,z).applyMatrix4(staffM);
bone('staff','haL',sp(0,0,0).toArray());
const LAMP=[.235,.60,0]; bone('lamp','staff',sp(.235,.815,0).toArray(),{spring:'lamp',tail:sp(...LAMP).toArray()});
const BR=V(0,1,-.6); const BS=.88,bz=(x,y,z)=>[BR.x+x*BS,BR.y+y*BS,BR.z+z*BS];
bone('broom',null,bz(0,0,0));bone('jaw','broom',bz(0,-.06,.57));
bone('lure1','broom',bz(0,.14,.62),{spring:'lure',tail:bz(0,.33,.72)});bone('lure2','lure1',bz(0,.33,.72),{spring:'lure',tail:bz(0,.20,.95)});
function chain(pre,parent,pts,spring,ex){ let par=parent; for(let i=0;i<pts.length-1;i++){bone(pre+i,par,pts[i],Object.assign({spring,tail:pts[i+1]},ex||{}));par=pre+i;} }
const HOOD=[[0,2.045,.060],[0,2.05,.020],[0,2.055,-.03],[.005,2.065,-.11],[.02,2.10,-.20],[.045,2.165,-.29],[.085,2.235,-.365],[.13,2.265,-.42],[.17,2.24,-.465],[.195,2.265,-.50],[.20,2.33,-.505],[.17,2.385,-.475],[.125,2.375,-.435],[.115,2.34,-.43],[.14,2.325,-.44]];
chain('hood','head',[HOOD[4],HOOD[6],HOOD[8],HOOD[11]],'hood');
const SC1=[[-.118,1.852,.075],[-.126,1.862,.135],[-.130,1.80,.185],[-.133,1.70,.198],[-.137,1.52,.200],[-.142,1.32,.190],[-.147,1.13,.178]];
const SC2=[[.07,1.83,-.155],[.13,1.70,-.255],[.17,1.50,-.395],[.18,1.28,-.43],[.18,1.04,-.43]];
chain('sca','chest',[SC1[3],SC1[4],SC1[5],SC1[6]],'scarf');chain('scb','chest',[SC2[0],SC2[1],SC2[2],SC2[3],SC2[4]],'scarf');
const SC3=[[.110,1.85,.075],[.120,1.858,.135],[.125,1.80,.183],[.130,1.70,.196],[.136,1.55,.197],[.14,1.42,.188]];
chain('scc','chest',[SC3[3],SC3[4],SC3[5]],'scarf');
// cape sacks: azimuth, scale
const UP=[[33,.80],[-33,.80],[75,1],[-75,1],[117,1.03],[-117,1.03],[159,1.05],[-159,1.05]], LO=[[52,.9],[-52,.9],[96,1],[-96,1],[138,1.02],[-138,1.02],[180,1.05]];
const D2=PI/180;
const upP=(a,k)=>{const s=sin(a*D2),c=cos(a*D2),dr=(1-k)*.35; return [[s*.085,1.775,c*.065],[s*.205,1.715,c*.135],[s*.320,1.615,c*.225],[s*.400,1.49+dr*.5,c*.315],[s*.425,1.375+dr,c*.350]];};
const loP=(a,k)=>{const s=sin(a*D2),c=cos(a*D2); return [[s*.14,1.66,c*.09],[s*.215,1.53,c*.15],[s*.285,1.38,c*.215],[s*.315,1.24,c*.255],[s*.315,1.13,c*.262]];};
UP.forEach(([a,k],i)=>{const p=upP(a,k);chain('cu'+i+'_','chest',[p[1],p[3],[p[4][0]*1.17,p[4][1]-.14,p[4][2]*1.17]],'cape',{az:a});});
LO.forEach(([a,k],i)=>{const p=loP(a,k);chain('cl'+i+'_','chest',[p[1],[p[4][0]*1.03,p[4][1]-.06,p[4][2]*1.03]],'cape',{az:a});});
chain('hA','head',[[-.10,2.10,.10],[-.135,1.90,.10]],'hair');chain('hB','head',[[.10,2.10,.10],[.135,1.90,.10]],'hair');
chain('hC','head',[[0,2.12,.13],[.01,1.985,.15]],'hair');chain('hD','head',[[-.13,2.05,.0],[-.17,1.87,.01]],'hair');chain('hE','head',[[.13,2.05,.0],[.17,1.87,.01]],'hair');
chain('aho','head',[[0,2.185,.10],[-.10,2.235,.19],[-.175,2.13,.24]],'aho');
W.J=J;W.AD=AD;W.BONES=B;W.staffM=staffM;W.GRIP=GRIP;W.HL=HL;W.HR=HR;W.BR=BR;

/* ---------- paints: lit + hand-picked shadow ---------- */
const M={ hood:{lit:'#654c3c',sh:'#37271f'}, hood2:{lit:'#7d6250',sh:'#47342a'}, patch:{lit:'#6f7558',sh:'#3f4535'}, inner:{lit:'#2a1d19',sh:'#1a1211'}, cape:{lit:'#7a604c',sh:'#45342a',pat:11}, olive:{lit:'#6f7558',sh:'#3f4535',pat:11}, oleaf:{lit:'#7b8262',sh:'#4a503c'}, leaf:{lit:'#84674f',sh:'#4a372c'},
  yoke:{lit:'#84685a',sh:'#4b382f'}, scarf:{lit:'#4d362c',sh:'#2a1c18',pat:1}, tass:{lit:'#4d362c',sh:'#2a1c18'}, suit:{lit:'#40463c',sh:'#252922'}, belt:{lit:'#5b6150',sh:'#343a2e'}, skin:{lit:'#bfaeaa',sh:'#85737a',pat:6}, earin:{lit:'#a78d8b',sh:'#77625f',pat:6},
  hair:{lit:'#f2f0ea',sh:'#a9aaa0',pat:4}, hair2:{lit:'#c9c9c0',sh:'#84867e',pat:4}, boot:{lit:'#59402f',sh:'#31221c'}, boot2:{lit:'#5f6648',sh:'#363b2b'}, sole:{lit:'#33251f',sh:'#1d1512'}, glove:{lit:'#5f4136',sh:'#35221d'}, str:{lit:'#ebe7dc',sh:'#a19c90'},
  lime:{lit:'#b6f23c',sh:'#6fa821',pat:3}, glow:{lit:'#b6f23c',sh:'#b6f23c',pat:5}, brass:{lit:'#a98a4a',sh:'#64502a',pat:7}, bone:{lit:'#d9d4c2',sh:'#8f8c7b',pat:8}, bone2:{lit:'#b3ae9b',sh:'#716e60',pat:8}, hole:{lit:'#191614',sh:'#120f0e'}, wood:{lit:'#6b5342',sh:'#3a2b23',pat:9}, straw:{lit:'#b9b48f',sh:'#77745a',pat:10}, straw2:{lit:'#99956f',sh:'#5f5d46',pat:10}, black:{lit:'#2b2726',sh:'#171414'}, plast:{lit:'#dcd6c6',sh:'#a09a8d'} };
const along=(names,pts,soft)=>{ // weights along a chain by projecting onto its polyline
  const P=pts.map(p=>V(...p)),L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+P[i].distanceTo(P[i-1])); const d=V(),q=V();
  return p=>{ let best=1e9,s=0; for(let i=0;i<P.length-1;i++){d.subVectors(P[i+1],P[i]);const l=d.length();d.divideScalar(l);let t=q.subVectors(p,P[i]).dot(d);const t2=clamp(t,0,l);q.copy(P[i]).addScaledVector(d,t2);const e=q.distanceTo(p);if(e<best){best=e;s=L[i]+t2;}}
    const out=[]; let acc=1; for(let i=names.length-1;i>0;i--){const c=L[i-1+0]!==undefined?L[i]-L[0]:0; const k=ss(c-soft,c+soft,s-L[0])*acc; out.push([names[i],k]); acc-=k;} out.push([names[0],acc]); return out; }; };

/* ---------- head ---------- */
// [y, half width, front z, back z]
const HEAD=[[1.856,.004,.086,.066],[1.860,.022,.103,.046],[1.870,.045,.112,.015],[1.886,.064,.1155,-.018],[1.908,.0835,.1165,-.048],[1.935,.1005,.1165,-.078],[1.965,.1105,.1165,-.105],[1.998,.1185,.1185,-.128],[2.04,.1225,.121,-.145],[2.085,.1195,.115,-.15],[2.13,.104,.093,-.138],[2.165,.077,.062,-.108],[2.188,.044,.022,-.070],[2.197,.004,-.02,-.035]];
const hx=prof(HEAD.map(r=>[r[0],r[1]])),hf=prof(HEAD.map(r=>[r[0],r[2]])),hb=prof(HEAD.map(r=>[r[0],r[3]]));
const HC=V(0,2.02,-.02);
const gs=(x,s)=>Math.exp(-x*x/(2*s*s));
function faceGeo(){ return loft(HEAD,{rad:40,seg:34,exp:.92,vm:v=>v<.5?v*v*.9+v*.55:lerp(.5,1,(v-.5)*2),disp:(p,a,y)=>{ if(p.z<0)return; const f=ss(0,.06,p.z);
    p.z+=f*(.0115*gs(p.x,.0080)*gs(y-1.952,.0085)+.0050*gs(p.x,.0070)*gs(y-1.975,.018)               // nose tip + bridge
      -.0055*(gs(p.x-.056,.024)+gs(p.x+.056,.024))*gs(y-2.0,.017)                                      // eye sockets
      +.0035*gs(p.x,.018)*gs(y-1.917,.007)-.0025*gs(p.x,.014)*gs(y-1.902,.005)+.004*gs(p.x,.014)*gs(y-1.874,.008)   // lips, chin
      +.003*(gs(p.x-.07,.02)+gs(p.x+.07,.02))*gs(y-1.955,.02)); }}); }

function ear(b,s){ b.tag='ears';
  b.add(sweep({pts:[V(s*.100,1.970,.012),V(s*.140,1.984,.020),V(s*.190,2.000,.026),V(s*.252,2.018,.018)],w:[[0,.022],[.25,.034],[.6,.023],[1,.0015]],t:[[0,.012],[1,.004]],seg:10,rad:10,ref:V(s*.10,0,1)}),{mat:M.skin,w:'head'});
  b.add(sweep({pts:[V(s*.132,1.979,.034),V(s*.178,1.996,.039),V(s*.228,2.011,.030)],w:[[0,.006],[.3,.018],[1,.001]],t:.004,seg:7,rad:6,ref:V(s*.10,0,1)}),{mat:M.earin,w:'head',out:0});
  b.add(sweep({pts:[V(s*.140,1.955,.045),V(s*.143,1.925,.055)],w:.0018,seg:2,rad:4}),{mat:M.brass,w:'head',out:0});
  b.add(ball(V(s*.143,1.908,.055),.0125,.0195,.0125,8,7),{mat:M.glow,w:'head',out:.7});
}
/* ---------- hair: every lock hugs the skull table, then lets go at the tip ---------- */
function lock(b,o){ const N=7,pts=[]; for(let i=0;i<=N;i++){ const s=i/N, az=lerp(o.a[0],o.a[1],Math.pow(s,o.ae||1))*D2, y=lerp(o.y[0],o.y[1],s), yy=Math.max(y,1.985), off=.014+(o.in||0)+(o.lift||.016)*sin(PI*Math.min(1,s*1.15))+(o.fl||0)*Math.pow(s,3);
    const rx=Math.max(hx(yy),.02)+off, rz=(cos(az)>0?hf(yy):-hb(yy))+off; const sw=(o.sw||0)*sin(s*PI*1.4); const z=cos(az)*rz,X=sin(az)*rx+sw,lim=lerp(.168,.30,ss(.02,.075,z)); pts.push(V(clamp(X,-lim,lim),y+(o.up||0)*Math.pow(s,6),z)); }
  b.add(sweep({pts,seg:o.seg||9,rad:6,w:[[0,o.w*.5],[.22,o.w],[.45,o.w*.98],[.72,o.w*.60],[.9,o.w*.24],[1,.0008]],t:[[0,o.t||.010],[.6,(o.t||.010)],[1,.001]],bow:.28,ref:p=>V(p.x,(p.y-2.02)*.45,p.z+.02),twist:o.tw||0}),
    {mat:o.m||M.hair,sphere:[HC,o.sp===undefined?.55:o.sp],out:.8,ao:(p,u,v)=>.5-.10*(1-ss(0,.3,v))-(o.dk||0),w:p=>{const k=ss(2.10,1.93,p.y);return o.b?[['head',1-k*.85],[o.b+'0',k*.85]]:[['head',1]];}}); }
function hair(b){ b.tag='hair'; W.reseed(11);
  b.add(loft(HEAD.filter(r=>r[0]>1.97).map(r=>[r[0]+(r[0]-1.97)*.03,r[1]+.008,r[2]-.012,r[3]-.012]),{rad:24,seg:8}),{mat:M.hair2,w:'head',out:0,ao:.30,sphere:[HC,.6]});
  const L=(a0,a1,y0,y1,w,ex)=>lock(b,Object.assign({a:[a0,a1],y:[y0,y1],w,t:.016,sp:.16},ex));
  for(const a of [180,140,-140]) L(a*.96,a,2.16,1.90,.060,{m:M.hair2,t:.010,lift:.004});
  // under layer: wide, in shadow, closes the gaps
  for(const [a,y,bn] of [[-60,1.915,'hA'],[60,1.915,'hB'],[-86,1.90,'hD'],[86,1.90,'hE'],[-34,2.03,'hA'],[34,2.03,'hB'],[0,2.05,'hC']]) L(a*.6,a,2.165,y,.040,{m:M.hair2,b:bn,lift:.004,t:.008,dk:.14});
  // side curtains: big clumps, tips flick out past the jaw
  for(const s of [-1,1]){ const bn=s<0?'hA':'hB',bo=s<0?'hD':'hE';
    L(s*34,s*56,2.185,1.930,.030,{b:bn,lift:.030,fl:-.002}); L(s*44,s*72,2.18,1.872,.034,{b:bn,fl:.016,lift:.036,sw:s*.006}); L(s*60,s*92,2.165,1.880,.036,{b:bo,fl:.050,lift:.032});
    L(s*56,s*80,2.185,1.955,.022,{b:bo,fl:.070,lift:.046,up:.016}); L(s*72,s*84,2.15,1.905,.032,{b:bo,fl:.062,lift:.034,up:.010}); L(s*50,s*62,2.18,1.895,.015,{b:bn,fl:.030,lift:.044,t:.008}); }
  // fringe: a few broad asymmetric clumps with air between the tips, one tuft falling between the eyes
  L(-7,2,2.196,1.968,.030,{b:'hC',lift:.040,sw:.010,t:.017}); L(-14,-20,2.194,2.014,.029,{b:'hC',lift:.036,sw:-.005,t:.016}); L(-24,-44,2.19,1.986,.032,{b:'hA',lift:.038,t:.016});
  L(12,23,2.194,2.020,.030,{b:'hC',lift:.038,sw:.005,t:.016}); L(24,46,2.19,1.990,.032,{b:'hB',lift:.040,t:.016});
  L(-12,-9,2.194,2.030,.013,{b:'hC',lift:.050,t:.009,sw:-.006}); L(14,10,2.194,2.026,.012,{b:'hC',lift:.050,t:.009,sw:.004}); L(30,34,2.19,2.026,.013,{b:'hB',lift:.050,t:.009}); L(-26,-31,2.19,2.028,.013,{b:'hA',lift:.050,t:.009});
  // crossing strands on top
  L(18,-24,2.200,2.060,.015,{b:'hC',lift:.058,t:.008,sw:-.006}); L(-18,26,2.200,2.045,.014,{b:'hC',lift:.060,t:.008}); L(26,62,2.195,2.00,.014,{b:'hB',lift:.060,t:.008,fl:.035}); L(-26,-64,2.195,2.00,.014,{b:'hA',lift:.060,t:.008,fl:.035});
  const A=[V(.01,2.16,.085),V(-.015,2.215,.155),V(-.080,2.232,.215),V(-.150,2.185,.255),V(-.175,2.10,.260)];
  b.add(sweep({pts:A,seg:14,rad:6,w:[[0,.010],[.35,.019],[.75,.012],[1,.0006]],t:[[0,.007],[1,.001]],ref:V(.2,1,.5)}),{mat:M.hair,out:.8,sphere:[HC,.3],ao:.55,w:along(['head','aho0','aho1'],[[.01,2.16,.085],[0,2.185,.10],[-.10,2.235,.19],[-.175,2.13,.24]],.03)});
}
/* ---------- hood ---------- */
function bowTie(b,o){ const mat=o.mat,w=o.w,k=o.k,MM=o.M; const P=(x,y,z)=>V(x*k,y*k,z*k).applyMatrix4(MM), Z=V(0,0,1).transformDirection(MM);
  for(const s of [-1,1]){
    b.add(sweep({pts:[P(0,0,0),P(s*.40,.13,.10),P(s*.85,.26,.06),P(s*1.18,.33,-.02)],w:[[0,.10*k],[.35,.26*k],[.8,.46*k],[1,.43*k]],t:[[0,.10*k],[.4,.17*k],[.85,.12*k],[1,.05*k]],seg:8,rad:10,ref:Z,disp:(a,v)=>1-.10*Math.pow(Math.abs(cos(a)),8)*v}),{mat,w,out:.8,ao:(p,u,v)=>.5-.16*(1-ss(.0,.45,v))});
    b.add(sweep({pts:[P(s*.05,-.02,-.02),P(s*.35,-.45,.06),P(s*(o.tl||.75),-.85*(o.tv||1),-.02)],w:[[0,.07*k],[.7,.17*k],[1,.13*k]],t:.03*k,seg:6,rad:6,ref:Z}),{mat,w,out:.8});
  }
  b.add(ball(P(0,0,.05),.17*k,.19*k,.14*k,8,6),{mat,w,out:.8}); }
function patchOn(b,g,ru,rv,R,off,nu,nv,o){ // a conforming cloth patch lifted off a finished grid; R=[u0,u1,v0,v1] in grid fractions
  const at=(u,v)=>{const x=(((u%1)+1)%1)*ru,y=clamp(v,0,1)*rv,i=Math.min(ru-1,Math.floor(x)),j=Math.min(rv-1,Math.floor(y)),fx=x-i,fy=y-j,k=ru+1,P=g.pos; return P[j*k+i].clone().lerp(P[j*k+i+1],fx).lerp(P[(j+1)*k+i].clone().lerp(P[(j+1)*k+i+1],fx),fy);};
  const cen=at((R[0]+R[1])/2,(R[2]+R[3])/2), N=(u,v)=>{const p=at(u,v),q=V().crossVectors(at(u+.01,v).sub(p),at(u,v+.01).sub(p)).normalize();return q;}; const sg=o.sg||-1;
  const gg=grid(nu,nv,(a,c)=>{const e=Math.min(a,1-a,c,1-c),w=.012*sin(a*9+c*5)*(e<.01?1:0);const u=lerp(R[0],R[1],a+w),v=lerp(R[2],R[3],c+w);return at(u,v).addScaledVector(N(u,v),sg*(e<.001?-.004:off));}); const A=at(R[0],R[2]),W1=A.distanceTo(at(R[1],R[2])),H1=A.distanceTo(at(R[0],R[3]));
  gg.flip=sg>0; b.add(gg,Object.assign({seam:(p,u,v)=>{const x=Math.min(u,1-u)*W1,y=Math.min(v,1-v)*H1;return [Math.abs(Math.min(x,y)-Math.min(W1/nu,H1/nv)),x<y?v*H1:u*W1];}},o)); }
function hood(b){ b.tag='hood'; const n=HOOD.length-1, ix=L=>L.map(r=>[r[0]/n,r[1]]);
  const wP=ix([[0,.212],[1,.228],[2,.228],[3,.205],[4,.158],[5,.108],[6,.072],[7,.054],[8,.043],[9,.033],[10,.026],[11,.020],[12,.014],[13,.009],[14,.004]]), tP=ix([[0,.186],[1,.196],[2,.196],[3,.184],[4,.148],[5,.104],[6,.070],[7,.053],[8,.043],[9,.033],[10,.026],[11,.020],[12,.014],[13,.009],[14,.004]]);
  // pointed arch: narrow crown, widest at the jaw, drawn in under the chin
  const shape=(a,v)=>{const f=1-ss(.16,.40,v),s=sin(a),c=Math.abs(cos(a));return 1+f*(-.17*Math.max(0,s)*c*2+.13*gs(s+.38,.22)*c-.07*Math.max(0,-s-.5)*c*2+.05*Math.pow(Math.max(0,s),10))+.022*(1-f)*sin(a*3+v*40)*ss(1,.6,v);};
  const lean=(a,v)=>.060*Math.max(0,sin(a))*(1-ss(0,.14,v));                       // brim juts forward above the brow
  const pts=HOOD.map(p=>V(...p)), ww=along(['head','hood0','hood1','hood2'],[HOOD[2],HOOD[4],HOOD[6],HOOD[8],HOOD[11]],.06), RU=32,RS=48;
  const push=(g,rad,f,sgn)=>{g.pos.forEach((p,i)=>{const a=(i%(rad+1))/rad*PI*2;p.z+=lean(a,f(g.uv[i][1]));});return g;};
  const g=push(sweep({pts,raw:1,pt:1,ct:'catmullrom',seg:RS,rad:RU,w:wP,t:tP,disp:shape,ref:V(0,1,0),capA:0,capB:0}),RU,v=>v);
  b.add(g,{mat:M.hood,w:ww,seam:(p,u,v)=>{ const r=prof(tP)(v),j=Math.round(v*RS); const d1=Math.abs(u-.25)*2*PI*r, d2=Math.abs(j-13)/RS*1.4, d3=Math.abs(j-24)/RS*.9; if(u>.55&&u<.95)return [9,0]; const d=Math.min(j<24?d1:9,d2,d3); return d<.07?[d,d===d1?v*1.1:u*.9]:[9,0]; }});
  b.add(push(sweep({pts:pts.slice(0,6),raw:1,ct:'catmullrom',seg:6,rad:32,w:v=>prof(wP)(v*5/n)*.95,t:v=>prof(tP)(v*5/n)*.95,disp:(a,v)=>shape(a,v*5/n),ref:V(0,1,0),capA:0,capB:0}),32,v=>v*5/n),{mat:M.inner,w:'head',inside:true,out:0,ao:p=>.35+.2*ss(-.05,.1,p.z)});
  const rimP=(a,k)=>{k=(k||1)*shape(a,0);return V(cos(a)*.212*k,2.045+sin(a)*.186*k,.060+lean(a,0));};
  b.add(sweep({pts:Array.from({length:30},(_,i)=>rimP(i/30*PI*2,.985)),closed:1,seg:52,rad:6,w:.0075,t:.010,ref:p=>V(p.x,p.y-2.045,0)}),{mat:M.hood2,w:'head'});
  // patches
  patchOn(b,g,RU,RS,[.06,.20,.10,.22],.010,8,7,{mat:M.hood2,w:ww}); patchOn(b,g,RU,RS,[.34,.46,.06,.17],.010,8,7,{mat:M.patch,w:ww}); patchOn(b,g,RU,RS,[.24,.36,.24,.33],.010,7,7,{mat:M.patch,w:ww});
  // torn points: three fall over the brow, the rest step down the sides like ragged feathers
  const fl=(a,o)=>{ a*=D2; const c=rimP(a),r=V(cos(a),sin(a),0),sd=Math.sign(cos(a))||1; const tg=V(-sin(a)*-sd,cos(a)*-sd,0); /* down the side */ const q=(k)=>c.clone().addScaledVector(r,o.p[k][0]).addScaledVector(tg,o.p[k][1]).add(V(0,0,o.p[k][2]));
    b.add(sweep({pts:[q(0),q(1),q(2),q(3)],w:[[0,o.w*.85],[.35,o.w],[.7,o.w*.66],[1,.0015]],t:.0055,seg:7,rad:6,ref:r.clone().addScaledVector(V(0,0,1),o.fz||0),bow:.12}),{mat:o.m,w:'head',seam:(p,u,v)=>[Math.abs(v-1/7)*.1+.0005,u*o.w*2.6]}); };
  const brow=(l,d)=>[[.006,0,-.05],[.014,0,.005],[-.005-d*.3,0,.030+l*.4],[-d,0,.032+l*.62]];
  fl(103,{p:brow(.055,.046),w:.040,m:M.hood}); fl(50,{p:brow(.055,.100),w:.046,m:M.hood}); fl(76,{p:brow(.075,.092),w:.060,m:M.hood2}); fl(130,{p:brow(.05,.070),w:.044,m:M.hood2});
  const side=(l,o)=>[[.000,-.030,-.030],[.010,-.005,-.012],[.020+o*.5,.035+l*.3,-.006],[.018+o,.035+l,.004]];
  for(const [a,l,o,mm] of [[30,.075,.022,M.hood2],[8,.075,.030,M.hood],[-12,.065,.032,M.hood2],[150,.075,.022,M.hood],[172,.075,.030,M.hood2],[192,.065,.032,M.hood]]) fl(a,{p:side(l,o),w:.036,m:mm,fz:.35});
  // twig fingers at the curled end
  const e=V(...HOOD[14]); for(const [x,y,z] of [[.040,.014,.014],[.034,-.026,.0],[.012,-.034,.020]]) b.add(sweep({pts:[e.clone().add(V(-.006,0,0)),e.clone().add(V(x*.5,y*.3,z*.5)),e.clone().add(V(x,y,z))],w:[[0,.006],[1,.0008]],seg:4,rad:5}),{mat:M.hood,w:'hood2',out:.7});
  bowTie(b,{mat:M.lime,w:'head',k:.070,M:new T.Matrix4().compose(V(-.125,2.232,.075),new T.Quaternion().setFromEuler(new T.Euler(-.30,-.30,.50)),V(1,1,1)),tl:.6,tv:.8});
}
/* ---------- neck, torso, arms ---------- */
function wTorso(p){ const a=ss(1.22,1.38,p.y),c=ss(1.40,1.56,p.y); return [['hips',(1-a)],['spine',a*(1-c)],['chest',a*c]]; }
function torso(b){ b.tag='torso';
  b.add(sweep({pts:[V(0,1.70,-.015),V(0,1.80,-.008),V(0,1.90,-.012)],w:[[0,.052],[.5,.043],[1,.046]],seg:5,rad:14}),{mat:M.skin,out:.5,ao:.33,w:p=>{const k=ss(1.74,1.86,p.y);return[['chest',1-k],['neck',k*.5],['head',k*.5]];}});
  b.add(loft([[1.33,.108,.082,-.078],[1.39,.101,.079,-.074],[1.47,.113,.094,-.083],[1.55,.128,.108,-.092],[1.62,.137,.103,-.098],[1.68,.135,.082,-.094],[1.725,.095,.055,-.074],[1.76,.058,.038,-.054]],{rad:28,seg:16,exp:.9,disp:(p,a,y)=>{p.z+=.004*sin(y*70+p.x*18)*ss(1.5,1.4,y)*(p.z>0?1:0);}}),{mat:M.suit,w:wTorso});
  // sash
  b.add(loft([[1.345,.112,.088,-.083],[1.365,.113,.090,-.084],[1.40,.110,.089,-.082],[1.42,.107,.086,-.081]],{rad:28,seg:6,disp:(p,a,y)=>{const k=1+.02*sin(a*2+y*150);p.x*=k;p.z*=k;}}),{mat:M.belt,w:wTorso});
  b.add(sweep({pts:Array.from({length:12},(_,i)=>{const a=i/12*PI*2;return V(.012+cos(a)*.027,1.383+sin(a)*.024,.094);}),closed:1,w:.0055,seg:16,rad:6}),{mat:M.brass,w:'spine',out:.6});
  for(const y of [1.45,1.50]) b.add(ball(V(0,y,.100),.0085,.0085,.004,8,5),{mat:M.brass,w:'spine',out:.5});
  // necklace
  const nk=[]; for(let i=0;i<=10;i++){const a=lerp(-1,1,i/10);nk.push(V(a*.062,1.735-.17*(1-a*a),.066+.052*(1-a*a)));}
  b.add(sweep({pts:nk,w:.0028,seg:16,rad:4}),{mat:M.str,w:'chest',out:0});
  const ring=[];for(let i=0;i<12;i++){const a=i/12*PI*2;ring.push(V(cos(a)*.021,1.545+sin(a)*.021,.124));} b.add(sweep({pts:ring,closed:1,w:.0038,seg:16,rad:5}),{mat:M.str,w:'chest',out:.5});
  for(const a of [0,PI/3,-PI/3]) b.add(sweep({pts:[V(cos(a)*.02,1.545+sin(a)*.02,.124),V(-cos(a)*.02,1.545-sin(a)*.02,.124)],w:.0015,seg:1,rad:4}),{mat:M.str,w:'chest',out:0});
  for(const x of [-.014,0,.014]) b.add(sweep({pts:[V(x,1.526-.003*(x===0),.125),V(x*1.3,1.492-.008*(x===0),.127)],w:[[0,.002],[.5,.0055],[1,.001]],t:.003,seg:4,rad:5}),{mat:x===0?M.glow:M.str,w:'chest',out:.4});
  for(const x of [-.034,.034]) b.add(ball(V(x,1.602,.113),.0068,.009,.0068,7,5),{mat:M.glow,w:'chest',out:.4});
}
function tieFlare(b,o){ // string ring + leaf blades bursting out of it. o:{p,dir,r,n,len,sp,mat,w,bow}
  const d=o.dir.clone().normalize(), x=V(0,1,0).cross(d); if(x.lengthSq()<.01)x.set(1,0,0); x.normalize(); const y=V().crossVectors(d,x);
  const R=[];for(let i=0;i<10;i++){const a=i/10*PI*2;R.push(o.p.clone().addScaledVector(x,cos(a)*o.r).addScaledVector(y,sin(a)*o.r*(o.fy||1)));}
  for(let i=0;i<o.n;i++){ const a=(i+.5*(o.ph||0))/o.n*PI*2+rr(-.12,.12), rd=V().addScaledVector(x,cos(a)).addScaledVector(y,sin(a)*(o.fy||1)), l=o.len*rr(.88,1.15), sp=o.sp*rr(.85,1.15);
    const q=(s,k)=>o.p.clone().addScaledVector(d,l*s).addScaledVector(rd,o.r*.55+l*sp*k); const wd=o.wd||o.len*.34;
    b.add(sweep({pts:[q(-.10,0),q(.22,.16),q(.60,.62),q(1,1)],w:[[0,o.r*.55],[.28,wd*.75],[.58,wd],[.82,wd*.55],[1,.0015]],t:[[0,.006],[.6,.005],[1,.002]],bow:.35,seg:5,rad:5,ref:rd}),{mat:o.mat,w:o.w,tint:rr(.88,1.08),ao:(p,u,v)=>.36+.16*ss(0,.4,v)}); }
  b.add(sweep({pts:R,closed:1,w:o.sr||.0075,seg:10,rad:4}),{mat:M.str,w:o.w,out:.6});
  if(o.bow){ const f=o.bow.clone().normalize(),c=o.p.clone().addScaledVector(f,o.r+.004),sx=V().crossVectors(d,f).normalize(); for(const s of [-1,1]){
      b.add(sweep({pts:[c,c.clone().addScaledVector(sx,s*.030).addScaledVector(d,-.014).addScaledVector(f,.008),c.clone().addScaledVector(sx,s*.030).addScaledVector(d,.012).addScaledVector(f,.008),c],w:.0036,seg:6,rad:3,ref:f}),{mat:M.str,w:o.w,out:.5});
      b.add(sweep({pts:[c,c.clone().addScaledVector(sx,s*.016).addScaledVector(d,.035).addScaledVector(f,.010),c.clone().addScaledVector(sx,s*.024).addScaledVector(d,.066)],w:.0033,seg:3,rad:3,ref:f}),{mat:M.str,w:o.w,out:.5}); } }
}
function arm(b,s){ b.tag='arms'; const S=s>0?'L':'R',sh=bp('ua'+S),wr=bp('ha'+S),el=bp('fa'+S),d=wr.clone().sub(sh).normalize(),len=wr.distanceTo(sh);
  const w=p=>{const k=p.clone().sub(sh).dot(d),e=ss(J.ua-.045,J.ua+.045,k),h=ss(len-.03,len+.02,k),c=ss(.06,-.03,k);return[['chest',c*.6],['ua'+S,(1-e)*(1-c*.6)],['fa'+S,e*(1-h)],['ha'+S,h]];};
  b.add(sweep({pts:[sh.clone().addScaledVector(d,-.03),sh.clone().addScaledVector(d,.10),el,wr.clone().addScaledVector(d,.01)],w:[[0,.044],[.12,.048],[.35,.042],[.52,.034],[.66,.0355],[1,.0235]],seg:22,rad:12}),{mat:M.skin,w});
  // short sleeve puff
  b.add(sweep({pts:[sh.clone().addScaledVector(d,-.05),sh.clone().addScaledVector(d,.07),sh.clone().addScaledVector(d,.215)],w:[[0,.050],[.3,.070],[.75,.064],[.92,.056],[1,.046]],seg:11,rad:16,disp:(a,v)=>1+.04*cos(a*6)*v}),{mat:M.yoke,w});
  // bandage below the elbow
  b.add(sweep({pts:[el.clone().addScaledVector(d,.055),el.clone().addScaledVector(d,.085)],w:.0375,seg:2,rad:12,capA:.3,capB:.3}),{mat:M.plast,w:'fa'+S,out:.5});
  hand(b,s);
}
function hand(b,s){ b.tag='hands'; const S=s>0?'L':'R',MM=s>0?HL:HR,w='ha'+S,z=s,grip=s>0; const P=(x,y,q)=>V(x,y,q*z), add=(g,o)=>b.add(g,Object.assign({matrix:MM,mat:M.glove,w},o||{}));
  add(sweep({pts:[P(-.045,0,0),P(0,0,0),P(.045,0,.002),P(.078,0,.002)],w:[[0,.030],[.35,.027],[.75,.039],[1,.036]],t:[[0,.029],[.35,.023],[.75,.020],[1,.015]],seg:9,rad:12,ref:P(0,0,1)}));
  for(let i=0;i<4;i++){ const u=.029-.0195*i, L=[.94,1.04,1,.84][i], r=.0112-.0006*(i===3);
    const pts=grip?[P(.062,u,-.004),P(.098,u,-.002),P(.122,u,.018),P(.116,u,.050),P(.090,u,.060),P(.070,u,.050)]:[P(.060,u,-.002),P(.060+.045*L,u*1.1,.002),P(.060+.078*L,u*1.28,.016),P(.060+.094*L,u*1.36,.040)];
    add(sweep({pts,w:[[0,r*1.05],[.5,r],[1,r*.78]],seg:grip?10:7,rad:8}),{out:.8}); }
  add(sweep({pts:grip?[P(.012,.022,.008),P(.045,.050,.020),P(.082,.047,.048),P(.108,.028,.068)]:[P(.010,.022,.006),P(.040,.052,.014),P(.070,.064,.028)],w:[[0,.016],[.5,.0125],[1,.009]],seg:7,rad:8}),{out:.8});
  // stitched back seam + knuckle patch
  add(sweep({pts:[P(-.01,0,-.021),P(.03,0,-.021),P(.065,0,-.018)],w:.006,t:.003,seg:5,rad:5,ref:P(0,0,1)}),{mat:M.leaf,out:.4});
  const c=V(-.030,0,0).applyMatrix4(MM),d=V(-1,0,0).transformDirection(MM); tieFlare(b,{p:c,dir:d,r:.031,n:6,len:.095,sp:.50,wd:.036,mat:M.glove,w,bow:V(0,0,-s).transformDirection(MM)});
}
/* ---------- scarf ---------- */
function scarf(b){ b.tag='scarf';
  const lp=(y,rx,rz,cz,tz,wob,ph)=>{const o=[];for(let i=0;i<14;i++){const a=i/14*PI*2;o.push(V(sin(a)*rx,y-tz*cos(a)+wob*sin(a*2+ph),cz+cos(a)*rz));}return o;};
  const wr=p=>{const k=ss(1.74,1.90,p.y)*.25;return[['chest',1-k],['neck',k]];};
  const wrap=(y,rx,rz,cz,tz,wob,ph,w,t)=>b.add(sweep({pts:lp(y,rx,rz,cz,tz,wob,ph),closed:1,seg:40,rad:10,w,t,exp:.85,ref:p=>V(p.x,.0,p.z-cz),disp:(a,v)=>1+.05*sin(v*PI*12+a)}),{mat:M.scarf,w:wr});
  wrap(1.762,.172,.142,.012,.018,.010,.5,.050,.036); wrap(1.826,.158,.136,.000,.026,.012,2.4,.044,.034);
  const tail=(pts,w,names,cpts,nt)=>{ const ww=along(names,cpts,.05), P=pts.map(p=>V(...p)); const g=sweep({pts:P,seg:22,rad:10,exp:.7,w:[[0,w*.72],[.2,w],[.9,w*1.04],[1,w*.98]],t:[[0,.020],[.3,.013],[1,.012]],ref:(p,v)=>V(pts[0][0]*(pts[0][2]<0?0:.25),0,pts[0][2]<0?-1:1)});
    b.add(g,{mat:M.scarf,w:ww,tint:(p,u,v)=>1-.35*ss(.955,.97,v)});
    const e=P[P.length-1],q=P[P.length-2],d=e.clone().sub(q).normalize(); for(let i=0;i<nt;i++){const x=lerp(-1,1,i/(nt-1))*w*.84; const a=e.clone().add(V(x,-.004,0)); b.add(sweep({pts:[a,a.clone().addScaledVector(d,.022),a.clone().addScaledVector(d,.055).add(V(x*.1,0,rr(-.005,.005))),a.clone().addScaledVector(d,.085+rr(-.006,.006)).add(V(x*.16,0,0))],w:[[0,.007],[.22,.0055],[.6,.0135],[1,.008]],t:[[0,.006],[.22,.005],[.6,.011],[1,.006]],seg:7,rad:6}),{mat:M.tass,w:names[names.length-1]});} };
  tail(SC1,.052,['chest','sca0','sca1','sca2'],SC1,5); tail(SC3,.047,['chest','scc0','scc1'],SC3,5); tail(SC2,.058,['chest','scb0','scb1','scb2','scb3'],[[.04,1.86,-.10],...SC2],5);
}
/* ---------- cape ---------- */
function cape(b){ b.tag='cape'; W.reseed(5);
  const shW=p=>{const k=ss(.10,.24,Math.abs(p.x))*.45*ss(1.50,1.66,p.y+.0),S=p.x>0?'L':'R';return[['chest',1-k],['ua'+S,k]];};
  const yr=prof([[0,.088],[.25,.140],[.5,.192],[.78,.240],[1,.262]]),yz=prof([[0,.078],[.25,.113],[.5,.146],[.78,.176],[1,.190]]),yy=prof([[0,1.785],[.25,1.735],[.5,1.685],[.78,1.625],[1,1.56]]);
  for(const s of [-1,1]) b.add(Object.assign(grid(22,9,(u,v)=>{ const a=lerp(.30+.28*v,PI+.02,u), sc=1+.05*v*Math.abs(sin(a*4)); return V(s*sin(a)*yr(v)*sc,yy(v)-.02*v*Math.abs(cos(a*4)),cos(a)*yz(v)*sc+.004); }),{flip:s<0}),{mat:M.yoke,w:shW,seam:(p,u,v)=>[Math.min(Math.abs(v-7/9)*.24,Math.abs(u-1/22)*.9),u*1.5+v*.3]});
  const sack=(p,az,k,nm,mat,lm,wmax,tie,n)=>{ const P=p.map(q=>V(...q)), names=n===2?['chest',nm+0,nm+1]:['chest',nm+0], out=V(sin(az*D2),.12,cos(az*D2));
    const base=along(names,n===2?[p[0],p[1],p[3],p[4]]:[p[0],p[1],p[4]],.07), S=az>0?'L':'R', side=ss(35,70,Math.abs(az))*ss(150,110,Math.abs(az));
    const w=q=>{const r=base(q);const c=r.find(e=>e[0]==='chest');const m=c[1]*side*.35;c[1]-=m;r.push(['ua'+S,m]);return r;};
    const wp=[[0,.030],[.18,wmax*.60],[.45,wmax*.98],[.66,wmax],[.84,wmax*.66],[.965,.027],[1,.025]], tp=[[0,.016],[.3,.038],[.6,.066],[.82,.058],[.965,.023],[1,.023]];
    b.add(sweep({pts:P,seg:15,rad:14,w:wp,t:tp,exp:.92,bow:.30,ref:out,disp:(a,v)=>1+.055*ss(.60,.93,v)*cos(a*9)-.02*ss(.1,.4,v)*Math.abs(cos(a*2))}),{mat,w,ao:(q,u,v)=>.5-.12*ss(.78,.96,v)-.10*ss(.22,.0,v)-(sin(u*2*PI)<-.3?.3:0)});
    const d=P[4].clone().sub(P[3]).normalize().addScaledVector(out,.42).normalize(); tieFlare(b,{p:P[4].clone(),dir:d,r:.025,n:n===2?6:5,ph:az>0?1:0,len:tie,sp:.62,wd:tie*.30,mat:lm,w:nm+(n-1),sr:.0075,bow:Math.abs(az)<120&&n===2?out:null}); };
  LO.forEach(([a,k],i)=>sack(loP(a,k),a,k,'cl'+i+'_',M.olive,M.oleaf,.140*k,.165,1));
  UP.forEach(([a,k],i)=>sack(upP(a,k),a,k,'cu'+i+'_',M.cape,M.leaf,(Math.abs(a)<40?.105:.160)*k,Math.abs(a)<40?.15:.185,2));
}
/* ---------- legs ---------- */
function legs(b){ b.tag='legs';
  const fold=(p,a,y)=>{const k=1+.018*sin(a*7+y*22)*ss(1.34,1.2,y);p.x*=k;p.z*=k;};
  b.add(loft([[1.065,.060,.058,-.058],[1.09,.150,.105,-.112],[1.14,.178,.118,-.130],[1.20,.172,.114,-.126],[1.27,.148,.102,-.108],[1.34,.117,.088,-.086],[1.39,.102,.080,-.076]],{rad:28,seg:12,disp:fold}),{mat:M.suit,w:p=>{const a=ss(1.22,1.38,p.y),l=ss(1.20,1.05,p.y)*.5*ss(.0,.06,Math.abs(p.x));return[['hips',(1-a)*(1-l)],['spine',a],[p.x>0?'thL':'thR',(1-a)*l]];}});
  for(const s of [-1,1]){ const S=s>0?'L':'R', th='th'+S,sn='sn'+S,ft='ft'+S;
    const wl=p=>{const h=ss(1.02,1.16,p.y),k=ss(.655,.545,p.y),f=ss(.155,.085,p.y);return[['hips',h*.8],[th,(1-h*.8)*(1-k)],[sn,k*(1-f)],[ft,k*f]];};
    const blm=sweep({pts:[V(s*.080,1.17,-.002),V(s*.100,1.02,.0),V(s*.122,.86,.002),V(s*.112,.735,.004)],seg:18,rad:22,w:[[0,.085],[.22,.112],[.50,.140],[.70,.146],[.86,.120],[.96,.078],[1,.070]],t:[[0,.10],[.22,.118],[.50,.134],[.70,.138],[.86,.114],[.96,.078],[1,.070]],ref:V(0,0,1),disp:(a,v)=>1+.038*sin(a*8+1)*ss(.55,.95,v)+.022*sin(a*3+v*9)}); if(s<0)patchOn(b,blm,19,15,[.20,.37,.50,.70],.006,7,7,{mat:M.belt,w:wl}); else patchOn(b,blm,19,15,[.68,.82,.56,.74],.006,7,7,{mat:M.leaf,w:wl});
    b.add(blm,{mat:M.suit,w:wl,seam:(p,u,v)=>{const d=Math.abs(u-(s>0?.5:0));return [Math.min(d,1-d)*.8,v*.45];},ao:(p,u,v)=>.5-.14*ss(.80,.97,v)-(p.x*s<.045?.10:0)});
    b.add(sweep({pts:[V(s*.1115,.757,.004),V(s*.1105,.712,.004)],seg:3,rad:22,w:[[0,.071],[.5,.0745],[1,.0705]],ref:V(0,0,1),capA:.1,capB:.1}),{mat:M.belt,w:wl,seam:(p,u,v)=>[Math.abs(v-.5)*.045+.001,u*.46]});
    b.add(sweep({pts:[V(s*.106,.79,.004),V(s*.1045,.60,.010),V(s*.107,.45,-.006),V(s*.108,.28,-.014),V(s*.108,.13,-.018)],seg:22,rad:14,w:[[0,.066],[.20,.056],[.29,.0505],[.38,.047],[.53,.0525],[.72,.040],[1,.033]],t:[[0,.066],[.20,.055],[.29,.052],[.38,.046],[.53,.056],[.72,.042],[1,.034]],ref:V(0,0,1),disp:(a,v)=>1+.05*gs(v-.285,.035)*ss(.2,1,sin(a))}),{mat:M.skin,w:wl});
    // boots
    const bm=s>0?M.boot:M.boot2, x=s*.108;
    b.add(sweep({pts:[V(x,.325,-.016),V(x,.24,-.018),V(x,.15,-.022),V(x,.055,-.020)],seg:14,rad:20,w:[[0,.070],[.2,.057],[.5,.046],[.8,.046],[1,.046]],t:[[0,.072],[.2,.061],[.5,.050],[.8,.051],[1,.052]],ref:V(0,0,1),capA:0,disp:(a,v)=>1+.030*sin(v*26+a)*ss(.15,.5,v)}),{mat:bm,w:wl,seam:(p,u,v)=>[Math.abs(u-.5*(s>0?0:1))*.33,v*.3]});
    const ta=s*.10; const fp=[[0,.060,-.073],[0,.058,-.035],[.02,.052,.03],[.06,.046,.085],[.12,.043,.135],[.18,.058,.178],[.24,.095,.205],[.26,.135,.198],[.24,.150,.172],[.22,.138,.155]].map(q=>V(x+ta*q[0],q[1],q[2]));
    const fw=p=>{const k=ss(.17,.09,p.y-.35*ss(.06,.2,p.z));return[[sn,1-k],[ft,k]];};
    b.add(sweep({pts:fp,seg:26,rad:16,w:[[0,.030],[.10,.043],[.30,.051],[.45,.054],[.58,.040],[.72,.022],[.86,.012],[1,.003]],t:[[0,.040],[.10,.050],[.30,.049],[.45,.040],[.58,.032],[.72,.021],[.86,.012],[1,.003]],ref:V(0,1,0),disp:(a,v)=>1}),{mat:bm,w:fw,seam:(p,u,v)=>v>.12&&v<.55?[Math.abs(u-.25)*.3,v*.4]:[9,0]});
    b.add(sweep({pts:[V(x,.014,-.085),V(x,.013,-.03),V(x+ta*.03,.012,.05),V(x+ta*.1,.013,.115),V(x+ta*.15,.024,.155)],seg:10,rad:10,exp:.6,w:[[0,.036],[.3,.044],[.7,.054],[1,.032]],t:.0125,ref:V(0,1,0)}),{mat:M.sole,w:ft});
    b.add(sweep({pts:[V(x,.045,-.062),V(x,.006,-.062)],w:.038,t:.034,exp:.75,seg:2,rad:10,ref:V(0,0,1),capB:0}),{mat:M.sole,w:ft});
    // cuff: folded leaf points
    for(let i=0;i<6;i++){ const a=(i+.5)/6*PI*2, r=V(sin(a),0,cos(a)), c=V(x,.318,-.016), l=(i===0||i===5)?.075:.10; const q=(d,y)=>c.clone().addScaledVector(r,d).add(V(0,y,0));
      b.add(sweep({pts:[q(.056,-.060),q(.066,-.010),q(.082,.030),q(.104,.050+l*.35),q(.122,.050+l*.62)],w:[[0,.032],[.35,.043],[.62,.033],[1,.0015]],t:[[0,.006],[1,.003]],seg:8,rad:6,ref:r,bow:.22}),{mat:bm,w:sn,tint:1.10,seam:(p,u,v)=>[Math.abs(v-.24)*.13,u*.2]}); }
    b.add(sweep({pts:Array.from({length:12},(_,i)=>{const a=i/12*PI*2;return V(x+sin(a)*.056,.262+.004*sin(a*3),-.018+cos(a)*.060);}),closed:1,w:.006,seg:18,rad:5}),{mat:s>0?M.leaf:M.oleaf,w:sn,out:.6});
  }
  // plaster on her left knee
  const k=V(.118,.578,.0615),n=V(.22,.05,1).normalize(); for(const r of [.5,.5+PI/2]){const d=V(cos(r),sin(r),0).addScaledVector(n,-V(cos(r),sin(r),0).dot(n)).normalize(); b.add(sweep({pts:[k.clone().addScaledVector(d,-.030).addScaledVector(n,-.008),k.clone().addScaledVector(n,.001),k.clone().addScaledVector(d,.030).addScaledVector(n,-.008)],w:.0115,t:.0026,exp:.6,seg:5,rad:8,ref:n}),{mat:M.plast,out:.5,w:p=>{const q=ss(.655,.545,p.y);return[['thL',1-q],['snL',q]];}});}
}
/* ---------- staff + lantern ---------- */
function staff(b){ b.tag='staff'; const MM=staffM, add=(g,o)=>b.add(g,Object.assign({matrix:MM,mat:M.wood,w:'staff'},o||{})), v=(x,y,z)=>V(x,y,z);
  const P=[[-.07,-1.13,.03],[-.03,-1.00,.012],[.018,-.86,-.012],[.0,-.72,.012],[-.022,-.52,.006],[.012,-.33,-.010],[0,-.10,0],[0,.10,0],[-.022,.30,.010],[.016,.47,-.008],[-.012,.62,.010],[.006,.76,.0],[.06,.865,-.008],[.145,.90,0],[.215,.868,.006],[.268,.885,.0],[.30,.94,-.01]].map(p=>v(p[0],p[1]<0?p[1]*1.2:p[1],p[2]));
  const r=prof([[0,.004],[.10,.011],[.25,.0155],[.42,.0165],[.55,.016],[.68,.020],[.80,.021],[.90,.016],[1,.003]]);
  add(sweep({pts:P,seg:64,rad:10,w:t=>r(t)*(1+.20*Math.pow(Math.abs(sin(t*29)),8)),disp:(a,t)=>1+.10*sin(a*3+t*50),ref:V(0,0,1)}));
  const tw=(a,o)=>add(sweep({pts:a.map(p=>v(...p)),w:o,seg:6,rad:6}));
  tw([[.0,.60,.0],[-.055,.68,.02],[-.072,.77,.012],[-.118,.835,.03]],[[0,.014],[.5,.010],[1,.002]]); tw([[.02,.46,0],[.065,.51,-.03],[.072,.565,-.05]],[[0,.012],[1,.003]]); tw([[-.02,-.61,0],[-.065,-.57,.02],[-.07,-.51,.026]],[[0,.012],[1,.003]]); tw([[.015,-1.02,0],[.055,-.98,-.02],[.066,-.92,-.026]],[[0,.010],[1,.002]]); tw([[.13,.90,0],[.155,.965,.02],[.215,1.0,.02]],[[0,.011],[1,.002]]);
  // leather wrap at the grip
  for(const y of [-.10,-.082,.078,.096]) add(sweep({pts:Array.from({length:10},(_,i)=>v(cos(i/10*PI*2)*.019,y+.004*sin(i),sin(i/10*PI*2)*.019)),closed:1,w:.0085,seg:12,rad:5}),{mat:M.glove,out:.5});
  // hanging charm beads
  for(const [x,l,z] of [[-.118,.16,.03],[-.085,.24,.02]]){ const top=v(x,x<-.1?.835:.79,z); add(sweep({pts:[top,top.clone().add(v(0,-l,0))],w:.002,seg:2,rad:4}),{mat:M.brass,out:0}); add(ball(top.clone().add(v(0,-l-.018,0)),.011,.020,.011,8,6),{mat:M.glow,out:.6}); add(ball(top.clone().add(v(0,-l+.004,0)),.008,.007,.008,7,4),{mat:M.brass,out:.5}); }
  /* lantern */ b.tag='lantern'; const c=LAMP,k=1.32, L=(g,o)=>add(g,Object.assign({w:'lamp'},o)); const rev=(rows,seg,rad)=>loft(rows.map(r=>[r[0]*k+c[1],r[1]*k,r[1]*k,-r[1]*k]),{rad:rad||24,seg}), mv=g=>{g.pos.forEach(p=>{p.x+=c[0];p.z+=c[2];});return g;};
  const q=(x,y,z)=>v(c[0]+x*k,c[1]+y*k,c[2]+z*k), tor=(y,r,w,o)=>L(sweep({pts:Array.from({length:12},(_,i)=>q(cos(i/12*PI*2)*r,y,sin(i/12*PI*2)*r)),closed:1,w:w*k,seg:22,rad:5}),o);
  L(mv(rev([[-.066,.058],[-.045,.050],[.005,.041],[.045,.045],[.070,.055]],12,20)),{mat:M.glow,out:0});
  L(mv(rev([[.064,.070],[.070,.0715],[.082,.060],[.098,.040],[.108,.030],[.116,.031],[.126,.016],[.132,.002]],14)),{mat:M.brass});
  L(mv(rev([[-.100,.002],[-.098,.028],[-.088,.046],[-.078,.062],[-.066,.069],[-.060,.064]],10)),{mat:M.brass});
  tor(.066,.072,.0055,{mat:M.brass});tor(-.064,.070,.006,{mat:M.brass});tor(.104,.036,.004,{mat:M.brass,out:.5});
  for(let i=0;i<8;i++){const a=i/8*PI*2,x=cos(a),z=sin(a); L(sweep({pts:[q(x*.066,-.062,z*.066),q(x*.055,-.040,z*.055),q(x*.0465,.005,z*.0465),q(x*.051,.045,z*.051),q(x*.066,.068,z*.066)],w:.0027*k,seg:6,rad:4}),{mat:M.brass,out:.45}); L(ball(q(cos(a+.39)*.061,-.0815,sin(a+.39)*.061),.0085*k,0,0,6,5),{mat:M.glow,out:.4}); }
  L(sweep({pts:Array.from({length:12},(_,i)=>q(cos(i/12*PI*2)*.019,.147+sin(i/12*PI*2)*.019,0)),closed:1,w:.0048*k,seg:16,rad:6}),{mat:M.brass});
  L(ball(q(0,-.118,0),.012*k,.021*k,.012*k,8,7),{mat:M.glow,out:.6}); L(ball(q(0,-.101,0),.008*k,.006*k,.008*k,7,4),{mat:M.brass,out:.4});
  bowTie(b,{mat:M.black,w:'lamp',k:.062,M:staffM.clone().multiply(new T.Matrix4().makeTranslation(c[0],c[1]+.170*k,.0)).multiply(new T.Matrix4().makeRotationY(PI/2)),tl:1.1,tv:.9});
}
/* ---------- fish-skull broom (local +Z = flight direction) ---------- */
function broom(b){ b.tag='broom'; W.reseed(3); const MM=new T.Matrix4().makeTranslation(BR.x,BR.y,BR.z).scale(V(BS,BS,BS)), add=(g,o)=>b.add(g,Object.assign({matrix:MM,mat:M.bone,w:'broom'},o||{})), v=(x,y,z)=>V(x,y,z), Y=V(0,1,0);
  add(sweep({pts:[v(0,-.005,.60),v(.006,.005,.35),v(-.005,0,.05),v(.004,-.006,-.25),v(0,0,-.56)],w:t=>.0205*(1+.16*Math.pow(Math.abs(sin(t*16)),10)),seg:30,rad:8}),{mat:M.wood});
  for(const z of [.45,.36,.27]) add(sweep({pts:[v(0,0,z-.024),v(0,0,z),v(0,0,z+.024)],w:[[0,.026],[.25,.036],[.5,.030],[.75,.036],[1,.026]],seg:8,rad:12}));
  for(const [z,l] of [[.45,1.1],[.36,1.3],[.27,.95]]) for(const s of [-1,1]) for(const u of [1,-1]){ const y=u; add(sweep({pts:[v(s*.02,y*.012,z),v(s*.085*l,y*.055*l,z-.015),v(s*.150*l,y*.082*l,z-.075),v(s*.172*l,y*.085*l,z-.165*l)],w:[[0,.010],[.35,.017],[.75,.013],[1,.002]],t:[[0,.008],[1,.003]],seg:7,rad:5,ref:v(0,1,.3)}),{out:.8,mat:u>0?M.bone:M.bone2}); }
  // straw tail
  const tail=loft([[0,.030,.030,-.030],[.05,.045,.036,-.036],[.16,.090,.055,-.055],[.32,.145,.068,-.068],[.47,.175,.066,-.066],[.55,.165,.045,-.045],[.57,.14,.02,-.02]],{rad:22,seg:9,disp:(p,a,y)=>{const k=1+.05*sin(a*11)+.03*sin(a*23);p.x*=k;p.z*=k;p.y+=.03*ss(.4,.55,y)*sin(a*9);}});
  const rot=new T.Matrix4().makeTranslation(0,0,-.52).multiply(new T.Matrix4().makeRotationX(-PI/2)); tail.pos.forEach(p=>p.applyMatrix4(rot)); add(tail,{mat:M.straw2});
  for(let i=0;i<30;i++){ const a=i/30*PI*2+rr(-.1,.1),x=sin(a),y=cos(a)*.45,l=rr(.50,.66),e=rr(.14,.205); add(sweep({pts:[v(x*.032,y*.05,-.53),v(x*.085,y*.135,-.53-l*.28),v(x*e*.96,y*e*1.02,-.53-l*.68),v(x*e*1.12+rr(-.02,.02),y*e*.9+rr(-.02,.01),-.53-l)],w:[[0,.008],[.5,.024],[.85,.014],[1,.001]],t:[[0,.006],[.5,.009],[1,.001]],seg:5,rad:4,ref:v(x,y+.01,0)}),{mat:i%3?M.straw:M.straw2,out:.7,tint:rr(.9,1.1)}); }
  for(const z of [-.545,-.585,-.66]) { const r=z<-.6?.071:.042; add(sweep({pts:Array.from({length:12},(_,i)=>v(cos(i/12*PI*2)*r*(z<-.6?1.06:1),sin(i/12*PI*2)*r*(z<-.6?.72:.9),z)),closed:1,w:.0085,seg:18,rad:6}),{out:.7}); }
  // --- skull
  const z0=.55, k=1.12, q=(x,y,z)=>v(x*k,y*k,z0+z*k), pr=L=>L.map(r=>[r[0],r[1]*k]);
  add(sweep({pts:[q(0,0,-.03),q(0,.018,.07),q(0,.030,.16),q(0,.012,.26),q(0,-.022,.35),q(0,-.045,.41)],w:pr([[0,.030],[.2,.075],[.42,.098],[.65,.080],[.88,.064],[1,.030]]),t:pr([[0,.030],[.2,.082],[.42,.108],[.65,.073],[.88,.040],[1,.020]]),seg:22,rad:20,ref:Y,exp:.95,disp:(a,t)=>1+.10*Math.pow(Math.max(0,sin(a)),6)*gs(t-.35,.16)-.06*Math.pow(Math.abs(cos(a)),4)*gs(t-.5,.15)}));
  for(const s of [-1,1]){ const o=V(s,.22,.42).normalize(), c=q(s*.083,.030,.205); const e1=V(0,0,1).addScaledVector(o,-o.z).normalize(),e2=V().crossVectors(o,e1); const at=(a,r,h)=>c.clone().addScaledVector(e1,cos(a)*r*1.18).addScaledVector(e2,sin(a)*r).addScaledVector(o,h);
    add(grid(16,4,(u,t,i)=>at((i%16)/16*PI*2,.056*k*t+.0005,.010*(1-t*t))),{mat:M.hole,out:0,ao:.2});                                         // socket
    add(sweep({pts:Array.from({length:14},(_,i)=>at(i/14*PI*2,.058*k,.004)),closed:1,w:.0135,t:.012,seg:20,rad:7,ref:o}),{});
    add(ball(at(0,0,.014),.021*k,0,0,10,8),{mat:M.glow,out:.4});
    // cheek strut, gill spikes
    add(sweep({pts:[q(s*.070,.03,.045),q(s*.108,-.045,.055),q(s*.112,-.115,.060),q(s*.098,-.175,.040)],w:pr([[0,.022],[.5,.016],[.8,.024],[1,.012]]),t:pr([[0,.012],[1,.009]]),seg:9,rad:8,ref:v(s,0,0)}),{mat:M.bone2});
    for(const [y,l,z] of [[.02,.15,.02],[-.05,.20,.02],[-.12,.17,.03]]) add(sweep({pts:[q(s*.078,y,z+.02),q(s*.125,y-.018,z-.035),q(s*(.132),y-.05,z-.03-l*.6),q(s*.105,y-.045,z-.02-l)],w:pr([[0,.012],[.4,.019],[1,.0015]]),t:pr([[0,.008],[1,.002]]),seg:6,rad:5,ref:v(s,0,.2)}),{mat:M.bone2,out:.8}); }
  const U=(pts,w,t,o)=>add(sweep({pts:pts.map(p=>q(...p)),w:pr(w),t:pr(t),seg:20,rad:7,ref:p=>v(p.x,0,p.z-z0-.18)}),o);
  const up=[[-.100,-.080,.04],[-.104,-.068,.16],[-.092,-.062,.28],[-.052,-.066,.395],[0,-.066,.425],[.052,-.066,.395],[.092,-.062,.28],[.104,-.068,.16],[.100,-.080,.04]];
  U(up,[[0,.016],[.25,.026],[.5,.030],[.75,.026],[1,.016]],[[0,.010],[.5,.014],[1,.010]]);
  const lo=[[-.096,-.150,.02],[-.112,-.215,.10],[-.108,-.245,.24],[-.062,-.235,.395],[0,-.222,.450],[.062,-.235,.395],[.108,-.245,.24],[.112,-.215,.10],[.096,-.150,.02]];
  U(lo,[[0,.018],[.25,.026],[.5,.034],[.75,.026],[1,.018]],[[0,.010],[.5,.015],[1,.010]],{w:'jaw'});
  add(sweep({pts:[q(0,-.235,.44),q(0,-.285,.43),q(0,-.315,.395)],w:pr([[0,.024],[1,.002]]),t:pr([[0,.014],[1,.002]]),seg:4,rad:6,ref:v(0,0,1)}),{w:'jaw'});
  const teeth=(arr,n,dir,w)=>{ const cv=new T.CatmullRomCurve3(arr.map(p=>q(...p)),false,'centripetal'); for(let i=0;i<n;i++){ const t=lerp(.10,.90,i/(n-1)),p=cv.getPointAt(t),f=1-Math.abs(t-.5)*2, l=(.045+.075*Math.pow(f,.7))*k*(i%2?1:.72)*rr(.9,1.1), o=v(p.x,0,p.z-z0-.18).normalize(); const a=p.clone().add(v(0,dir*.012*k,0)); 
      add(sweep({pts:[a,a.clone().add(v(0,dir*l*.5,0)).addScaledVector(o,.014),a.clone().add(v(0,dir*l,0)).addScaledVector(o,-.006)],w:[[0,.0105],[.4,.0085],[1,.0006]],seg:3,rad:4}),{w,out:.7,tint:1.06}); } };
  teeth(up,15,-1,'broom'); teeth(lo,15,1,'jaw');
  const ls=[bz(0,.10,.60),bz(0,.20,.625),bz(0,.315,.69),bz(0,.345,.80),bz(0,.30,.90),bz(0,.245,.945)].map(a=>V(...a)); const lw=along(['broom','lure1','lure2'],[bz(0,.06,.60),bz(0,.14,.62),bz(0,.33,.72),bz(0,.20,.95)],.05);
  b.add(sweep({pts:ls,w:[[0,.032],[.3,.019],[.7,.013],[1,.008]],seg:18,rad:8,pt:1}),{mat:M.wood,w:lw});
  b.add(ball(V(...bz(0,.185,.95)),.042,.048,.042,12,9),{mat:M.glow,w:'lure2',out:.7}); b.add(ball(V(...bz(0,.126,.95)),.012,.016,.012,8,6),{mat:M.glow,w:'lure2',out:.5});
  bowTie(b,{mat:M.lime,w:'lure2',k:.056,M:new T.Matrix4().makeTranslation(...bz(0,.245,.965)),tl:.8,tv:.8});
}
W.buildBody=function(){ const b=new W.Builder(B); hair(b);ear(b,1);ear(b,-1);hood(b);torso(b);arm(b,1);arm(b,-1);scarf(b);cape(b);legs(b);staff(b);broom(b); return b; };
W.buildFace=function(){ const b=new W.Builder(B); b.add(faceGeo(),{mat:M.skin,w:'head',out:p=>p.z>.118&&Math.abs(p.x)<.02?.35:1,sphere:[V(0,2.0,-.03),.62]}); return b; };
W.M=M;

/* ---------- painted face: 6 expressions in one atlas (3 x 2) ---------- */
W.faceAtlas=function(){ const S=768,cv=document.createElement('canvas');cv.width=S*3;cv.height=S*2;const c=cv.getContext('2d');
  const EX=['calm','blink','shout','hurt','happy','focus'];
  EX.forEach((e,i)=>{ c.save();c.beginPath();c.rect((i%3)*S,Math.floor(i/3)*S,S,S);c.clip(); // face units: 1 = 1/1000 model unit, origin eye line centre, y down
    const k=S/360; c.translate((i%3)*S+S/2,Math.floor(i/3)*S+S-(1.998-1.84)*1000*k); c.scale(k,k); drawFace(c,e); c.restore(); });
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.premultiplyAlpha=true;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter; W.EX=EX; return t; };
function stroke(c,pts,w0,w1,col,mid){ // tapered brush line through quadratic points
  const N=26,P=[];for(let i=0;i<=N;i++){const t=i/N;let x,y; if(pts.length===3){x=(1-t)*(1-t)*pts[0][0]+2*t*(1-t)*pts[1][0]+t*t*pts[2][0];y=(1-t)*(1-t)*pts[0][1]+2*t*(1-t)*pts[1][1]+t*t*pts[2][1];} else {const u=1-t;x=u*u*u*pts[0][0]+3*u*u*t*pts[1][0]+3*u*t*t*pts[2][0]+t*t*t*pts[3][0];y=u*u*u*pts[0][1]+3*u*u*t*pts[1][1]+3*u*t*t*pts[2][1]+t*t*t*pts[3][1];}P.push([x,y]);}
  c.beginPath(); const L=[],R=[]; for(let i=0;i<=N;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(N,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,t=i/N,w=(mid!==undefined?(t<.5?lerp(w0,mid,sin(t*PI)):lerp(w1,mid,sin(t*PI))):lerp(w0,w1,t))/2;L.push([P[i][0]-dy/l*w,P[i][1]+dx/l*w]);R.push([P[i][0]+dy/l*w,P[i][1]-dx/l*w]);}
  L.concat(R.reverse()).forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=col;c.fill(); }
function drawFace(c,e){ const INK='#20151a';
  // cast shadow of the fringe
  c.fillStyle='rgba(74,54,66,.42)';c.beginPath();c.moveTo(-180,-200);c.lineTo(-180,10);c.lineTo(-104,30);c.lineTo(-96,-8);c.lineTo(-84,-26);c.lineTo(-62,-12);c.lineTo(-48,-32);c.lineTo(-26,-22);c.lineTo(-14,-36);c.lineTo(4,0);c.lineTo(18,-34);c.lineTo(36,-20);c.lineTo(50,-34);c.lineTo(68,-14);c.lineTo(86,-28);c.lineTo(98,-6);c.lineTo(104,30);c.lineTo(180,10);c.lineTo(180,-200);c.closePath();c.fill();
  for(const s of [-1,1]){ c.save();c.scale(s,1);c.translate(57,0);c.scale(1.10,1.13); // outward = +x
    // tired lids, soft
    let g=c.createRadialGradient(0,3,8,0,3,44);g.addColorStop(0,'rgba(96,62,70,.30)');g.addColorStop(1,'rgba(96,62,70,0)');c.fillStyle=g;c.fillRect(-50,-40,100,90);
    g=c.createRadialGradient(8,37,2,8,37,26);g.addColorStop(0,'rgba(190,98,92,.26)');g.addColorStop(1,'rgba(190,98,92,0)');c.fillStyle=g;c.fillRect(-30,8,80,60);
    const open=e==='calm'||e==='shout'||e==='focus';
    if(open){ const top=e==='shout'?-25:e==='focus'?-12:-18, bot=e==='focus'?13:16;
      const shape=()=>{c.beginPath();c.moveTo(-31,7);c.bezierCurveTo(-24,top*.75,-10,top-2,6,top);c.bezierCurveTo(22,top+3,32,-8,37,-1);c.bezierCurveTo(33,11,18,bot+1,4,bot);c.bezierCurveTo(-12,bot,-24,13,-31,7);c.closePath();};
      c.save();shape();c.fillStyle='#f1eee4';c.fill();c.clip();
      const ix=1,iy=-1,rx=19.5,ry=e==='shout'?20:21; g=c.createLinearGradient(0,iy-ry,0,iy+ry);g.addColorStop(0,'#2c4a14');g.addColorStop(.42,'#6ea52a');g.addColorStop(.75,'#a9e03c');g.addColorStop(1,'#dcff8c');
      c.fillStyle='#22330f';c.beginPath();c.ellipse(ix,iy,rx+1.6,ry+1.6,0,0,7);c.fill();c.fillStyle=g;c.beginPath();c.ellipse(ix,iy,rx,ry,0,0,7);c.fill();
      c.fillStyle='rgba(226,255,150,.75)';c.beginPath();c.ellipse(ix,iy+11,12,6,0,0,7);c.fill();
      c.fillStyle='#16230b';c.beginPath();c.ellipse(ix,iy+.5,6.2,10,0,0,7);c.fill(); c.strokeStyle='rgba(35,60,12,.55)';c.lineWidth=1;for(let a=0;a<12;a++){const q=a/12*6.283;c.beginPath();c.moveTo(ix+cos(q)*8,iy+sin(q)*11);c.lineTo(ix+cos(q)*15,iy+sin(q)*16);c.stroke();}
      c.fillStyle='rgba(40,26,40,.45)';c.beginPath();c.moveTo(-40,-40);c.lineTo(45,-40);c.lineTo(45,top+12);c.quadraticCurveTo(0,top+6,-40,top+20);c.closePath();c.fill();
      c.fillStyle='#fff';c.beginPath();c.ellipse(ix-6*s,iy-8,5.2,6,0,0,7);c.fill();c.beginPath();c.ellipse(ix+7*s,iy+8,2.6,2.8,0,0,7);c.fill(); c.restore();
      // upper lid, thick in the outer third, with a wing and two lashes
      stroke(c,[[-34,10],[-24,top*.82-1],[18,top-9],[41,-2]],3.4,6.0,INK,11); stroke(c,[[30,-9],[41,-9],[55,-18]],7.5,.6,INK); stroke(c,[[35,-2],[43,-1],[50,-4]],5,.6,INK); stroke(c,[[20,-14],[28,-18],[33,-26]],4,.5,INK);
      stroke(c,[[-30,top*.55-2],[-6,top-12],[32,top-1]],.6,.8,'rgba(70,42,50,.75)',2.2);
      stroke(c,[[-16,bot+1],[6,bot+4],[33,6]],.6,1.0,'rgba(60,36,44,.85)',2.3); }
    else if(e==='blink') { stroke(c,[[-32,6],[2,19],[38,3]],2,4,INK,6.5); stroke(c,[[32,7],[42,8],[48,4]],4,.6,INK); stroke(c,[[22,12],[30,17],[35,17]],3.4,.5,INK); stroke(c,[[-28,-3],[0,2],[32,-6]],.6,.8,'rgba(70,42,50,.6)',2); }
    else if(e==='happy') { stroke(c,[[-32,10],[2,-22],[38,8]],2.4,4.4,INK,7); stroke(c,[[33,2],[43,1],[50,-5]],4.4,.6,INK); }
    else { stroke(c,[[34,-16],[12,-3],[-24,3]],6.5,5.5,INK); stroke(c,[[-24,2],[6,6],[32,15]],5.5,3.5,INK); }
    // brow: pale like the hair with a dark under-edge
    const by={calm:[-34,-45,-36],blink:[-32,-42,-33],shout:[-30,-52,-46],hurt:[-44,-40,-26],happy:[-42,-54,-42],focus:[-25,-41,-40]}[e];
    stroke(c,[[-27,by[0]],[4,by[1]],[40,by[2]]],3.4,1.0,'#5b474b',6.4); stroke(c,[[-25,by[0]-1.2],[4,by[1]-1.2],[36,by[2]-1]],1.6,.6,'#cfc8c0',3.6);
    c.restore(); }
  // nose
  c.fillStyle='rgba(104,68,74,.60)';c.beginPath();c.moveTo(-3,50);c.quadraticCurveTo(2,56,9,51);c.quadraticCurveTo(5,49,4,44);c.quadraticCurveTo(2,49,-3,50);c.fill(); c.fillStyle='rgba(255,244,236,.75)';c.beginPath();c.ellipse(-2.5,43,2.2,3.2,0,0,7);c.fill();
  // mouth
  const y=82, fang=(x,yy,l)=>{c.fillStyle='#fbf8ee';c.beginPath();c.moveTo(x-3.6,yy);c.lineTo(x+3.6,yy);c.lineTo(x+.4,yy+l);c.closePath();c.fill();};
  if(e==='shout'||e==='happy'){ const w=e==='happy'?27:21,h=e==='happy'?21:27; c.save();c.beginPath();c.moveTo(-w,y-7);c.quadraticCurveTo(0,y-(e==='happy'?4:12),w,y-7);c.bezierCurveTo(w-1,y+h*.7,-w+1,y+h*.7,-w,y-7);c.closePath();c.fillStyle='#43191f';c.fill();c.clip();c.fillStyle='#b2605f';c.beginPath();c.ellipse(0,y+h*.72,w*.62,h*.42,0,0,7);c.fill();c.restore();
    fang(-w*.56,y-8,9.5);fang(w*.56,y-8,9.5); stroke(c,[[-w-2,y-8],[0,y-(e==='happy'?5:13)],[w+2,y-8]],2,2,INK,3.4); stroke(c,[[-w+2,y+2],[0,y+h*1.05],[w-2,y+2]],.8,.8,'#3a1f24',2.4); }
  else if(e==='hurt'){ stroke(c,[[-17,y+3],[-6,y-7],[4,y+5],[17,y-2]],2,2,INK,3.6); fang(-8,y-1,6); }
  else { const q=e==='focus'?1.5:1; c.fillStyle='rgba(150,82,82,.28)';c.beginPath();c.ellipse(0,y+7,13,3.6,0,0,7);c.fill(); stroke(c,[[-25,y-2*q],[-9,y+4],[7,y-1],[27,y-5*q]],1.3,1.2,'#3a2026',3.5); fang(-12,y+1.0,7.4); stroke(c,[[24,y-7*q],[28,y-5*q],[28,y-1]],.5,.5,'#3a2026',1.9); stroke(c,[[-8,y+13],[0,y+15],[8,y+13]],.3,.3,'rgba(90,56,62,.55)',1.7); }
}
})();
