/* Weg 1 – core: mesh builder (lofts + sweeps), cel shader, ink hull. Own code, no third-party assets. */
(function(){
'use strict';
const T=THREE, W=window.__W1=window.__W1||{};
const V=(x,y,z)=>new T.Vector3(x,y,z);
const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;}, rr=(a,b)=>a+(b-a)*rnd();
// smooth 1-D profile through [x,y] landmarks (Hermite, flat at extrema so it never overshoots)
function prof(L){ if(typeof L==='number')return()=>L; if(typeof L==='function')return L;
  const n=L.length,m=[]; for(let i=0;i<n;i++){ const a=L[Math.max(0,i-1)],b=L[Math.min(n-1,i+1)];
    let s=(b[1]-a[1])/Math.max(1e-9,b[0]-a[0]); if(i>0&&i<n-1&&(L[i][1]-a[1])*(b[1]-L[i][1])<=0)s=0; m.push(s);}
  return x=>{ if(x<=L[0][0])return L[0][1]; if(x>=L[n-1][0])return L[n-1][1]; let i=0; while(x>L[i+1][0])i++;
    const h=L[i+1][0]-L[i][0],t=(x-L[i][0])/h,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*L[i][1]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*L[i+1][1]+(t3-t2)*h*m[i+1]; }; }
const C=h=>new T.Color(h);

class Builder{
  constructor(bones){ this.b=bones; this.bi={}; bones.forEach((b,i)=>this.bi[b.name]=i);
    this.P=[];this.N=[];this.H=[];this.C=[];this.S=[];this.Q=[];this.U=[];this.A=[];this.I=[];this.SI=[];this.SW=[]; this.log={}; }
  get tris(){return this.I.length/3;}
  add(g,o){
    const m=o.mat, n=g.pos.length, base=this.P.length/3, idx=g.idx.slice();
    // orientation from signed volume round the centroid, so mirrored parts need no care
    const c=V(0,0,0); g.pos.forEach(p=>c.add(p)); c.multiplyScalar(1/n); let vol=0; const a=V(),b=V(),d=V();
    for(let i=0;i<idx.length;i+=3){a.subVectors(g.pos[idx[i]],c);b.subVectors(g.pos[idx[i+1]],c);d.subVectors(g.pos[idx[i+2]],c);vol+=a.dot(b.cross(d));}
    if((g.flip!==undefined?g.flip:vol<0)!==!!o.inside) for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t;}
    const key={},rep=[]; for(let i=0;i<n;i++){const p=g.pos[i],k=Math.round(p.x*2e4)+','+Math.round(p.y*2e4)+','+Math.round(p.z*2e4); if(key[k]===undefined)key[k]=i; rep[i]=key[k];}
    const nn=[]; for(let i=0;i<n;i++)nn.push(V(0,0,0)); const out=[];
    for(let i=0;i<idx.length;i+=3){ const A=g.pos[idx[i]],B=g.pos[idx[i+1]],D=g.pos[idx[i+2]];
      a.subVectors(B,A); b.subVectors(D,A); d.crossVectors(a,b); if(d.lengthSq()<1e-18)continue; out.push(idx[i],idx[i+1],idx[i+2]);
      for(let k=0;k<3;k++)nn[rep[idx[i+k]]].add(d); }
    const lit=C(m.lit),sh=C(m.sh), M=o.matrix, NM=M?new T.Matrix3().getNormalMatrix(M):null;
    for(let i=0;i<n;i++){
      const p=g.pos[i].clone(), h=nn[rep[i]].clone(); if(h.lengthSq()<1e-20)h.set(0,1,0); h.normalize();
      const u=g.uv[i][0],v=g.uv[i][1]; const sm=o.seam?o.seam(p,u,v):[9,0]; const ao=o.ao===undefined?.5:(typeof o.ao==='function'?o.ao(p,u,v):o.ao);
      if(M){p.applyMatrix4(M);h.applyMatrix3(NM).normalize();}
      const s=h.clone(); if(o.sphere){ d.subVectors(p,o.sphere[0]).normalize(); s.lerp(d,o.sphere[1]).normalize(); }
      this.P.push(p.x,p.y,p.z);this.N.push(s.x,s.y,s.z);this.H.push(h.x,h.y,h.z);
      let L=lit,Sh=sh; if(o.tint){const k=typeof o.tint==='function'?o.tint(p,u,v):o.tint;L=lit.clone().multiplyScalar(k);Sh=sh.clone().multiplyScalar(k);}
      this.C.push(L.r,L.g,L.b);this.S.push(Sh.r,Sh.g,Sh.b);
      const ow=o.out===undefined?1:(typeof o.out==='function'?o.out(p,u,v):o.out);
      this.Q.push(m.pat||0,ow,sm[0],sm[1]);this.U.push(u,v);this.A.push(ao);
      let w=typeof o.w==='function'?o.w(p,u,v):[[o.w,1]]; w=w.filter(q=>q[1]>.002).sort((q,r)=>r[1]-q[1]).slice(0,4); let t=0;w.forEach(q=>t+=q[1]);
      for(let k=0;k<4;k++){ if(w[k]){ const bi=this.bi[w[k][0]]; if(bi===undefined)throw new Error('bone '+w[k][0]); this.SI.push(bi);this.SW.push(w[k][1]/t);} else {this.SI.push(0);this.SW.push(0);} }
    }
    for(const i of out)this.I.push(i+base);
    const tg=this.tag||'?'; this.log[tg]=(this.log[tg]||0)+out.length/3;
  }
  geometry(){ const g=new T.BufferGeometry(), f=(n,a,s)=>g.setAttribute(n,new T.BufferAttribute(new Float32Array(a),s));
    f('position',this.P,3);f('normal',this.N,3);f('aHull',this.H,3);f('aCol',this.C,3);f('aShd',this.S,3);f('aPar',this.Q,4);f('uv',this.U,2);f('aAO',this.A,1);
    g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(this.SI),4)); f('skinWeight',this.SW,4); g.setIndex(this.I); return g; }
}
function grid(nu,nv,fn){ const pos=[],uv=[],idx=[]; for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv;pos.push(fn(u,v,i,j));uv.push([u,v]);}
  const k=nu+1; for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*k+i,b=a+k;idx.push(a,b,a+1,a+1,b,b+1);} return {pos,uv,idx}; }
