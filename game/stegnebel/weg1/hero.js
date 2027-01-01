/* Weg 1 – hero: rig, IK, clips, springs. Registers window.Weg1 = { make() -> Promise<hero> }. */
(function(){
'use strict';
const T=THREE,W=window.__W1,{V,clamp,lerp,ss}=W,J=W.J,PI=Math.PI,sin=Math.sin,cos=Math.cos,abs=Math.abs;
const B=W.BONES,NB=B.length,IX={};B.forEach((b,i)=>{IX[b.name]=i;b.pi=b.parent?IX[b.parent]:-1;if(b.tail){b.tv=V(...b.tail).sub(b.p);b.len=b.tv.length();b.tv.normalize();}});

/* ---------- pose vector ---------- */
const CH={hip:6,sp:3,ch:3,hd:3,L:3,LU:3,Lp:3,R:3,RU:3,Rp:3,fL:5,fR:5,br:6,jaw:1,cape:1}; const OF={};let NP=0;for(const k in CH){OF[k]=NP;NP+=CH[k];}
const mk=(o,from)=>{const a=from?Float32Array.from(from):new Float32Array(NP);for(const k in o){if(OF[k]===undefined)continue;const v=[].concat(o[k]);for(let i=0;i<v.length;i++)a[OF[k]+i]=v[i];}return a;};
// hip: offset xyz + euler. hands: position in the chest's bind frame, U = thumb/staff-up direction, p = elbow pole. feet: sole xyz, pitch, yaw. br: broom xyz + euler
const IDLE=mk({hip:[.012,-.030,0,0,-.14,-.015],sp:[.02,.05,.02],ch:[.0,.09,0],hd:[-.10,.06,.045],L:[.475,1.40,.10],LU:[.05,1,.06],Lp:[.55,-.5,-.6],R:[-.40,1.25,.17],RU:[.35,.25,1],Rp:[-.8,-.1,-.6],
  fL:[.135,0,.055,0,.34],fR:[-.135,0,-.055,0,-.46],br:[-.06,1.10,-.42,-.72,-1.15,.25],jaw:.16,cape:0});
const io=t=>t*t*(3-2*t), out=t=>1-Math.pow(1-t,3), inn=t=>t*t*t, back=t=>{const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);}, lin=t=>t, E={io,out,inn,back,lin};
const clip=(len,keys,o)=>{let p=IDLE;const K=keys.map(([t,e,ch])=>{p=ch==='idle'?IDLE:mk(ch,p);return{t,e:E[e],p};});return Object.assign({len,K},o||{});};
const CL={
 // Laternenschlag: coil to her left, staff whips flat across the cone, lantern leading; contact at .20
 q:clip(.55,[[0,'io',{}],
  [.11,'out',{hip:[.05,-.11,-.05,.04,.50,.02],sp:[.0,.22,0],ch:[-.05,.42,.05],hd:[.05,-.75,0],L:[.47,1.55,-.02],LU:[.62,.72,-.45],Lp:[.6,-.3,-.6],R:[-.16,1.47,.30],RU:[.3,.9,.2],Rp:[-.8,-.5,.1],fL:[.17,0,-.10,0,.75],fR:[-.13,0,.06,0,.05],br:[-.10,1.10,-.48,-.40,-.95,.3],jaw:.05}],
  [.20,'inn',{hip:[.0,-.19,.12,.10,-.18,-.03],sp:[.10,-.14,0],ch:[.13,-.30,-.05],hd:[-.08,.38,0],L:[.13,1.42,.46],LU:[.16,.22,1],Lp:[.8,-.4,-.1],R:[-.42,1.40,-.10],RU:[.2,.3,1],Rp:[-.5,-.2,-.9],fL:[.16,0,.30,0,.25],fR:[-.17,0,-.24,0,-.6],jaw:.75}],
  [.28,'out',{hip:[-.03,-.20,.13,.10,-.52,-.05],sp:[.10,-.26,0],ch:[.12,-.55,-.10],hd:[-.08,.85,0],L:[-.06,1.42,.44],LU:[-.60,.06,.82],R:[-.40,1.45,-.20],jaw:.55}],
  [.37,'io',{hip:[-.02,-.16,.10,.07,-.48,-.03],ch:[.10,-.50,-.06],L:[-.03,1.42,.43],LU:[-.66,.22,.72],jaw:.3}],
  [.55,'io','idle']],{face:[[0,'focus'],[.13,'shout'],[.40,'focus']],legs:1}),
 // Irrlichter: gathers light at the lantern, throws the free hand forward; release at .25
 w:clip(.6,[[0,'io',{}],
  [.13,'out',{hip:[.02,-.09,-.05,-.03,.34,0],sp:[-.03,.16,0],ch:[-.08,.26,.06],hd:[-.12,-.22,.06],L:[.36,1.62,.18],LU:[.15,1,-.12],R:[.06,1.72,.36],RU:[.0,1,.3],Rp:[-.8,-.5,.2],br:[-.08,1.12,-.46,-.55,-1.2,.1]}],
  [.25,'inn',{hip:[-.01,-.10,.10,.07,-.34,0],sp:[.05,-.16,0],ch:[.07,-.30,-.03],hd:[-.02,.44,0],L:[.40,1.66,-.08],LU:[.28,1,-.22],R:[-.20,1.62,.49],RU:[.45,.9,.1],Rp:[-.8,-.5,-.1],fL:[.15,0,-.12,0,.5],fR:[-.13,0,.25,0,-.15],jaw:.6}],
  [.34,'out',{hip:[-.01,-.11,.13,.09,-.42,0],ch:[.08,-.36,-.04],L:[.40,1.68,-.11],R:[-.18,1.67,.50],jaw:.6}],
  [.60,'io','idle']],{face:[[0,'focus'],[.16,'happy'],[.45,'calm']],legs:1}),
 // Besenritt: hop, the fish swoops under her, knees tucked, lands skidding
 e:clip(.45,[[0,'io',{}],
  [.06,'out',{hip:[0,.10,0,.25,0,0],L:[.44,1.55,.10],R:[-.13,1.25,.38],fL:[.14,.16,-.10,.4,.1],fR:[-.14,.18,-.16,.4,-.1],br:[0,.80,-.10,.06,0,0],jaw:.5}],
  [.12,'out',{hip:[0,.06,-.10,.62,0,0],sp:[.20,0,0],ch:[.16,.08,0],hd:[-.72,0,0],L:[.50,1.66,.08],LU:[.35,.85,-.45],Lp:[.6,-.6,-.3],R:[-.06,1.25,.46],RU:[.1,1,.25],Rp:[-.9,-.3,0],fL:[.15,.60,-.56,1.15,.05],fR:[-.15,.54,-.62,1.25,-.05],br:[0,.98,.04,.10,0,0],jaw:.95,cape:1}],
  [.34,'io',{hip:[0,.09,-.08,.66,.05,-.10],hd:[-.76,.04,0],L:[.51,1.68,.04],br:[0,1.02,.06,.02,0,-.10],jaw:.75,cape:1}],
  [.40,'io',{hip:[0,-.02,-.02,.30,.0,0],sp:[.1,0,0],ch:[.06,0,0],hd:[-.2,0,0],L:[.46,1.50,.14],LU:[.1,1,0],R:[-.28,1.30,.22],fL:[.15,.04,.14,-.2,.3],fR:[-.15,.06,-.16,.3,-.4],br:[-.03,1.0,-.30,-.2,-.7,0],cape:0}],
  [.45,'out',{hip:[0,-.12,.02,.12,0,0],L:[.43,1.43,.17],R:[-.33,1.28,.14],fL:[.15,0,.13,0,.34],fR:[-.15,0,-.13,0,-.46],br:[-.05,1.04,-.40,-.42,-1.1,.1],jaw:.3}]],{face:[[0,'focus'],[.06,'shout'],[.38,'happy']],out:.2}),
 // Graetenrachen: coil, float up with the staff overhead, slam it down; the skull erupts at .70
 r:clip(1.6,[[0,'io',{}],
  [.20,'out',{hip:[0,-.24,-.03,.24,.10,0],sp:[.20,0,0],ch:[.18,.10,0],hd:[.10,0,0],L:[.30,1.30,.30],LU:[.1,1,.35],R:[-.20,1.28,.32],RU:[.2,.5,1],fL:[.19,0,.06,0,.5],fR:[-.19,0,-.06,0,-.5],jaw:0}],
  [.44,'out',{hip:[0,.34,-.04,-.10,-.10,0],sp:[-.10,-.04,0],ch:[-.16,-.04,0],hd:[-.16,0,.04],L:[.37,1.98,.08],LU:[-.10,1,-.15],Lp:[.9,-.2,-.1],R:[-.40,1.90,.05],RU:[.5,.4,.7],Rp:[-.8,-.5,-.1],fL:[.11,.34,-.10,.75,.15],fR:[-.12,.50,-.26,1.0,-.15],br:[-.05,1.55,-.50,-.85,-1.35,0],jaw:.5,cape:.7}],
  [.58,'io',{hip:[0,.40,-.05,-.16,-.14,0],ch:[-.20,-.06,0],L:[.35,2.02,.0],LU:[-.10,1,-.40],R:[-.38,1.95,-.02],fL:[.11,.42,-.16,.85,.15],fR:[-.12,.58,-.34,1.1,-.15],jaw:.7,cape:1}],
  [.70,'inn',{hip:[0,-.34,.10,.34,.0,0],sp:[.22,0,0],ch:[.26,-.06,0],hd:[-.48,.05,0],L:[.24,1.30,.46],LU:[-.02,1,.20],Lp:[.9,-.4,-.3],R:[-.46,1.45,-.12],RU:[.3,.4,.9],Rp:[-.6,.2,-.9],fL:[.20,0,.28,0,.45],fR:[-.18,.06,-.28,.35,-.35],br:[-.10,.98,-.50,-.15,-1.2,.2],jaw:1,cape:0}],
  [.78,'out',{hip:[0,-.39,.12,.40,0,0],ch:[.30,-.06,0],L:[.24,1.27,.47],R:[-.47,1.52,-.20],jaw:.9}],
  [1.14,'io',{hip:[0,-.34,.11,.33,.0,0],ch:[.24,-.05,0],L:[.24,1.31,.46],R:[-.45,1.46,-.12],jaw:.6}],
  [1.6,'io','idle']],{face:[[0,'focus'],[.30,'calm'],[.60,'shout'],[1.15,'happy'],[1.5,'calm']]}),
 hit:clip(.3,[[0,'io',{}],[.06,'out',{hip:[.0,-.08,-.08,-.16,.12,.05],sp:[-.14,.05,0],ch:[-.20,.14,.06],hd:[.34,-.10,-.14],L:[.47,1.36,.02],LU:[.30,1,-.18],R:[-.20,1.50,.25],RU:[.4,.9,.1],fL:[.15,0,.07,0,.4],fR:[-.15,0,-.17,0,-.5],jaw:.5}],[.3,'io','idle']],{face:[[0,'hurt'],[.24,'calm']],legs:1}),
 // stagger, knees give way, sinks onto her side with the staff
 death:clip(1.4,[[0,'io',{}],
  [.14,'out',{hip:[0,-.06,-.10,-.26,.15,0],sp:[-.18,0,0],ch:[-.24,.1,0],hd:[.30,0,-.1],L:[.48,1.52,.04],LU:[.35,1,-.25],R:[-.28,1.62,.22],fL:[.15,0,.07,0,.4],fR:[-.15,0,-.17,0,-.5],jaw:.6}],
  [.50,'io',{hip:[.02,-.52,-.04,.10,.10,.05],sp:[.16,0,0],ch:[.22,.05,.05],hd:[.40,0,.10],L:[.38,1.25,.26],LU:[.45,.50,.85],R:[-.24,1.15,.20],fL:[.15,.175,-.28,1.05,.2],fR:[-.15,.175,-.34,1.05,-.2],br:[-.05,.70,-.55,-.1,-1.3,.5],jaw:.2}],
  [.64,'io',{hip:[.0,-.54,-.04,.14,.12,.12],hd:[.45,0,.16]}],
  [1.02,'inn',{hip:[-.18,-.78,-.02,.25,.25,1.30],sp:[.10,0,.10],ch:[.14,0,.08],hd:[.20,0,.22],L:[.10,1.42,.46],LU:[.10,.50,.90],R:[-.10,1.62,.46],RU:[.5,.5,.6],fL:[.34,.30,-.30,1.3,.6],fR:[.30,.19,-.16,1.3,.6],br:[.30,.26,-.62,.02,-1.35,1.2],jaw:.5}],
  [1.12,'out',{hip:[-.19,-.755,-.02,.25,.25,1.33],hd:[.14,0,.12]}],
  [1.24,'io',{hip:[-.18,-.78,-.02,.25,.25,1.32],hd:[.22,0,.22],br:[.30,.22,-.62,.0,-1.35,1.3],jaw:.1}],[1.4,'io',{}]],{face:[[0,'hurt'],[.62,'blink']],hold:1.0,out:.55}),
 // twirl, hop, staff high, fang grin
 victory:clip(2,[[0,'io',{}],
  [.18,'out',{hip:[0,-.16,0,.06,.60,0],ch:[.06,.30,0],hd:[0,-.4,0],L:[.44,1.36,.02],LU:[.3,1,-.1],R:[.02,1.40,.34],fL:[.14,0,.0,0,.6],fR:[-.14,0,.02,0,.1],br:[.30,1.15,-.55,-.3,-.9,0]}],
  [.42,'io',{hip:[0,.16,0,0,-3.0,0],sp:[0,-.1,0],ch:[0,-.2,0],hd:[-.05,-.3,0],L:[.47,1.62,.08],LU:[.35,1,0],R:[-.47,1.60,.05],RU:[.3,1,.3],fL:[-.10,.20,.02,.5,-3.0],fR:[.10,.28,-.02,.6,-3.0],br:[.10,1.30,.62,-.2,-3.6,.2],cape:1}],
  [.66,'io',{hip:[0,-.12,0,.02,-6.20,0],sp:[0,0,0],ch:[0,.0,0],hd:[0,.0,.0],L:[.40,1.60,.12],LU:[.1,1,.0],R:[-.40,1.45,.1],fL:[.16,0,.04,0,-5.9],fR:[-.15,0,-.03,0,-6.75],br:[-.45,1.35,-.30,-.3,-7.3,0],jaw:.7,cape:.2}],
  [.88,'back',{hip:[-.03,.0,.0,-.06,-6.13,.06],sp:[-.06,.05,.04],ch:[-.10,.06,.05],hd:[-.06,.02,.16],L:[.36,2.0,.12],LU:[.12,1,-.05],Lp:[.9,-.1,-.1],R:[-.235,1.20,.05],RU:[.6,-.5,.6],Rp:[-1,-.1,-.15],fL:[.17,0,.06,0,-5.85],fR:[-.11,0,-.03,0,-6.6],br:[-.50,1.42,-.34,-.45,-7.2,0],jaw:.9}],
  [1.15,'io',{hip:[-.03,-.02,.0,-.05,-6.13,.05],L:[.36,1.96,.13],hd:[-.04,.02,.12],br:[-.50,1.36,-.34,-.40,-7.2,0],jaw:.4}],
  [1.65,'io',{hip:[-.03,.0,.0,-.06,-6.13,.06],L:[.36,1.99,.12],hd:[-.06,.02,.16],br:[-.50,1.42,-.34,-.45,-7.2,0],jaw:.8}],
  [2.0,'io',{hip:[.0,-.03,0,0,-6.35,0],sp:[.02,.05,.02],ch:[.02,.09,0],hd:[.03,.06,.045],L:[.43,1.46,.17],R:[-.315,1.235,.115],RU:[.30,.18,1],Rp:[-.8,-.1,-.6],fL:[.135,0,.055,0,-5.94],fR:[-.135,0,-.055,0,-6.74],br:[-.2,1.15,-.42,-.50,-7.5,.15],jaw:.16}]],{face:[[0,'calm'],[.3,'happy'],[1.8,'calm']]})
};
// any yaw that ran past a full turn is brought home before blending on
const YAW=[OF.hip+4,OF.fL+4,OF.fR+4,OF.br+4]; const unwrap=(p,ref)=>{for(const i of YAW){p[i]-=Math.round((p[i]-ref[i])/(2*PI))*2*PI;}};
function sample(c,t,o){const K=c.K;let i=0;while(i<K.length-2&&t>K[i+1].t)i++;const a=K[i],b=K[i+1],u=b.e(clamp((t-a.t)/(b.t-a.t),0,1));for(let k=0;k<NP;k++)o[k]=a.p[k]+(b.p[k]-a.p[k])*u;return o;}

/* ---------- locomotion: stance foot travels backwards at exactly ground speed ---------- */
function gait(v){ const r=ss(1.2,4,v), f=lerp(.95,1.72,ss(.3,6,v)), st=lerp(.62,.36,r); return {r,f,st,half:v*st/f/2}; }
function loco(ph,v,o){ const g=gait(v),r=g.r,A=ss(0,1.2,v); o.set(IDLE); const s=sin(ph*2*PI),c=cos(ph*2*PI),c2=cos(ph*4*PI+(1-r)*0+.9);
  const foot=(p,x)=>{p=p-Math.floor(p);let z,y=0,pt=0;const H=g.half,cz=lerp(0,-.10,r); if(p<g.st){const u=p/g.st;z=lerp(H,-H,u);const lift=ss(.62,1,u);pt=lerp(-.30*(1-ss(0,.22,u)),.85*lift,u>.4?1:0);y=.085*lift*lerp(.6,1,r)+ .02*(1-ss(0,.2,u))*r;}
    else{const u=(p-g.st)/(1-g.st),e=u*u*(3-2*u);z=lerp(-H,H,e);y=lerp(.05,.085,r)+sin(PI*Math.pow(u,.8))*lerp(.10,.46,r);y*=1-ss(.80,1,u)*(1-.02/.1);pt=lerp(.85,-.30,ss(.12,.9,u))+sin(PI*u)*.55*r;z-=sin(PI*u)*.16*r;}
    return [x,y*A,(z+cz)*A,pt*A,0];};
  const fl=foot(ph,.085),fr=foot(ph+.5,-.085); const k=(i,val)=>{o[i]=lerp(o[i],val,A);};
  const set=(n,a)=>{for(let i=0;i<a.length;i++)k(OF[n]+i,a[i]);};
  set('fL',[lerp(.10,.07,r),fl[1],fl[2],fl[3],.06]);set('fR',[lerp(-.10,-.07,r),fr[1],fr[2],fr[3],-.06]);
  const tw=c*lerp(.10,.24,r);                                                       // pelvis leads the forward foot, chest answers
  set('hip',[s*.0,lerp(-.045,-.115,r)+lerp(.012,.045,r)*-c2,lerp(0,.02,r),lerp(.05,.22,r),-tw,c*.04*r]); set('sp',[lerp(.02,.08,r),tw*.9,0]);set('ch',[lerp(.02,.08,r)+.02*c2,tw*1.3,-c*.03]);set('hd',[lerp(-.08,-.36,r)-.03*c2,-tw*1.1,0]);
  set('L',[.44,lerp(1.42,1.53,r)+.012*c2,lerp(.16,.16,r)-c*.05]);set('LU',[.14,1,lerp(.0,-.34,r)+c*.04]);set('Lp',[.6,-.5,-.6]);
  set('R',[-.27+.05*c*r,lerp(1.24,1.36,r)+.07*c*r,lerp(.06,.10,r)+c*lerp(.13,.28,r)]);set('RU',[.45,lerp(.2,.8,r),lerp(1,.55,r)]);set('Rp',[-.55,-.3,-1]);
  set('br',[-.16,lerp(1.06,1.16,r)+.02*c2,lerp(-.42,-.55,r),lerp(-.50,-.12,r),lerp(-1.22,-.92,r),.1+.06*s]);set('jaw',[.2+.12*r*(1+c2)*.5]); return o; }

/* ---------- springs ---------- */
const SP={ lamp:{k:.0,d:.965,g:.0125,r:0},lure:{k:.07,d:.90,g:.0006,r:0,m:.8},hood:{k:.16,d:.84,g:.0003,r:0,m:.45},scarf:{k:.045,d:.87,g:.0050,r:.03,c:1,wd:1,m:1.35},cape:{k:.11,d:.78,g:.0012,r:.055,c:1,wd:.4,m:.62},hair:{k:.20,d:.78,g:.0,r:0,wd:.3,m:.45},aho:{k:.15,d:.86,g:.0,r:0,wd:.4,m:.6} };

function make(){ return new Promise(res=>{
  const body=W.buildBody(),face=W.buildFace(),u=W.uniforms(); u.uFace.value=W.faceAtlas();
  const root=new T.Group(),inner=new T.Group(); root.name='Weg1_Lumi'; root.add(inner); inner.rotation.y=PI/2;
  const gB=body.geometry(),gF=face.geometry(); gB.computeBoundingBox(); let top=0;{const P=gB.attributes.position,S=gB.attributes.skinIndex;const ok=new Set(['head','hood0','hood1','hood2'].map(n=>IX[n]));for(let i=0;i<P.count;i++)if(ok.has(S.getX(i)))top=Math.max(top,P.getY(i));}
  const scale=2.4/top*1.031; /* idle sinks a little into the hips; 1.031 puts the idle hood top at 2.40 */ inner.scale.setScalar(scale);
  const bones=B.map(b=>{const o=new T.Bone();o.name=b.name;return o;}); B.forEach((b,i)=>{const p=b.pi<0?V(0,0,0):B[b.pi].p;bones[i].position.copy(b.p).sub(p);(b.pi<0?inner:bones[b.pi]).add(bones[i]);}); root.updateMatrixWorld(true);
  const sk=new T.Skeleton(bones),paint=W.paint(u),paintF=W.paint(u,true),ink=W.ink(u); const meshes=[],inks=[];
  const size=new T.Vector2(); const px=m=>{m.onBeforeRender=(r)=>{r.getDrawingBufferSize(size);const rt=r.getRenderTarget();ink.uniforms.uH.value=rt?rt.height:size.y;};};
  for(const [g,m] of [[gB,paint],[gF,paintF]]){ const a=new T.SkinnedMesh(g,m);inner.add(a);a.updateMatrixWorld(true);a.bind(sk);a.castShadow=true;a.frustumCulled=false;meshes.push(a); const h=new T.SkinnedMesh(g,ink);inner.add(h);h.updateMatrixWorld(true);h.bind(sk);h.frustumCulled=false;h.renderOrder=-1;px(h);inks.push(h); }
  const hc=document.createElement('canvas');hc.width=hc.height=128;{const c=hc.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(200,255,90,.85)');g.addColorStop(.25,'rgba(182,242,60,.36)');g.addColorStop(.6,'rgba(150,220,40,.09)');g.addColorStop(1,'rgba(140,210,30,0)');c.fillStyle=g;c.fillRect(0,0,128,128);}
  const ht=new T.CanvasTexture(hc);ht.colorSpace=T.SRGBColorSpace; const halo=(s,o)=>{const h=new T.Sprite(new T.SpriteMaterial({map:ht,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:o,toneMapped:false}));h.scale.setScalar(s);return h;};
  const lamp=new T.Object3D(),lc=V(.235,.60,0).applyMatrix4(W.staffM).sub(B[IX.lamp].p); lamp.position.copy(lc);bones[IX.lamp].add(lamp); const h1=halo(.95,.55),h2=halo(.42,.5);lamp.add(h1);h2.position.copy(V(0,1+.185*.88,-.6+.95*.88)).sub(B[IX.lure2].p);bones[IX.lure2].add(h2);

  /* state */
  const mp=B.map(b=>b.p.clone()),mq=B.map(()=>new T.Quaternion()),tail=B.map(b=>b.tv?V(0,0,0):null),prev=B.map(b=>b.tv?V(0,0,0):null);
  const cur=Float32Array.from(IDLE),snap=Float32Array.from(IDLE),tmp=new Float32Array(NP),lo=new Float32Array(NP),base=new Float32Array(NP);
  let time=0,phase=0,spd=0,act=null,at=0,bl=1,blT=.12,blink=2.2,acc=0,first=true; const lastW=V(0,0,0);
  const a=V(),b=V(),c=V(),d=V(),e=V(),f=V(),h=V(),q=new T.Quaternion(),q2=new T.Quaternion(),eu=new T.Euler(),m1=new T.Matrix4(),m2=new T.Matrix4(),inv=new T.Matrix4(),UP=V(0,1,0);
  const ebasis=(out,x,y)=>{ // x kept, y orthogonalised
    a.copy(x).normalize(); b.copy(y).addScaledVector(a,-y.dot(a)); if(b.lengthSq()<1e-6)b.set(a.y,-a.x,.01).addScaledVector(a,-b.dot(a)); b.normalize(); c.crossVectors(a,b); m1.makeBasis(a,b,c); return out.setFromRotationMatrix(m1); };
  const bb={};
  const setEuler=(out,P,i)=>out.setFromEuler(eu.set(P[i],P[i+1],P[i+2],'YXZ'));
  const fk=i=>{const p=B[i].pi; if(p<0)return; d.copy(B[i].p).sub(B[p].p).applyQuaternion(mq[p]);mp[i].copy(mp[p]).add(d);};
  for(const S of ['L','R'])for(const [n,ch,pole] of [['ua','fa',V(0,0,-1)],['fa','ha',V(0,0,-1)],['th','sn',V(0,0,1)],['sn','ft',V(0,0,1)]]){const i=IX[n+S],x=B[IX[ch+S]].p.clone().sub(B[i].p),hh=V().crossVectors(x,pole);bb[n+S]={q:ebasis(new T.Quaternion(),x,hh).clone().invert(),len:x.length()};}
  const handInv={L:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(W.HL)).invert(),R:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(W.HR)).invert()};
  const tgt=V(),pol=V(),dir=V(),hin=V(),el=V(),sc=V();
  function ik(u,l,eN,S){ const iu=IX[u+S],il=IX[l+S],ie=IX[eN+S]; fk(iu); const A=bb[u+S].len,C=bb[l+S].len; dir.subVectors(tgt,mp[iu]); let D=dir.length(); dir.divideScalar(D||1); D=clamp(D,abs(A-C)+.02,(A+C)*.9985);
    hin.crossVectors(dir,pol).normalize(); sc.crossVectors(hin,dir); const x=(A*A-C*C+D*D)/(2*D),y=Math.sqrt(Math.max(0,A*A-x*x)); el.copy(mp[iu]).addScaledVector(dir,x).addScaledVector(sc,y);
    f.subVectors(el,mp[iu]); ebasis(mq[iu],f,hin).multiply(bb[u+S].q); fk(il); h.copy(mp[iu]).addScaledVector(dir,D); f.subVectors(h,mp[il]); ebasis(mq[il],f,hin).multiply(bb[l+S].q); fk(ie); }
  function pose(P){ // body first, limbs by IK
    const I=IX; mp[I.hips].set(P[0],P[1],P[2]).add(B[I.hips].p); setEuler(mq[I.hips],P,3); let y0=OF.sp; fk(I.spine);setEuler(q,P,OF.sp);mq[I.spine].copy(mq[I.hips]).multiply(q); fk(I.chest);setEuler(q,P,OF.ch);mq[I.chest].copy(mq[I.spine]).multiply(q);
    const H=OF.hd;q.setFromEuler(eu.set(P[H]*.4,P[H+1]*.4,P[H+2]*.4,'YXZ'));fk(I.neck);mq[I.neck].copy(mq[I.chest]).multiply(q);q.setFromEuler(eu.set(P[H]*.6,P[H+1]*.6,P[H+2]*.6,'YXZ'));fk(I.head);mq[I.head].copy(mq[I.neck]).multiply(q);
    for(const S of ['L','R']){ const o=OF[S],pO=OF[S+'p'],uO=OF[S+'U']; tgt.set(P[o],P[o+1],P[o+2]).sub(B[I.chest].p).applyQuaternion(mq[I.chest]).add(mp[I.chest]); pol.set(P[pO],P[pO+1],P[pO+2]).applyQuaternion(mq[I.chest]); ik('ua','fa','ha',S);
      const ih=I['ha'+S]; f.subVectors(mp[ih],mp[I['fa'+S]]).normalize(); h.set(P[uO],P[uO+1],P[uO+2]).normalize().applyQuaternion(mq[I.chest]); // U exact, F follows the forearm
      a.copy(h); b.copy(f).addScaledVector(a,-f.dot(a)); if(b.lengthSq()<.02)b.addScaledVector(pol,-.2).addScaledVector(a,-b.dot(a)); b.normalize(); c.crossVectors(b,a); m1.makeBasis(b,a,c); mq[ih].setFromRotationMatrix(m1).multiply(handInv[S]);
      const fo=OF['f'+S]; q2.setFromEuler(eu.set(P[fo+3],P[fo+4],0,'YXZ')); tgt.set(0,J.ank[1],0).applyQuaternion(q2).add(d.set(P[fo],P[fo+1]+.0,P[fo+2]+J.ank[2])); pol.set(sin(P[fo+4])*.5,0,cos(P[fo+4])*.5).normalize().multiplyScalar(.5).add(d.set(0,0,1).applyQuaternion(mq[I.hips]).multiplyScalar(.6)); ik('th','sn','ft',S); mq[I['ft'+S]].copy(q2); }
    fk(I.staff);mq[I.staff].copy(mq[I.haL]); const r=OF.br; mp[I.broom].set(P[r],P[r+1],P[r+2]); setEuler(mq[I.broom],P,r+3); fk(I.jaw); q.setFromAxisAngle(a.set(1,0,0),P[OF.jaw]*.42-.04);mq[I.jaw].copy(mq[I.broom]).multiply(q);
  }
  const caps=[['uaL','faL',.085],['faL','haL',.06],['uaR','faR',.085],['faR','haR',.06],['thL','snL',.135],['thR','snR',.135],['hips','chest',.125]].map(x=>[IX[x[0]],IX[x[1]],x[2]]);
  function springs(n,P){ const capeUp=P[OF.cape]; for(let s=0;s<n;s++){ acc+=1/60; for(let i=0;i<NB;i++){ const bn=B[i]; if(!bn.tv)continue; const o=SP[bn.spring],pi=bn.pi; fk(i); dir.copy(bn.tv).applyQuaternion(mq[pi]); const t=tail[i],p=prev[i];
        if(first){t.copy(mp[i]).addScaledVector(dir,bn.len);p.copy(t);}
        e.subVectors(t,p).multiplyScalar(o.d); p.copy(t); t.add(e); h.copy(mp[i]).addScaledVector(dir,bn.len); if(bn.spring==='cape'&&capeUp>0){h.y+=.07*capeUp;h.addScaledVector(d.set(sin(bn.az*PI/180),0,cos(bn.az*PI/180)),.07*capeUp);} t.addScaledVector(h.sub(t),o.k); t.y-=o.g;
        if(o.wd){const w=.00055*o.wd;t.x+=w*sin(acc*1.9+bn.p.y*5+bn.p.x*3);t.z+=w*cos(acc*1.5+bn.p.x*4);}
        if(o.c)for(const [A,C,R] of caps){ if(bn.spring==='scarf'&&R<.1&&bn.name[2]!=='b')continue; const back=bn.name[2]==='b'&&A===IX.hips&&bn.spring==='scarf'; f.subVectors(mp[C],mp[A]);const L=f.lengthSq();let k=clamp(h.subVectors(t,mp[A]).dot(f)/L,0,1);h.copy(mp[A]).addScaledVector(f,k);e.subVectors(t,h);const D=e.length(),m=back?.37:R+o.r;if(D<m&&D>1e-4)t.addScaledVector(e,(m-D)/D*.7);}
        if(o.c)t.y=Math.max(t.y,.05);
        f.subVectors(t,mp[i]);const L=f.length()||1;f.divideScalar(L);if(o.m){const cs=dir.dot(f);if(cs<cos(o.m)){e.copy(f).addScaledVector(dir,-cs).normalize();f.copy(dir).multiplyScalar(cos(o.m)).addScaledVector(e,sin(o.m));}}t.copy(mp[i]).addScaledVector(f,bn.len); q.setFromUnitVectors(dir,f);mq[i].copy(q).multiply(mq[pi]); } first=false; } }
  const hero={ root, lantern:lamp, busy:false, clips:Object.keys(CL), stats:{triangles:body.tris+face.tris,drawCalls:meshes.length+2,outlineCalls:inks.length,bones:NB,parts:body.log,outlineTriangles:body.tris+face.tris},
    play(name){ const k=CL[name]; if(!k&&name!=='idle')return false; snap.set(cur);bl=0;blT=.12; if(k){unwrap(snap,IDLE);act=name;at=0;hero.busy=true;}else{act=null;hero.busy=false;} return true; },
    setOutline(w){ inks.forEach(m=>m.visible=w>0); ink.uniforms.uPx.value=w; }, setFlash(x){u.uFlash.value=x;}, setTint(hex){u.uTint.value.set(hex);}, get clip(){return act;}, get clipTime(){return at;},
    update(dt,o){ o=o||{}; dt=clamp(dt||0,0,.1); time+=dt; const want=o.moving?(o.speed===undefined?4:o.speed):0; spd+=(want-spd)*(1-Math.exp(-dt*11)); if(!o.moving&&spd<.02)spd=0;
      const vm=spd/scale,g=gait(Math.max(vm,.4)); /* world speed -> model units, so planted feet do not slide */ if(spd>.02)phase=(phase+dt*g.f)%1; else phase=.0;
      loco(phase,vm,lo); const br=sin(time*1.9),A=1-ss(0,1,spd); // breathing + weight drift
      lo[OF.hip+1]+=A*.006*br;lo[OF.hip]+=A*.008*sin(time*.8);lo[OF.ch]+=A*-.022*br;lo[OF.sp+2]+=A*.012*sin(time*.8);lo[OF.hd]+=A*(.018*sin(time*1.9-.7));lo[OF.hd+1]+=A*.09*sin(time*.53)*ss(-.2,.6,sin(time*.31));lo[OF.L+1]+=A*.008*sin(time*1.9-.4);lo[OF.R+1]+=A*.007*sin(time*1.9-.5);
      lo[OF.br+1]+=.028*sin(time*1.35);lo[OF.br+3]+=.05*sin(time*1.1+1);lo[OF.br+5]+=.06*sin(time*.9);lo[OF.jaw]+=A*(.10*sin(time*1.35)+.5*Math.pow(Math.max(0,sin(time*.9)),40)*(sin(time*26)>0?1:0));
      let ex='calm',P=lo;
      if(act){ at+=dt; const k=CL[act]; const end=k.len+(k.hold||0); if(at>=end||(act==='death'&&at>=k.len&&want>0&&!hero.holdDeath)){ if(!(act==='death'&&hero.holdDeath)){ snap.set(cur);unwrap(snap,lo);bl=0;blT=k.out||.14;act=null;hero.busy=false; } } if(act&&at>=k.len&&act==='death')hero.busy=false; }
      if(act){ const k=CL[act]; sample(k,Math.min(at,k.len),tmp); if(k.legs&&spd>.3){const w=ss(.3,1.5,spd);for(const n of ['fL','fR'])for(let i=0;i<5;i++)tmp[OF[n]+i]=lerp(tmp[OF[n]+i],lo[OF[n]+i],w);for(const i of [0,1,2,4])tmp[i]=lerp(tmp[i],lo[i],w*(i===4?.6:.85));} P=tmp; for(const [t,n] of k.face)if(at>=t)ex=n; }
      if(bl<1){ bl=Math.min(1,bl+dt/blT); const w=io(bl); for(let i=0;i<NP;i++)cur[i]=lerp(snap[i],P[i],w); } else cur.set(P);
      blink-=dt; if(blink<0){ if(blink<-.13)blink=1.8+((time*7.31)%1)*3.4; if(ex==='calm'||ex==='focus')ex='blink'; }
      const xi=W.EX.indexOf(ex); u.uCell.value.set((xi%3)/3,xi<3?.5:0,1/3,.5);
      pose(cur);
      root.updateWorldMatrix(true,false); inner.updateMatrix(); m2.multiplyMatrices(root.matrixWorld,inner.matrix); inv.copy(m2).invert(); d.setFromMatrixPosition(m2); const tp=first||d.distanceTo(lastW)>1.5; // teleport: keep the cloth calm
      if(tp&&!first){ const o2=hero._m; for(let i=0;i<NB;i++)if(tail[i]){tail[i].applyMatrix4(hero._i).applyMatrix4(m2);prev[i].applyMatrix4(hero._i).applyMatrix4(m2);} } lastW.copy(d);
      if(!first)for(let i=0;i<NB;i++)if(tail[i]){tail[i].applyMatrix4(inv);prev[i].applyMatrix4(inv);}
      hero._st=(hero._st||0)+dt*60; let n=Math.floor(hero._st+1e-3); hero._st-=n; n=Math.min(n,4); if(first)n=30; if(n===0){ // no step due: keep directions
        for(let i=0;i<NB;i++)if(tail[i]){fk(i);dir.copy(B[i].tv).applyQuaternion(mq[B[i].pi]);f.subVectors(tail[i],mp[i]).normalize();q.setFromUnitVectors(dir,f);mq[i].copy(q).multiply(mq[B[i].pi]);} } else springs(n,cur);
      for(let i=0;i<NB;i++)if(tail[i]){tail[i].applyMatrix4(m2);prev[i].applyMatrix4(m2);} hero._i=(hero._i||new T.Matrix4()).copy(inv);
      for(let i=0;i<NB;i++){const pi=B[i].pi,o3=bones[i]; if(pi<0){o3.position.copy(mp[i]);o3.quaternion.copy(mq[i]);}else o3.quaternion.copy(q.copy(mq[pi]).invert().multiply(mq[i]));}
      root.updateMatrixWorld(true); lamp.getWorldPosition(u.uLamp.value); const pu=.5+.35*sin(time*2.6)+.15*sin(time*7.1); u.uPulse.value=act==='r'?1:pu; u.uTime.value=time; h1.material.opacity=.42+.20*u.uPulse.value; h2.material.opacity=.36+.2*pu; },
    dispose(){ [gB,gF].forEach(x=>x.dispose());[paint,paintF,ink,h1.material,h2.material].forEach(x=>x.dispose());u.uFace.value.dispose();ht.dispose(); } };
  hero.update(0,{}); res(hero); }); }
window.Weg1={make};
})();
