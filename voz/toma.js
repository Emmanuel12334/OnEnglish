// Una toma de micrófono a 16 kHz: detecta cuándo empieza y termina la voz según el ruido del lugar
// (no por un volumen fijo), recorta el silencio, limpia el ruido de fondo y empareja el volumen.
const F=320;// 20 ms
const pct=(a,p)=>{const b=Float32Array.from(a).sort();return b[Math.min(b.length-1,b.length*p|0)]};
export class Toma{
  constructor(){this.p=[];this.n=0;this.e=[];this.r=new Float32Array(0);this.ini=-1;this.ult=0;this.x=this.y=this.z=0}
  mete(a){this.p.push(a);this.n+=a.length;
    const x=new Float32Array(this.r.length+a.length);x.set(this.r);x.set(a,this.r.length);let i=0,s=0;
    for(;i+F<=x.length;i+=F){let q=0;for(let j=i;j<i+F;j++){const y=.93*(this.y+x[j]-this.x);this.x=x[j];this.y+=(y-this.y);this.z+=.45*(this.y-this.z);q+=this.z**2}this.e.push(10*Math.log10(q/F+1e-10))}
    this.r=x.slice(i);for(const v of a)s+=v*v;
    // los primeros instantes no cuentan: muchos micrófonos arrancan en cero y suben de golpe
    const e=this.e,vale=e.slice(Math.max(12,e.length-250)).filter(v=>v>-92),piso=Math.min(-28,vale.length?pct(vale,.12):-60),t=Math.max(piso+8,-72);this.piso=piso;
    // hace falta voz sostenida: cuatro de seis cuadros seguidos
    for(let k=Math.max(this.v||0,24);k<e.length;k++){let c=0;for(let j=k-5;j<=k;j++)if(e[j]>t)c++;if(c>=4){if(this.ini<0)this.ini=k-5;this.ult=k}this.v=k+1}
    const nivel=Math.sqrt(s/a.length);
    return{nivel,db:20*Math.log10(nivel+1e-6)-piso,hablo:this.ini>=0,calla:(e.length-this.ult)*.02,dur:this.n/16000,fin:this.ini>=0&&(e.length-this.ult)*.02>2.2||this.n>16000*15||this.ini<0&&this.n>16000*8}}
  audio(){if(this.ini<0)return null;const all=new Float32Array(this.n);let o=0;for(const v of this.p){all.set(v,o);o+=v.length}
    // segundo repaso con la toma entera
    const e=this.e,piso=pct(e.slice(12).filter(v=>v>-92),.08),alto=pct(e,.97),t=piso+Math.max(5,(alto-piso)*.22);let a=0,b=e.length-1;
    const hay=k=>{let c=0;for(let j=k;j<k+5;j++)if(e[j]>t)c++;return c>=3};
    while(a<b&&!hay(a))a++;while(b>a&&!hay(b-4))b--;if(b-a<6)return null;
    this.snr=alto-piso;
    const A=Math.max(0,(a-18)*F),B=Math.min(this.n,(b+18)*F);
    let x=limpia(all,A,B);let m=0;for(const v of x)m=Math.max(m,Math.abs(v));const g=.6/(m||1);return x.map(v=>v*g)}
}
/* resta del ruido de fondo por frecuencias */
const N=512,H=128,VEN=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N));
function fft(re,im,inv){for(let i=1,j=0;i<N;i++){let b=N>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let l=2;l<=N;l<<=1){const w=(inv?2:-2)*Math.PI/l,cw=Math.cos(w),sw=Math.sin(w);for(let i=0;i<N;i+=l){let c=1,s=0;for(let k=0;k<l/2;k++){const p=i+k,q=p+l/2,tr=re[q]*c-im[q]*s,ti=re[q]*s+im[q]*c;re[q]=re[p]-tr;im[q]=im[p]-ti;re[p]+=tr;im[p]+=ti;const n=c*cw-s*sw;s=c*sw+s*cw;c=n}}}
  if(inv)for(let i=0;i<N;i++){re[i]/=N;im[i]/=N}}
export const AJ={k:1.4,min:.18};
export function limpia(all,A,B){const M=N/2+1,fr=[];
  // el ruido se mide en toda la toma, en los cuadros más callados
  for(let i=0;i+N<=all.length;i+=H){const re=new Float32Array(N),im=new Float32Array(N);for(let j=0;j<N;j++)re[j]=all[i+j]*VEN[j];fft(re,im);let s=0;for(let k=3;k<M;k++)s+=re[k]**2+im[k]**2;fr.push({i,re,im,s})}
  const vivos=fr.filter(f=>f.s>1e-9);if(vivos.length<20)return all.slice(A,B);
  const q=[...vivos].sort((a,b)=>a.s-b.s).slice(0,Math.max(8,vivos.length*.12|0)),R=new Float32Array(M);for(const f of q)for(let k=0;k<M;k++)R[k]+=(f.re[k]**2+f.im[k]**2)/q.length;
  const out=new Float32Array(all.length+N),G=new Float32Array(M).fill(1);
  for(const f of fr){if(f.i+N<A||f.i>B)continue;for(let k=0;k<M;k++){const p=f.re[k]**2+f.im[k]**2,g=Math.sqrt(Math.max(AJ.min**2,1-AJ.k*R[k]/(p+1e-12)));G[k]=g>G[k]?.3*G[k]+.7*g:.6*G[k]+.4*g;f.re[k]*=G[k];f.im[k]*=G[k];if(k&&k<N/2){f.re[N-k]*=G[k];f.im[N-k]*=G[k]}}
    fft(f.re,f.im,true);for(let j=0;j<N;j++)out[f.i+j]+=f.re[j]*VEN[j]/1.5}
  return out.slice(A,B)}