// tube along a curve. pts: Vector3 list. w/t: half width / half thickness profiles. ref: thickness direction (vector or fn(point,v))
function sweep(o){
  const curve=o.curve||new T.CatmullRomCurve3(o.pts,!!o.closed,o.ct||'centripetal'), seg=o.raw?o.seg:Math.max(1,Math.round((o.seg||10)*(o.seg>4?.84:1))), rad=o.raw?o.rad:((o.rad||8)>7?Math.round((o.rad||8)*.86):o.rad), w=prof(o.w), t=prof(o.t===undefined?o.w:o.t), e=o.exp||1;
  const capA=o.closed?0:(o.capA===undefined?1:o.capA), capB=o.closed?0:(o.capB===undefined?1:o.capB), R=[];
  let last=null; const raw=!!o.raw;
  const at=(v,k,push)=>{ const p=raw?curve.getPoint(v):curve.getPointAt(v), tg=raw?curve.getTangent(v):curve.getTangentAt(v); let rf=typeof o.ref==='function'?o.ref(p,v):(o.ref||V(0,0,1));
    if(o.pt&&last)rf=last; const n=rf.clone().addScaledVector(tg,-rf.dot(tg)); if(n.lengthSq()<1e-4)n.copy(last||V(1,0,0)).addScaledVector(tg,-(last||V(1,0,0)).dot(tg)); n.normalize(); last=n.clone();
    const b=V().crossVectors(tg,n); if(o.twist){const q=new T.Quaternion().setFromAxisAngle(tg,o.twist*v);n.applyQuaternion(q);b.applyQuaternion(q);}
    R.push({p:p.addScaledVector(tg,push||0),n,b,w:w(v)*k,t:t(v)*k,v}); };
  const big=x=>t(x)>.022&&w(x)>.022; if(capA){at(0,.001,-capA*t(0)*.5);if(big(0))at(0,.72,-capA*t(0)*.38);} for(let j=0;j<=seg;j++){ let v=j/seg; if(o.vm)v=o.vm(v); at(v,1); } if(capB&&w(1)>.0042){if(big(1))at(1,.72,capB*t(1)*.38);at(1,.001,capB*t(1)*.5);}
  const sgn=x=>x<0?-1:1;
  const g=grid(rad,R.length-1,(u,_,i,j)=>{ const r=R[j],a=(i%rad)/rad*Math.PI*2; let c=Math.cos(a),s=Math.sin(a); if(e!==1){c=sgn(c)*Math.pow(Math.abs(c),e);s=sgn(s)*Math.pow(Math.abs(s),e);}
    const k=o.disp?o.disp(a,r.v):1, bow=o.bow?-o.bow*c*c*r.w:0; return r.p.clone().addScaledVector(r.b,c*r.w*k).addScaledVector(r.n,s*r.t*k+bow); });
  g.uv.forEach((q,i)=>{q[1]=R[Math.floor(i/(rad+1))].v;}); g.curve=curve; return g;
}
// horizontal sections: rows [y, halfWidth, zFront, zBack, xCenter?]
function loft(rows,o){ o=o||{}; const col=k=>prof(rows.map(r=>[r[0],r[k]||0])), hw=col(1),zf=col(2),zb=col(3),xc=col(4), y0=rows[0][0],y1=rows[rows.length-1][0], e=o.exp||1, R=o.rad||32;
  const sgn=x=>x<0?-1:1, pw=x=>e===1?x:sgn(x)*Math.pow(Math.abs(x),e);
  return grid(R,o.seg||24,(u,v,i)=>{ const y=lerp(y0,y1,o.vm?o.vm(v):v), a=(i%R)/R*Math.PI*2, c=(zf(y)+zb(y))/2, d=(zf(y)-zb(y))/2;
    const p=V(xc(y)+pw(Math.sin(a))*hw(y),y,c+pw(Math.cos(a))*d); if(o.disp)o.disp(p,a,y,v); return p; }); }
