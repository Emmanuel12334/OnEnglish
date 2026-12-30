// Evaluador de pronunciación: compara el audio con cada palabra esperada, con sus errores típicos
// de hispanohablante y con un recorrido libre de sonidos. Todo corre en el teléfono; el audio no sale de aquí.
const PH='AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(' ');
const CONS=new Set('B CH D DH F G JH K L M N NG P R S SH T TH V Z ZH'.split(' '));
// sonido esperado → cómo suele salir. s:1 = leve (amarillo)
const ERR={IH:[['IY','La i va corta y relajada, no como la i española.']],IY:[['IH','La i va larga: estírala.']],AE:[['AA','Esa a es abierta, entre a y e.']],AH:[['UW','Es una a corta y cerrada, no una u.']],UH:[['UW','La u va corta y relajada.']],UW:[['UH','La u va larga.',1]],AO:[['OW','Es una o abierta, sin cerrarla en «ou».',1]],OW:[['AO','Suena «ou», no solo «o».',1]],EY:[['EH','Suena «ei», no solo «e».']],AY:[['IY','Suena «ai».'],['IH','Suena «ai».']],V:[['B','Para la v, toca el labio de abajo con los dientes.']],DH:[['D','Pon la lengua entre los dientes, como una d muy suave.',1]],TH:[['T','Pon la lengua entre los dientes y sopla.'],['S','Pon la lengua entre los dientes y sopla.']],SH:[['CH','Es «sh», como pidiendo silencio.']],CH:[['SH','Es «ch» fuerte.']],JH:[['Y','Es una y fuerte, como «dch».']],ER:[['EH R','La r inglesa no vibra: enrolla la lengua hacia atrás.',1]],NG:[['N','Termina en «ng», sin cerrar la boca.',1]],HH:[['','Se oye un soplo al principio.',1]],W:[['G W','Empieza con «u», sin g.',1]]};
const FUN=new Set("a an the to of and in on at is are am i he she it we you they my his her your our their for with this that these those as or by from be do".split(' '));
export function variantes(p){const a=p.split(' '),o=new Map();a.forEach((x,i)=>{if(x==='IY'&&i===a.length-1&&a.length>3)return;for(const[y,t,s]of ERR[x]||[]){const b=[...a];b[i]=y;const q=b.join(' ').replace(/ +/g,' ').trim();if(q&&q!==p&&!o.has(q))o.set(q,{t,s:!!s})}});
  if(a[0]==='S'&&CONS.has(a[1]))o.set('EH '+p,{t:'Empieza directo en la s, sin poner una «e» antes.',s:false});
  const z=a.at(-1);if(a.length>2&&CONS.has(z)&&!'DR'.includes(z)&&z!=='T'){o.set(a.slice(0,-1).join(' '),{t:'Falta el último sonido: termina bien la palabra.',s:!/^[SZ]$/.test(z)})}
  return o}
const ln=p=>Math.log(Math.max(p,1e-3)),g=(r)=>`#JSGF V1.0;\ngrammar p;\npublic <s> = ${r} ;`;
export async function crearOido(modulo,base){
  const cfg=d=>{const s=(k,f)=>d.set_config(k,base+f);s('mdef','mdef.bin');s('mean','means.bin');s('var','variances.bin');s('sendump','sendump.bin');s('tmat','transition_matrices.bin');s('featparams','feat.json');s('dict','dic.txt');s('fdict','ruido.txt')};
  const mk=async o=>{const d=new modulo.Decoder({samprate:16000,loglevel:'FATAL',hmm:base.slice(0,-1),...o});cfg(d);await d.initialize();return d};
  const F=await mk({beam:1e-48,pbeam:1e-48,wbeam:1e-28}),L=await mk({beam:1e-30,pbeam:1e-30,wbeam:1e-20});
  const nm=p=>'p_'+p.toLowerCase().replace(/ /g,'_');L.add_words(...PH.map(p=>[nm(p),p]));L.set_grammar(g(`( ${PH.map(nm).join(' | ')} )+`));
  const ya=new Set();const add=(d,ps)=>{const n=[...new Set(ps)].filter(p=>!ya.has(p));n.forEach(p=>ya.add(p));if(n.length)d.add_words(...n.map(p=>[nm(p),p]))};
  let T=null;
  // palabras: [{w,p:[pronunciaciones]}]
  const preparar=ws=>{T=ws.map(x=>{const m=new Map((x.contra||[]).filter(c=>!x.p.includes(c.p)).map(c=>[c.p,{t:c.t,s:false}]));x.p.forEach(p=>variantes(p).forEach((v,q)=>{if(!x.p.includes(q)&&!m.has(q))m.set(q,v)}));return{...x,m,f:FUN.has(x.w)}});add(F,T.flatMap(x=>[...x.p,...x.m.keys()]));
    F.set_grammar(g(T.map(x=>`( ${[...x.p.map(p=>'/1/ '+nm(p)),...[...x.m.keys()].map(p=>'/0.000001/ '+nm(p))].join(' | ')} )`).join(' ')))};
  const una=(d,a)=>{d.start();d.process_audio(a,false,true);d.stop();try{return d.get_alignment().w||[]}catch{return[]}};
  // en vivo: cuántas palabras lleva
  let vivo=false;const empezar=()=>{if(vivo)try{F.stop()}catch{}F.start();vivo=true};
  const oir=a=>{F.process_audio(a,false,false);return(F.get_text()||'').split(' ').filter(x=>x.startsWith('p_')).length};
  const parar=()=>{if(vivo){try{F.stop()}catch{}vivo=false}};
  const evaluar=a=>{parar();const S=una(F,a).filter(x=>x.t.startsWith('p_')),lib=una(L,a).filter(x=>x.t!=='(NULL)');
    const lb=(b,e)=>lib.reduce((s,x)=>{const o=Math.min(e,x.b+x.d)-Math.max(b,x.b);return o>0?s+ln(x.p)*o/x.d:s},0);
    return T.map((x,i)=>{const y=S[i];if(!y||S.length!==T.length)return{n:0,q:0,t:'No la reconocí.'};
      const q=(ln(y.p)-lb(y.b,y.b+y.d))/(y.d*100)*1000,v=x.m.get([...x.m.keys()].find(p=>nm(p)===y.t.replace(/\(\d\)$/,'')));let n,t='';
      if(x.f)n=q<-2.2?0:q<.3?2:3;else{n=q<-.7?0:q<-.3?1:q<.8?2:3;if(v&&n>0){n=Math.min(n,v.s?2:1);t=v.t}}
      if(!t)t=n===0?'No la reconocí.':n===1?'No quedó clara. Dila más despacio.':n===2?'Se entiende. Puede quedar más clara.':'';
      const z=Math.max(0,Math.min(1,(q+.7)/2.4));return{n,q,t,pc:Math.round([5+20*z,45+20*z,72+15*z,90+10*z][n]),b:y.b,e:y.b+y.d}})};
  return{preparar,empezar,oir,parar,evaluar}}
