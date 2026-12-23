// Draws public/wood/oak.webp: node scripts/oak.mjs
// Flat-sawn oak: annual rings cut by the face of the board, open pores along the grain, small rays. Left 64% crown-cut, right 36% straight.
import sharp from 'sharp'

const W=1088,H=1408,out=process.argv[2]||'public/wood/oak.webp'
let s=20240611;const rnd=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const P=new Float32Array(65536).map(()=>rnd()*2-1),f=t=>t*t*(3-2*t)
const noise=(x,y,o=0)=>{const i=Math.floor(x),j=Math.floor(y),u=f(x-i),v=f(y-j),h=(a,b)=>P[((a*7919+b*104729+o*1299709)>>>0)&65535];return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v}
const fbm=(x,y,o)=>noise(x,y,o)*.6+noise(x*2.1,y*2.1,o+7)*.28+noise(x*4.3,y*4.3,o+13)*.12
const SPLIT=Math.round(W*.64)
// radius of the ring that surfaces at x,y
const R=new Float32Array(W*H)
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const wob=fbm(x/260,y/900,1)*26+fbm(x/70,y/420,2)*7
  let r
  if(x<SPLIT){const cx=SPLIT*.5+Math.sin(y/760)*16+fbm(0,y/620,5)*44;const z=70+(y/H)*120+fbm(1,y/420,6)*26;const dx=(x-cx)*.8+wob;r=Math.sqrt(dx*dx+z*z)}
  else r=(x-SPLIT)*.92+500+wob*.55+Math.sin(y/600)*8
  R[y*W+x]=r}
const ringOf=r=>{ // uneven years
  const q=r/12.5;return q+.55*noise(q*.4,3,21)+.25*noise(q*1.3,9,22)}
const G=new Float32Array(W*H)               // 0 pale .. 1 dark
const E=new Float32Array(W*H)               // how porous (early wood)
for(let i=0;i<W*H;i++){const x=i%W,y=(i/W)|0,q=ringOf(R[i]),p=q-Math.floor(q),yr=Math.floor(q)
  const yq=.45+.55*Math.abs(P[(yr*101+7)&65535]),early=(Math.exp(-Math.pow(p/.3,2))+Math.exp(-Math.pow((1-p)/.08,2)))*yq
  E[i]=Math.min(1,early)
  G[i]=.2+.1*early+.05*(1-p)+.04*P[(yr*37)&65535]+.07*fbm(x/3.4,y/150,8)+.075*fbm(x/1.4,y/38,9)+.13*fbm(x/120,y/520,10)}
// pores: short dark strokes that follow the ring lines
const at=(x,y)=>R[Math.min(H-1,Math.max(0,y|0))*W+Math.min(W-1,Math.max(0,x|0))]
const N=W*H/9|0
for(let n=0;n<N;n++){let x=rnd()*W,y=rnd()*H;const e=E[(y|0)*W+(x|0)];if(rnd()>.035+e*e*1.5)continue
  const len=6+rnd()*rnd()*58*(.35+e*.65),d=(.1+rnd()*.24)*(.45+e*.55),wd=rnd()<.22?1.5:1
  const gx=(at(x+3,y)-at(x-3,y))/6,gy=(at(x,y+6)-at(x,y-6))/12;let k=Math.abs(gx)>.08?-gy/gx:0;k=Math.max(-.05,Math.min(.05,k*.2))
  for(let t=0;t<len;t++){const yy=y+t|0;if(yy>=H)break;const xx=x+k*t,a=d*Math.sin(Math.PI*(t+.5)/len),i=xx|0,fr=xx-i
    if(i<0||i+1>=W)break;G[yy*W+i]+=a*(1-fr)*wd;G[yy*W+i+1]+=a*fr*wd}}
// rays: tiny paler ticks
for(let n=0;n<W*H/420;n++){const x=rnd()*W|0,y=rnd()*H|0,l=3+rnd()*9|0;for(let t=0;t<l&&y+t<H;t++)G[(y+t)*W+x]-=.06}
const A=[222,178,118],B=[184,130,72],C=[96,58,28]     // pale, mid, pore
const buf=Buffer.alloc(W*H*3),m=(a,b,t)=>a+(b-a)*t
for(let i=0;i<W*H;i++){const g=Math.max(0,Math.min(1,G[i]));for(let c=0;c<3;c++){const v=g<.42?m(A[c],B[c],g/.42):m(B[c],C[c],(g-.42)/.58);buf[i*3+c]=Math.max(0,Math.min(255,v+(P[(i*31+c)&65535])*1.6))}}
sharp(buf,{raw:{width:W,height:H,channels:3}}).webp({quality:74,effort:5}).toFile(out).then(i=>console.log(out,i.size))
