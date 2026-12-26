{
const $=i=>document.getElementById(i),STALE=Symbol('stale');
let L=LESSONS[0],opt='',tech=false,clock=0,paused=false,speed=1,token=0,waits=[],C=null;
let done=new Set();try{done=new Set(JSON.parse(localStorage.getItem('agent-playground-done')||'[]'))}catch{}
const node=id=>id==='you'?YOU:L.nodes.find(n=>n.id===id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};

/* ---------- Clock: every animation waits on it, so pause and speed work everywhere ---------- */
const wait=(s,k)=>new Promise((ok,no)=>waits.push({at:clock+s,ok,no,k}));
function advance(dt){clock+=dt;const due=waits.filter(w=>w.at<=clock);if(due.length){waits=waits.filter(w=>w.at>clock);due.forEach(w=>w.ok())}
  for(const l of W.links)if(!l.done)l.p=Math.min(1,(clock-l.t0)/l.d)}

/* ---------- What a lesson's run() can do ---------- */
function makeRun(k){
  const ok=()=>{if(k!==token)throw STALE};
  const S=(id,s,say='',to)=>{if(W.state[id])W.state[id]={s,say,to}};
  const isBot=id=>node(id).m==='bot';
  const typeIn=async(t,s)=>{const t0=clock;while(clock-t0<s){W.type(t,(clock-t0)/s);await wait(.03,k);ok()}W.type(t,1)};
  // after sending: tools and flagged agents pause for the reply, everyone else stops running
  const after=(a,b)=>S(a,isBot(a)&&(b==='you'?!!C.asking:!isBot(b)||L.waits===a)?'wait':'off');
  return Object.assign(C,{quick:1,begun:false,name:id=>node(id).n,refresh:view,
    async wait(s){await wait(s/this.quick,k);ok()},
    async send(a,b,text,kind=''){ok();text=String(text);if(a==='you'){if(this.begun)await typeIn(text,1.6)}else this.begun=true;S(a,'on','',b);const l=W.link?W.link(a,b,text,kind):{};l.t0=clock;l.d=1.9/this.quick;log(a,b,text,kind);
      await wait(l.d,k);ok();l.done=true;
      if(W.state[a]?.to===b)after(a,b);
      if(b==='you')W.receive(node(a).n,node(a).c,text,kind==='bad');else S(b,'on','',a);await wait(.45/this.quick,k);ok()},
    async work(id,text,s=1.5){ok();S(id,'work',text);await wait(s/this.quick,k);ok();S(id,'on')},
    typeIn,
    async ask(id,text,s=1.8){await this.work(id,'Thinking...',s);return text},
    note(t){ok();const d=el('div','note',t);$('log').append(d)},
    pick(list){ok();return new Promise((yes,no)=>{const box=$('ask');box.replaceChildren(...list.map(t=>{const b=el('button','',t);b.onclick=()=>{box.hidden=true;yes(t)};return b}));box.hidden=false;waits.push({at:Infinity,ok(){},no,k});box.firstChild.focus({preventScroll:true})})}});
}
let steps=0;
function log(a,b,text,kind){steps++;const d=el('div',kind),r=el('div','r'),i=el('i');i.style.setProperty('--c',node(a).c);r.append(i,`${steps}. ${node(a).n} to ${node(b).n}`);d.append(r,el('div','',text));
  const p=el('pre','',JSON.stringify({step:steps,from:a,to:b,type:node(a).m==='bot'&&!['bot','human'].includes(node(b).m)?'tool_call':!['bot','human'].includes(node(a).m)?'tool_result':'message',content:text},null,1));p.hidden=!tech;d.append(p);$('log').append(d)}
const say=t=>{$('msg').textContent=t||'';$('msg').hidden=!t};
function stop(){token++;const w=waits;waits=[];w.forEach(x=>x.no(STALE));$('ask').hidden=true;$('go').textContent='Run'}
async function run(){
  const q=$('q').value.trim(),e=q?(L.check?.(q)||''):'Type something first, or pick an example.';$('err').textContent=e;$('err').hidden=!e;if(e)return;
  stop();const k=token;paused=false;$('pause').textContent='Pause';steps=0;$('log').replaceChildren();W.clear?.();for(const n of L.nodes)W.state[n.id]={s:'off',say:''};W.resetScreen();
  makeRun(k);$('go').textContent='Restart';
  say('');
  try{await C.typeIn(q,1.8);await L.run(q,opt,C);done.add(L.id);try{localStorage.setItem('agent-playground-done',JSON.stringify([...done]))}catch{}nav()}
  catch(x){if(x!==STALE){console.error(x);say('Something went wrong in this run. Press Run to try again.')}}
  if(k===token){$('go').textContent='Run again';for(const n of L.nodes)W.state[n.id]={s:'off',say:''}}
}

/* ---------- Page ---------- */
function nav(){let g='';$('nav').replaceChildren(...LESSONS.flatMap(l=>{const o=[];if(l.g!==g)o.push(el('h2','',g=l.g));const b=el('button',done.has(l.id)?'ok':'',l.t);b.dataset.id=l.id;b.setAttribute('aria-current',l===L);if(done.has(l.id))b.setAttribute('aria-label',l.t+', done');o.push(b);return o}),Object.assign(el('p','',`${done.size} of ${LESSONS.length} tried`),{id:'prog'}))}
function view(){W.ctx=[C?.mem?Math.min(parseInt(opt),C.mem.length):0,6];const v=L.view?.(C,opt);$('view').replaceChildren();if(!v)return;const u=el('ul','view');v.l.forEach(([t,on])=>u.append(el('li',on?'':'gone',t)));$('view').append(el('h3','',v.h),u)}
function options(){$('opt').replaceChildren();if(!L.opt)return;const s=el('div','seg');L.opt[1].forEach(o=>{const b=el('button','',o);b.type='button';b.setAttribute('aria-pressed',o===opt);b.onclick=()=>{opt=o;options();view()};s.append(b)});$('opt').append(L.opt[0],s)}
function quiz(){const [q,a,r,why]=L.quiz,box=$('quiz');box.replaceChildren(el('p','',q));const out=el('p');a.forEach((t,i)=>{const b=el('button','',t);b.onclick=()=>{[...box.querySelectorAll('button')].forEach((x,j)=>x.className=j===r?'y':j===i?'n':'');out.textContent=(i===r?'Correct. ':'Not quite. ')+why};box.append(b)});box.append(out)}
function who(id){const n=id&&node(id),w=$('who');w.hidden=!n;if(!n)return;w.replaceChildren(el('b','',n.n),el('p','small',n.m==='bot'?'Agent: decides what to do next':'Tool: does one job when called, decides nothing'),el('p','',n.role));if(n.p&&tech)w.append(el('pre','',n.p));w.scrollIntoView({block:'nearest'})}
let sel=null;
function open(id,q){
  stop();L=LESSONS.find(l=>l.id===id)||LESSONS[0];C={};L.init?.(C);opt=L.opt?L.opt[1][0]:'';sel=null;who();say('');
  $('ti').textContent=L.t;$('what').textContent=L.what;$('life').textContent=L.life;$('exp').textContent=L.exp;$('src').textContent=L.code;
  $('q').value=q||L.ex[0];$('q').placeholder=L.ph;$('q').inputMode=L.num?'numeric':'text';$('err').hidden=true;
  $('ex').replaceChildren(...L.ex.map(t=>{const b=el('button','',t);b.type='button';b.title=t;b.onclick=()=>{$('q').value=t;run()};return b}));
  $('log').replaceChildren(el('div','empty','Nothing is running yet. An agent only runs when a message reaches it.'));
  const i=LESSONS.indexOf(L),nx=LESSONS[i+1];$('next').textContent=nx?`Next: ${nx.t}`:'Back to the first concept';$('next').onclick=()=>location.hash=(nx||LESSONS[0]).id;
  W.load(L.nodes,L.wires.split(' '));W.resetScreen();if(!W.state[L.nodes[0].id])L.nodes.forEach(n=>W.state[n.id]={});
  nav();options();quiz();view();$('panel').scrollTop=0;
  if(innerWidth<640)$('nav').querySelector('[aria-current=true]')?.scrollIntoView({inline:'center',block:'nearest'});
}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)location.hash=b.dataset.id};
addEventListener('hashchange',()=>{if(location.hash.slice(1)!==L.id)open(location.hash.slice(1))});
$('f').onsubmit=e=>{e.preventDefault();run()};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Resume':'Pause'};
$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;$('speed').textContent=speed+'x'};
$('tech').onclick=()=>{tech=!tech;$('tech').setAttribute('aria-pressed',tech);$('code').hidden=!tech;document.querySelectorAll('#log pre').forEach(p=>p.hidden=!tech);who(sel)};
W.pick=id=>{sel=id;who(id)};

const boot=d=>{
  try{makeWorld($('stage'));$('load').remove()}catch(e){console.error(e);W.link=null;W.frame=()=>{};$('load').textContent='The 3D scene needs WebGL, which this browser has turned off. The lessons and messages still work.'}
  open(d?.id||location.hash.slice(1)||LESSONS[0].id,d?.q);if(!d?.id&&!window.__still)run();
  let last=performance.now();const loop=n=>{const dt=Math.min(.1,(n-last)/1000);last=n;if(!paused)advance(dt*speed);W.frame(n/1000,dt,clock);requestAnimationFrame(loop)};
  if(!window.__still)requestAnimationFrame(loop);
  window.__t={advance,frame:(n=1)=>{for(let i=0;i<n;i++)W.frame(1.3,.1,clock)}};
};
boot({});
}