function ball(c,rx,ry,rz,nu,nv){ nu=nu||12;nv=nv||8; return grid(nu,nv,(u,v,i)=>{const a=(i%nu)/nu*Math.PI*2,b=(v-.5)*Math.PI;return V(c.x+Math.cos(b)*Math.sin(a)*rx,c.y+Math.sin(b)*(ry||rx),c.z+Math.cos(b)*Math.cos(a)*(rz||rx));}); }

/* ---------- shader ---------- */
const VERT=`
attribute vec3 aCol,aShd; attribute vec4 aPar; attribute float aAO;
varying vec3 vC,vS,vN,vV,vL; varying vec4 vQ; varying vec2 vU; varying float vA; varying vec3 vO;
uniform vec3 uLamp;
#include <common>
#include <skinning_pars_vertex>
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 mv=modelViewMatrix*vec4(transformed,1.); vV=-mv.xyz; vN=normalMatrix*objectNormal;
  vL=(viewMatrix*vec4(uLamp,1.)).xyz-mv.xyz;
  vC=aCol;vS=aShd;vQ=aPar;vU=uv;vA=aAO;vO=position;
  gl_Position=projectionMatrix*mv;
}`;
const FRAG=`
varying vec3 vC,vS,vN,vV,vL; varying vec4 vQ; varying vec2 vU; varying float vA; varying vec3 vO;
uniform vec3 uKey,uGlow,uTint; uniform float uTime,uPulse,uFlash;
#ifdef FACE
uniform sampler2D uFace; uniform vec4 uCell;
#endif
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float ln(float d,float w){float f=max(fwidth(d),1e-5);return (1.-smoothstep(w-f*.5,w+f*.9,abs(d)))*min(1.,w*2./f+.15);}
void main(){
  vec3 n=normalize(vN), v=normalize(vV); if(!gl_FrontFacing)n=-n; float pat=floor(vQ.x+.5);
  float nl=dot(n,normalize(uKey))*.5+.5+(vA-.5)*.9;
  #ifndef FACE
  if(pat<2.5||pat>7.5) nl+=(ns(vU*vec2(9.,13.)+vO.xy*9.)-.5)*.07;   // hand-painted wobble on the shadow edge
  #endif
  vec3 lit=vC, shd=vS, deep=vS*.52; float w=max(fwidth(nl)*.8,.012), ta=.50, tb=.27;
  if(pat==4.){ta=.585;tb=.36;w+=.012;deep=vS*.60;nl+=(vU.x<.5?cos(vU.x*6.28318)*.07:0.);}
  if(pat==6.){ta=.40;tb=.14;w+=.035;deep=vS*.75;}
  float a=smoothstep(ta-w,ta+w,nl), b=smoothstep(tb-w,tb+w,nl);
  vec3 c=mix(mix(deep,shd,b),lit,a);
  c*=mix(.90,1.09,smoothstep(.55,1.,nl));                                // airbrush inside the lit tone
  float fr=1.-max(dot(n,v),0.);
  if(pat==1.){                                                             // knitted scarf: pinstripes along its length
    float l=ln(fract(vU.x*18.)-.5,.10);
    c=mix(c,mix(vec3(.13,.062,.036),vec3(.36,.22,.14),a),l*.85); c*=.94+.06*sin(vU.y*260.);
  }
  if(pat==4.){                                                             // white hair: grey strokes and a clean light band
    float t=vU.y; float st=ln(fract(vU.x*4.+.13*sin(t*5.))-.5,.045*sin(3.14159*clamp(t*1.15,0.,1.)));
    c=mix(c,mix(deep,shd,a),st*.38);
    c=mix(c,shd,(1.-smoothstep(.06,.30,t+.05*sin(vU.x*25.)))*.8);
    float band=smoothstep(.30,.36,t+.05*sin(vU.x*31.))*(1.-smoothstep(.52,.60,t+.06*sin(vU.x*23.+2.)));
    c=mix(c,vec3(1.,1.,.985),band*a*.9);
  }
  if(pat==11.){                                                            // quilting: stitched diamonds on the sack
    float qx=cos(vU.x*6.28318)*1.15, qy=vU.y*3.1; vec2 dq=vec2(fract(qx+qy),fract(qx-qy))-.5; float d=.5-max(abs(dq.x),abs(dq.y)); d=min(.5-abs(dq.x),.5-abs(dq.y));
    float on=smoothstep(.16,.24,vU.y)*(1.-smoothstep(.80,.86,vU.y))*step(.5,sin(vU.x*6.28318)*.5+.62);
    float ff=max(fwidth(d),.004); c=mix(c,mix(deep,shd,.55+.45*a),on*(1.-smoothstep(.045,.12+ff,d))*.62); c*=1.-on*.55*(1.-smoothstep(.006,.018+ff,d));
    c=mix(c,lit*1.16,on*a*smoothstep(.20,.34,d)*.45); vec2 cr=abs(dq); float kn=max(cr.x,cr.y); float x1=min(.5-cr.x,.5-cr.y),x2=max(.5-cr.x,.5-cr.y); float cross_=(1.-smoothstep(.010,.018+ff,x1))*(1.-smoothstep(.07,.085+ff,x2)); c=mix(c,vec3(.58,.54,.46),cross_*on*.75);
  }
  if(pat==7.){ float g=smoothstep(.80,.84,nl)+.5*smoothstep(.62,.64,nl)*(1.-smoothstep(.68,.70,nl)); c=mix(c,vec3(.93,.80,.45),clamp(g,0.,1.)*.65); }
  if(pat==8.){ c=mix(c,shd*.9,.35*smoothstep(.55,.75,ns(vO.xz*26.+vO.y*14.))*a); }
  if(pat==9.){ float g=ns(vec2(vU.x*13.,vU.y*9.)); c*=mix(.72,1.12,smoothstep(.3,.62,g)); }
  if(pat==10.){ float g=ns(vec2(vU.x*9.+vO.x*40.,vU.y*3.)); c=mix(c,shd*.72,smoothstep(.5,.62,g)*.6); }
  if(vQ.z<.5){                                                             // stitched seams
    float d=vQ.z, f=clamp(fwidth(vQ.z),1e-5,.012); c*=1.-.45*(1.-smoothstep(.002,.011+f,d));
    float on=(1.-smoothstep(.0032-f*.3,.0032+f,d))*smoothstep(.0,.12,abs(fract(vQ.w*34.)-.5)-.16);
    c=mix(c,vec3(.62,.58,.50)*mix(.55,1.,a),on*min(1.,.006/f));
  }
  #ifdef FACE
  vec2 q=vec2((vO.x+.18)/.36,(vO.y-1.84)/.36);
  if(vO.z>-.02&&q.y>0.&&q.y<1.){ vec4 tx=texture2D(uFace,uCell.xy+clamp(q,.004,.996)*uCell.zw); c=c*(1.-tx.a)+tx.rgb*mix(.86,1.,a); }
  #endif
  // rim: cool paper light from behind, strongest on the upper edge
  float rim=smoothstep(.60,.74,fr)*smoothstep(-.1,.55,n.y*.75+n.x*.45);
  if(pat<4.5||pat>6.5) c+=(lit*.55+vec3(.030,.032,.024))*rim*(pat==4.?.1:.85);
  // lantern light: lime, banded, only near the lamp
  float dl=length(vL), ll=dot(n,vL/dl), at=1./(1.+dl*dl*7.);
  float lb=smoothstep(.05,.16,ll)*.5+smoothstep(.45,.58,ll)*.5;
  c+=uGlow*at*lb*(.30+.25*uPulse)*(pat==4.?.55:1.)*(.35+lit*.9);
  if(pat==5.){                                                             // glowing glass / beads
    float core=max(dot(n,v),0.), fl=ns(vec2(vU.x*7.,vU.y*3.-uTime*1.3));
    c=mix(uGlow*.62,uGlow*1.12,smoothstep(.25,.55,core+.25*(fl-.5))); c=mix(c,vec3(.93,1.,.66),smoothstep(.78,.98,core+.50*(fl-.5)+.14*uPulse)*.85);
  }
  c=mix(c,vec3(1.),uFlash); c*=uTint;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;
const INKV=`
attribute vec3 aHull,aShd; attribute vec4 aPar; varying vec3 vS; uniform float uPx,uH,uMax;
#include <common>
#include <skinning_pars_vertex>
void main(){
  vec3 objectNormal=aHull;
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 mv=modelViewMatrix*vec4(transformed,1.); vec3 n=normalize(normalMatrix*objectNormal);
  float persp=projectionMatrix[2][3]==0.?1.:-mv.z; float sc=length(modelViewMatrix[0].xyz);
  float w=min(uMax*sc,uPx*2.*persp/(projectionMatrix[1][1]*uH))*aPar.y;
  mv.xyz+=n*w; mv.z-=(aPar.x>3.5&&aPar.x<4.5?.005:.004)*sc; vS=aShd; gl_Position=projectionMatrix*mv; if(aPar.y<.01)gl_Position=vec4(2.,2.,2.,1.);
}`;
const INKF=`varying vec3 vS; uniform vec3 uInk; uniform vec3 uTint; void main(){ gl_FragColor=vec4((uInk+vS*(vS.g>.22?.22:.10))*uTint,1.);
#include <colorspace_fragment>
}`;
function uniforms(){ return { uKey:{value:V(-.48,.62,.62)},uGlow:{value:C('#b6f23c')},uTint:{value:C('#ffffff')},uTime:{value:0},uPulse:{value:.5},uFlash:{value:0},uLamp:{value:V(0,2,0)},uFace:{value:null},uCell:{value:new T.Vector4(0,0,1,1)} }; }
function paint(u,face){ return new T.ShaderMaterial({uniforms:u,vertexShader:VERT,fragmentShader:FRAG,defines:face?{FACE:1}:{},side:T.FrontSide}); }
function ink(u){ return new T.ShaderMaterial({uniforms:{uPx:{value:1.5},uMax:{value:.0062},uH:{value:900},uInk:{value:C('#150d0b')},uTint:u.uTint},vertexShader:INKV,fragmentShader:INKF,side:T.BackSide}); }
Object.assign(W,{V,clamp,lerp,ss,rnd,rr,reseed:s=>{seed=s;},prof,C,Builder,grid,sweep,loft,ball,uniforms,paint,ink});
})();
