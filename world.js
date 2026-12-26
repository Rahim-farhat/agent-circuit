/* Inside the computer: a motherboard room behind the user's screen, on a desk.
   Agents stand on the floor, tools sit on the wall shelf, neon cables connect them.
   App code uses W.load, W.state, W.link, W.type, W.receive and W.frame. The camera is fixed. */
const W={state:{},links:[],load(){},frame(){},type(){},receive(){},resetScreen(){},pick:null,ctx:[0,3]};
function makeWorld(stage){
const T=THREE,PI=Math.PI,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const r=new T.WebGLRenderer({antialias:true});r.outputEncoding=T.sRGBEncoding;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.setPixelRatio(Math.min(devicePixelRatio,2));stage.prepend(r.domElement);
const S=new T.Scene(),AZ=.4,EL=.76,cam=new T.OrthographicCamera(-50,50,40,-40,1,700);
cam.position.set(Math.sin(AZ)*Math.cos(EL),Math.sin(EL),Math.cos(AZ)*Math.cos(EL)).multiplyScalar(320);cam.lookAt(0,0,0);cam.updateMatrixWorld();
/* ---- voxels ---- */
const DIRS=[[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]];
function geo(build,scale=1){
  const m=new Map(),k=(x,y,z)=>x+','+y+','+z;
  build((x,y,z,w,h,d,c)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++)for(let l=0;l<d;l++)c?m.set(k(x+i,y+j,z+l),[x+i,y+j,z+l,c]):m.delete(k(x+i,y+j,z+l))});
  const P=[],N=[],C=[],I=[],has=(p,q)=>m.has(k(p[0]+q[0],p[1]+q[1],p[2]+q[2])),col=new T.Color();
  for(const [x,y,z,c] of m.values()){const p=[x,y,z];
    for(const [n,u,v] of DIRS){if(has(p,n))continue;const ao=[],b=P.length/3;
      for(const [a,e] of [[0,0],[1,0],[1,1],[0,1]]){const su=a*2-1,sv=e*2-1,s1=has(p,n.map((q,i)=>q+u[i]*su)),s2=has(p,n.map((q,i)=>q+v[i]*sv)),s3=has(p,n.map((q,i)=>q+u[i]*su+v[i]*sv)),o=s1&&s2?3:s1+s2+s3;ao.push(o);
        for(let i=0;i<3;i++){P.push((p[i]+Math.max(n[i],0)+a*u[i]+e*v[i])*scale);N.push(n[i])}
        col.set(c).convertSRGBToLinear().multiplyScalar(1-o*.1);C.push(col.r,col.g,col.b)}
      ao[0]+ao[2]<=ao[1]+ao[3]?I.push(b,b+1,b+2,b,b+2,b+3):I.push(b+1,b+2,b+3,b+1,b+3,b)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}
const mat=()=>new T.MeshLambertMaterial({vertexColors:true}),base=mat(),solid={};
const flat=c=>solid[c]||(solid[c]=new T.MeshLambertMaterial({color:new T.Color(c).convertSRGBToLinear()}));
function add(g,m=base,par=S,x=0,y=0,z=0,cast=true){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;par.add(o);return o}
const unit=new T.BoxGeometry(1,1,1);
/* one big smooth block: x,y,z is its lowest corner */
function block(x,y,z,w,h,d,c,cast=true){const o=add(unit,typeof c==='string'?flat(c):c,S,x+w/2,y+h/2,z+d/2,cast);o.scale.set(w,h,d);return o}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
const lin=c=>new T.Color(c).convertSRGBToLinear();
const glow=(c,size,x,y,z,par=S)=>{const o=new T.Sprite(new T.SpriteMaterial({map:glowT,color:lin(c),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));o.position.set(x,y,z);o.scale.setScalar(size);par.add(o);return o};

/* ---- the desk around the computer ---- */
const GY=-24,X0=-32,X1=32,ZB=-14,ZF=20,SH=10;
for(let i=0,z=-130;z<120;z+=15,i++)block(-190,GY-2,z,380,2,14.6,['#46508a','#4b5693','#424b82'][i%3],false);
block(-190,GY-2.2,-130,380,1.9,250,'#2f3766',false);
/* keyboard: its keys move while you type */
block(-62,GY,29,62,2,21,'#e8ecf6');const keys=[];
for(let j=0;j<4;j++)for(let i=0;i<14;i++){const wide=j===3&&i>3&&i<9;if(wide&&i>4)continue;keys.push(block(-60.4+i*4.3,GY+2,30.6+j*4.7,wide?20.6:3.6,1.5,3.9,(i+j)%7===0?'#ff86c3':(i*j)%11===5?'#ffc93c':(i+2*j)%9===4?'#7fe0c4':'#ffffff'))}
/* mouse, mat, mug, pencils, notes, plant, books */
block(36,GY,24,26,.5,26,'#ff7a66',false);
add(geo(B=>{B(-3,0,-4,6,2,9,'#ffffff');B(-2,2,-3,4,1,7,'#ffffff');B(0,2,-3,1,2,3,'#3fb4ff')},1.25),base,S,47,GY+.5,34);block(46.6,GY+.5,22,1,.8,7,'#d6dcec');block(33,GY+.4,21.4,14.6,.8,1,'#d6dcec');
add(geo(B=>{B(-3,0,-3,7,7,7,'#ffc93c');B(-2,2,-2,5,5,5,0);B(-2,2,-2,5,4,5,'#6b3f2a');B(4,2,-1,2,1,3,'#ffc93c');B(5,3,-1,1,2,1,'#ffc93c');B(5,3,1,1,2,1,'#ffc93c');B(4,5,-1,2,1,3,'#ffc93c')},1.7),base,S,54,GY,-6);
const steam=[0,1,2].map(()=>add(unit,new T.MeshLambertMaterial({color:'#ffffff',transparent:true}),S,0,0,0,false));
add(geo(B=>{B(-2,0,-2,5,5,5,'#7fe0c4');B(-1,5,-1,1,5,1,'#ff7a66');B(-1,10,-1,1,1,1,'#ffe0b8');B(1,5,0,1,4,1,'#ffc93c');B(1,9,0,1,1,1,'#ffe0b8');B(0,5,1,1,6,1,'#a08cff');B(0,11,1,1,1,1,'#ffe0b8')},1.7),base,S,-49,GY,-12);
block(-62,GY,6,12,.5,12,'#fff27a');block(-50,GY,9,11,.6,11,'#ff9fc0');for(let i=0;i<3;i++){block(-60,GY+.5,8.5+i*2.6,8-i*2,.1,.8,'#c9ae2e',false);block(-48.5,GY+.6,11.5+i*2.6,7-i,.1,.8,'#d0668b',false)}
add(geo(B=>{B(-2,0,-2,5,3,5,'#ffffff');B(-3,3,-1,7,3,3,'#46c878');B(-1,3,-3,3,3,7,'#46c878');B(-1,6,-1,3,3,3,'#74da74');B(0,9,0,1,1,1,'#ff86c3')},1.9),base,S,-52,GY,-44);
[['#ff7a66',26,3.4],['#ffffff',23,2.6],['#3fb4ff',25,3.4]].reduce((y,[c,wd,h])=>{block(38,y,-52,wd,h,16,c);return y+h},GY);
block(-6,GY,-60,2.2,1.4,45,'#23294d');

/* ---- the computer: front face is the user's screen ---- */
block(X0,GY,ZB-1,X1-X0,-1-GY,ZF-ZB+1,'#c9d1df');block(X0-1,GY,ZB-2,X1-X0+2,1.6,ZF-ZB+4,'#8d99ad');
block(X0+1,GY+2,ZF,X1-X0-2,-3.4-GY,1,'#232b45');
for(let i=0;i<5;i++)block(X1,-6-i*2,ZB+5,.4,.9,15,'#8d99ad');block(X1,-17,ZB+5,.4,2.4,5,'#232b45');block(X1,-17,ZB+13,.4,2.4,5,'#232b45');const power=block(X1,-17,ZF-8,.7,3.6,3.6,new T.MeshBasicMaterial({color:'#46ffa8'}),false);

/* ---- the motherboard room ---- */
block(X0,-1,ZB,X1-X0,1,ZF-ZB,'#1a6446',false);
const TR='#2a8560',GOLD='#d9a93a';                                   // printed traces, solder dots, edge connector
for(const [x,z,w1,d] of[[-31,-12,60,.35],[-31,-10.6,22,.35],[-9.2,-10.6,.35,4],[-31,9.4,8,.35],[-30.4,-9,.35,18],[-29.4,-9,.35,18],[30,-8,.35,22],[29,-8,.35,20],[13,-9.6,16,.35],[-2,9.5,.35,6],[15,8,.35,8],[-14,-6,.35,20],[-13.2,-6,.35,18],[0,-3,.35,10]])block(x,0,z,w1,.06,d,TR,false);
for(let i=0;i<46;i++){const x=-30+((i*37)%61),z=-12.5+((i*23)%28);block(x,0,z,.9,.08,.9,i%3?TR:GOLD,false)}
block(X0,-1,ZF-3,X1-X0,1.12,3,'#0f3d2c',false);for(let i=0;i<26;i++)block(X0+1+i*2.42,.1,ZF-2.6,1.5,.12,2.6,GOLD,false);
block(X0,-1,ZB-1.5,X1-X0,23,1.5,'#1f7d50');block(X0-1.5,-1,ZB-1.5,1.5,23,ZF-ZB+1.5,'#7e8a9c');
block(X0-1.5,22,ZB-1.5,X1-X0+1.5,1,1.5,'#b4bfce');block(X0-1.5,22,ZB,1.5,1,ZF-ZB,'#b4bfce');block(X0,0,ZB,X1-X0,1,.5,'#8d99ad');block(X0,0,ZB,.5,1,ZF-ZB,'#5f6b7d');
for(const [x,y,w1,h] of[[-31,20,62,.35],[-31,19,30,.35],[-31,2.6,50,.35],[-31,3.6,16,.35],[-15.2,3.6,.35,14],[-14.2,3.6,.35,15.4],[30,3,.35,17]])block(x,y,ZB,w1,h,.12,'#2f9a66',false);
/* grey side wall: memory sticks and vents */
for(let i=0;i<4;i++){block(X0,4,-9+i*3.4,2.4,13,1.5,i%2?'#3fb4ff':'#ff86c3');for(let j=0;j<4;j++)block(X0+2.4,5+j*3,-8.8+i*3.4,.3,2,1.1,'#1c2338')}
for(let i=0;i<5;i++)block(X0,6+i*2.6,7,.3,1.1,10,'#59657a');
/* cooling fan on the green wall */
add(geo(B=>{for(let x=-6;x<=6;x++)for(let y=-6;y<=6;y++){const d=Math.hypot(x,y);if(Math.max(Math.abs(x),Math.abs(y))===6||d>5.7)B(x,y,0,1,1,2,'#9aa6b8')}},.95),base,S,-23,12,ZB);
const fan=add(geo(B=>{B(-1,-1,0,3,3,2,'#ffc93c');for(let i=2;i<5;i++){B(i,0,0,1,2,1,'#e8ecf6');B(-i,-1,0,1,2,1,'#e8ecf6');B(-1,i,0,2,1,1,'#e8ecf6');B(0,-i,0,2,1,1,'#e8ecf6')}},.95),base,S,-23,12.4,ZB+.3);
/* the tool shelf */
block(-12,SH-.8,ZB,43,.9,7,'#b4bfce');block(-12,SH-3.4,ZB+6,43,2.7,1,'#8d99ad');block(-12,SH-3.4,ZB,1,2.7,6,'#7e8a9c');block(30,SH-3.4,ZB,1,2.7,6,'#7e8a9c');
const F={S:'111100111001111',L:'100100100100111',A:'010101111101101',G:'111100101101111',E:'111100110100111',N:'110101101101101',T:'111010010010010',F:'111100110100100',C:'111100100100111',O:'111101101101111',R:'110101110101101',Y:'101101010010010'};
const word=(t,c)=>geo(B=>[...t].forEach((q,i)=>F[q]&&[...F[q]].forEach((v,j)=>v==='1'&&B(i*4+j%3,4-Math.floor(j/3),0,1,1,1,c))),1);
{const m=new T.Mesh(word('TOOLS','#ffffff'),new T.MeshBasicMaterial({vertexColors:true}));m.scale.set(.42,.42,.3);m.position.set(-11,SH-3.1,ZB+7);S.add(m)}
const sign=new T.Mesh(word('AGENTS','#ffffff'),new T.MeshBasicMaterial({color:lin('#5dffc0'),vertexColors:true}));sign.scale.set(.95,.95,.5);sign.position.set(-11,23.6,ZB-1);S.add(sign);const signGlow=glow('#1fd08c',1,0,26,ZB);signGlow.scale.set(46,17,1);
/* capacitors, chips */
const capG=(c,h)=>geo(B=>{B(-1,0,-1,3,h,3,c);B(-1,h,-1,3,1,3,'#dfe6f2');B(0,h,0,1,1,1,'#7e8a9c')},.8);
[['#3fb4ff',4,-28,-11],['#ff7a66',3,-24.6,-11.4],['#a08cff',4,-21,-11],['#ffc93c',3,29.5,-10.6]].forEach(([c,h,x,z])=>add(capG(c,h),base,S,x,0,z));
const chip=(x,z,a,b)=>{block(x,0,z,a,1,b,'#1c2338');for(let i=0;i<a-1;i+=1.4){block(x+.4+i,0,z-.6,.6,.4,.6,'#dfe6f2',false);block(x+.4+i,0,z+b,.6,.4,.6,'#dfe6f2',false)}};chip(25,12.6,5,2.6);chip(-30.5,12.6,5,2.6);
/* diodes and bulbs */
const leds=[];const led=(x,y,z,c,s=.8)=>{const m=new T.MeshBasicMaterial({color:c}),o=new T.Mesh(unit,m);o.scale.setScalar(s);o.position.set(x,y,z);S.add(o);leds.push({m,c:lin(c),g:glow(c,s*4.5,x,y,z+.3),i:leds.length})};
const LC=['#ff4d6d','#46ffa8','#ffd23f','#3fc8ff','#ff86f0'];
for(let i=0;i<15;i++)led(-30+i*4.3,21,ZB+.4,LC[i%5],.7);for(let i=0;i<6;i++)led(-30.6+i*2.2,5.4,ZB+.4,LC[(i*2)%5],.75);for(let i=0;i<4;i++)led(X0+.5,19.6,-8+i*3.4,LC[i],.8);
for(let i=0;i<7;i++)led(-30.8+i*10.2,.4,ZF-3.8,LC[(i+1)%5],.6);
const bulbs=[];for(const [x,y,z] of[[X0+1.6,18.5,8],[X0+1.6,18.5,12],[X0+1.6,18.5,16]]){block(x-1.6,y+1,z-.5,1.6,1,1,'#3a4458');const m=new T.MeshBasicMaterial({color:'#ffe08a'}),o=new T.Mesh(new T.SphereGeometry(1,18,14),m);o.position.set(x,y,z);S.add(o);bulbs.push({m,g:glow('#ffb63f',9,x,y,z)})}
/* sockets on the front edge */
const PX={in:-18,out:18};for(const [k,c] of[['in','#2f6bff'],['out','#2fcfa8']]){block(PX[k]-4,0,ZF-3.2,8,1.5,2.6,c);block(PX[k]-3,1.5,ZF-2.6,6,.12,1.4,'#101728',false)}
/* spotlights on the wall */
const LAMPS=[-26,-13,0,13,26].map(x=>{block(x-.5,21.6,ZB,1,1,5.4,'#5f6b7d');add(geo(B=>{B(-1,0,-1,3,2,3,'#2c3450');B(-1,-1,-1,3,1,3,'#ffe9a8')},.75),base,S,x,20.6,ZB+5);return new T.Vector3(x,20.4,ZB+5)});

/* ---- things and robots ---- */
const cache={},G=(k,f,s)=>cache[k]||(cache[k]=geo(f,s)),shade=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();
const OBJ={
calc:c=>B=>{B(-4,0,-2,9,11,4,c);B(-3,7,2,7,3,1,'#e6ffe9');for(let i=0;i<3;i++)for(let j=0;j<3;j++)B(-3+i*3,1+j*2,2,1,1,1,i===2?'#ffc93c':'#fff')},
calendar:c=>B=>{B(-5,0,-1,11,10,3,'#fff');B(-5,7,-1,11,3,3,c);B(-3,10,0,1,1,1,'#4a5278');B(3,10,0,1,1,1,'#4a5278');for(let i=0;i<4;i++)for(let j=0;j<3;j++)B(-4+i*3-(i>2?1:0),1+j*2,2,1,1,1,i===2&&j===1?'#ff5a5f':'#a9b6da')},
abc:c=>B=>{B(-6,0,-3,6,6,6,c);B(1,0,-3,6,6,6,'#ffc93c');B(-3,6,-3,6,6,6,'#ff7a66');for(const [x,y] of[[-5,1],[2,1],[-2,7]]){B(x,y,3,1,3,1,'#fff');B(x+3,y,3,1,3,1,'#fff');B(x+1,y+3,3,2,1,1,'#fff');B(x+1,y+1,3,2,1,1,'#fff')}},
box:c=>B=>{B(-5,0,-4,10,7,8,c);B(-6,7,-5,12,2,10,shade(c,.86));B(-1,0,4,2,7,1,'#fff');B(-1,7,5,2,2,1,'#fff');B(-1,9,-5,2,1,10,'#fff');B(-3,10,-1,2,2,2,'#fff');B(1,10,-1,2,2,2,'#fff')},
ctx:c=>B=>{B(-5,0,-3,11,1,7,'#4a5278');B(-5,0,-3,1,14,1,'#4a5278');B(5,0,-3,1,14,1,'#4a5278');B(-5,14,-3,11,1,1,'#4a5278')},
book:c=>B=>{B(-6,0,-3,12,1,8,'#e0a56b');B(-5,1,-3,10,9,2,c);B(-4,2,-1,8,7,1,'#fff');B(-3,7,0,6,1,1,'#a9b6da');B(-3,5,0,6,1,1,'#a9b6da');B(-3,3,0,4,1,1,'#a9b6da');for(let i=2;i<9;i+=2)B(-6,i,-2,1,1,1,'#4a5278')},
shelf:c=>B=>{B(-7,0,-2,15,13,4,'#e0a56b');for(let j=0;j<3;j++){B(-6,1+j*4,0,13,3,2,0);['#ff7a66','#2fcfa8','#ffc93c','#a08cff','#fff','#3fb4ff'].forEach((q,i)=>B(-6+((i*2+j)%12),1+j*4,0,1+(i%2),3,1,q))}},
mail:c=>B=>{B(-5,0,-2,11,13,3,'#4a5278');B(-4,1,1,9,11,1,'#fff');[c,'#ff7a66','#2fcfa8','#ffc93c','#a08cff','#ff86c3'].forEach((q,i)=>B(-3+(i%2)*4,2+Math.floor(i/2)*3,2,3,2,1,q))},
radar:c=>B=>{B(-3,0,-3,6,2,6,'#7f8bb0');B(-1,2,-1,2,3,2,'#a9b6da');B(-5,5,-1,10,7,2,c);B(-3,6,1,6,5,1,'#fff');B(0,8,2,1,1,2,'#ff5a5f')},
radio:c=>B=>{B(-6,0,-2,12,8,5,c);B(-5,1,3,5,5,1,'#4a5278');B(-4,2,4,3,3,1,'#a9b6da');B(1,4,3,4,2,1,'#e6ffe9');B(1,1,3,1,1,1,'#ffc93c');B(3,1,3,1,1,1,'#ff7a66');B(4,8,0,1,4,1,'#7f8bb0')}};
const HAT={none:B=>{},antenna:B=>{B(0,8,0,1,2,1,'#fff');B(-1,10,-1,3,2,3,'#ff5a5f')},glasses:B=>{B(-4,2,3,8,5,1,'#fff');B(-1,2,3,2,2,1,0);B(-1,5,3,2,2,1,0);B(-3,3,3,2,3,1,0);B(1,3,3,2,3,1,0)},
beret:B=>{B(-4,8,-3,7,2,6,'#6a5be0');B(-1,10,0,1,1,1,'#6a5be0')},visor:B=>{B(-4,8,-3,8,1,6,'#2f9d58');B(-4,7,3,8,1,2,'#46c878')},chef:B=>{B(-3,8,-2,6,1,4,'#fff');B(-4,9,-3,8,3,6,'#fff')},
helmet:B=>{B(-4,8,-3,8,2,6,'#ffc93c');B(-4,7,3,8,1,2,'#ffc93c');B(-1,10,-2,2,1,4,'#fff')},wig:B=>{B(-5,1,-4,1,8,6,'#fff');B(4,1,-4,1,8,6,'#fff');B(-5,8,-4,10,2,7,'#fff')}};
const s=.66;
function rig(n,g,m){const c=n.c,dk=shade(c,.8),key='r'+c+n.hat,b={};
  const part=(k,f,x,y)=>add(G(key+k,f,s),m,g,x*s,y*s,0);
  const leg=B=>{B(-1,-4,-1,2,4,2,'#7f8bb0');B(-1,-4,-1,2,1,3,'#4a5278')};b.legL=part('l',leg,-2,4);b.legR=part('l',leg,2,4);
  b.body=part('b',B=>{B(-3,0,-2,6,6,4,c);B(-3,0,-2,6,1,4,dk);B(-1,2,2,2,2,1,'#fff')},0,4);
  const arm=B=>{B(-1,-4,-1,1,5,2,dk);B(-1,-5,-1,1,1,2,'#fff')};b.armL=part('a',arm,-3,9);b.armR=part('a',arm,4,9);
  b.head=part('h',B=>{B(-4,0,-3,8,8,6,c);B(-3,1,2,6,6,1,'#2c3354');B(-5,3,-1,1,2,2,dk);B(4,3,-1,1,2,2,dk);HAT[n.hat](B)},0,10);
  const face=f=>add(G('f'+f,B=>{if(f==='on'){B(-2,3,3,1,3,1,'#fff');B(1,3,3,1,3,1,'#fff');B(-1,2,3,2,1,1,'#ff9fc0')}else if(f==='wait'){B(-3,4,3,1,1,1,'#ffd45c');B(0,4,3,1,1,1,'#ffd45c');B(2,4,3,1,1,1,'#ffd45c')}else B(0,3,3,1,1,1,'#6f7aa8')},s),new T.MeshBasicMaterial({vertexColors:true}),b.head,0,0,-s*.6,false);
  b.on=face('on');b.wt=face('wait');b.off=face('off');return b}

/* ---- neon ---- */
const VS='uniform float r;varying float u;varying vec3 n,q;void main(){u=uv.x;n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position+normal*r,1.);q=vec3(0.,0.,1.);gl_Position=projectionMatrix*m;}';
const FS='uniform float p,t,len,al,core,rev;uniform vec3 c;varying float u;varying vec3 n,q;void main(){float w=rev>.5?1.-u:u;if(w>p)discard;float f=max(0.,dot(normalize(n),q));if(core>.5){float s=fract(w*len/9.-t*1.5);float k=smoothstep(.25,1.,s);gl_FragColor=vec4(mix(c,vec3(1.),.35+.6*k),al);}else{gl_FragColor=vec4(c*al*pow(f,2.6)*.62,1.);}}';
const neon=(core,rad,len)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:!!core,blending:core?T.NormalBlending:T.AdditiveBlending,uniforms:{r:{value:rad},p:{value:0},t:{value:0},len:{value:len},al:{value:0},core:{value:core},rev:{value:0},c:{value:new T.Color()}}});
const beamM=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{al:{value:0},c:{value:new T.Color('#fff2c4')}},
 vertexShader:'varying float h;varying vec3 n;void main(){h=uv.y;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform float al;uniform vec3 c;varying float h;varying vec3 n;void main(){float e=pow(abs(n.z),1.4);gl_FragColor=vec4(c*al*e*mix(.1,.42,h*h),1.);}'});
const beamG=new T.ConeGeometry(1,1,40,1,true),discG=new T.CylinderGeometry(5,5.3,.7,48),ringG=new T.TorusGeometry(4.75,.26,10,64),poolG=new T.PlaneGeometry(1,1),plateG=new T.BoxGeometry(11.4,.5,6.4);
const cableM=new T.MeshLambertMaterial({color:lin('#46587f')});

/* ---- cables: agents side by side use the floor between them, the rest uses lanes at the back or front ---- */
function fillet(P){const pts=P.filter((p,i)=>!i||p.distanceTo(P[i-1])>.35),c=new T.CurvePath();let a=pts[0];
  for(let i=1;i<pts.length-1;i++){const b=pts[i],d1=b.clone().sub(pts[i-1]),d2=pts[i+1].clone().sub(b),R=Math.min(1.5,d1.length()/2,d2.length()/2),p=b.clone().addScaledVector(d1.normalize(),-R),q=b.clone().addScaledVector(d2.normalize(),R);
    if(a.distanceTo(p)>.02)c.add(new T.LineCurve3(a,p));c.add(new T.QuadraticBezierCurve3(p,b,q));a=q}
  c.add(new T.LineCurve3(a,pts[pts.length-1]));return c}
function route(list){
  const Y=.5,isT=n=>n&&n.m!=='bot',at={},E=list.map(k=>{const [a,b]=k.split('-'),A=find(a),Z=find(b);return{a,b,A,Z,ax:A?A.x:PX[a],zx:Z?Z.x:PX[b]}});
  const near=e=>e.A&&e.Z&&!isT(e.A)&&!isT(e.Z)&&!nodes.some(n=>n.m==='bot'&&n.x>Math.min(e.ax,e.zx)+1&&n.x<Math.max(e.ax,e.zx)-1);
  const pin=(id,side,e,dx)=>(at[id+side]=at[id+side]||[]).push([e,dx<0?-1000-dx:1000-dx]);
  for(const e of E){const dx=e.zx-e.ax;e.near=near(e);e.back=!e.near&&(isT(e.Z)||(e.A&&e.Z));if(e.near)continue;pin(e.a,e.A?(e.back?'t':'b'):'p',e,dx);pin(e.b,e.Z?(isT(e.Z)?'w':e.back?'t':'b'):'p',e,-dx)}
  const off=(id,side,e)=>{const l=at[id+side].sort((x,y)=>x[1]-y[1]);return(l.findIndex(x=>x[0]===e)-(l.length-1)/2)*(side==='w'?1.6:2)};
  const edge=(n,o,s)=>new T.Vector3(n.x+o,Y,n.z+s*Math.sqrt(26-o*o));
  let bi=0,fi=0;const V=(x,y,z)=>new T.Vector3(x,y,z);
  for(const e of E.slice().sort((p,q)=>Math.abs(p.zx-p.ax)-Math.abs(q.zx-q.ax))){let P;
    if(e.near){const s=Math.sign(e.zx-e.ax),m=(e.ax+e.zx)/2;P=[V(e.ax+s*5.1,Y,e.A.z),V(m,Y,e.A.z),V(m,Y,e.Z.z),V(e.zx-s*5.1,Y,e.Z.z)];if(Math.abs(e.A.z-e.Z.z)<.4)P=[P[0],P[3]]}
    else{const s0=e.A?(e.back?'t':'b'):'p',oA=off(e.a,s0,e),sZ=e.Z?(isT(e.Z)?'w':e.back?'t':'b'):'p',oZ=off(e.b,sZ,e),p=e.A?edge(e.A,oA,e.back?-1:1):V(PX[e.a]+oA,Y,ZF-3.2),
      lane=e.A?(e.back?-7-1.3*bi++:12+1.15*fi++):12+1.15*fi++;
      if(sZ==='w'){const x=e.Z.x+oZ;P=[p,V(p.x,Y,lane),V(x,Y,lane),V(x,Y,ZB+1),V(x,SH-.9,ZB+1)]}
      else{const q=e.Z?edge(e.Z,oZ,e.back?-1:1):V(PX[e.b]+oZ,Y,ZF-3.2);P=[p,V(p.x,Y,lane),V(q.x,Y,lane),q]}}
    const curve=fillet(P),L=curve.getLength(),g=new T.TubeGeometry(curve,Math.min(260,Math.round(L*2.2)),.01,10),halo=neon(0,1.75,L),core=neon(1,.36,L);
    const bg=new T.TubeGeometry(curve,Math.min(200,Math.round(L*1.6)),.33,7),b=new T.Mesh(bg,cableM);b.receiveShadow=true;root.add(b);
    const h=new T.Mesh(g,halo),c=new T.Mesh(g,core);h.frustumCulled=c.frustumCulled=false;c.renderOrder=3;h.renderOrder=4;root.add(h,c);
    wires.push({a:e.a,b:e.b,curve,L,halo,core,link:null,lv:0,geos:[g,bg],ball:glow('#ffffff',5,0,0,0,root)})}}

let nodes=[],hits=[],wires=[],root=new T.Group(),flash=0;S.add(root);
const div=(c,t)=>{const d=document.createElement('div');d.className='tag '+c;if(t!=null)d.textContent=t;stage.append(d);return d};
const find=id=>nodes.find(n=>n.id===id);
const kill=l=>l.tag.remove();
W.load=(list,cables)=>{
  nodes.forEach(n=>{n.say.remove();n.name.remove()});W.links.forEach(kill);W.links=[];wires.forEach(q=>q.geos.forEach(g=>g.dispose()));wires=[];S.remove(root);root=new T.Group();S.add(root);hits=[];W.state={};
  nodes=list.map((n,i)=>{const tool=n.m!=='bot',x=n.x,z=tool?ZB+3.4:Math.max(0,Math.min(5,2.4+n.z*.55)),y=tool?SH+.6:.8,yaw=tool?AZ*.55:AZ,g=new T.Group(),m=mat();g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);
    const o={...n,i,x,y,z,tool,g,mt:m,yaw,k:1,on01:0,hop:0,h:tool?9.6:({chef:16,antenna:16,none:13.8}[n.hat]||14.8)};
    if(tool){add(G(n.m+n.c,OBJ[n.m](n.c),.74),m,g);if(n.m==='ctx')o.blk=['#ffc93c','#2fcfa8','#ff7a66','#a08cff','#3fb4ff','#ff86c3'].map((c,j)=>add(G('k'+c,B=>B(-4,0,-2,9,2,4,c),.68),m,g,0,1+j*1.55,0));
      o.ringM=new T.MeshBasicMaterial();const p=new T.Mesh(plateG,o.ringM);p.position.set(x,SH+.35,z);root.add(p);o.pool=glow(n.c,1,x,y+4.5,ZB+.4,root);o.pool.scale.set(22,20,1)}
    else{Object.assign(o,rig(n,g,m));add(discG,flat('#1b2740'),root,x,.35,z);o.ringM=new T.MeshBasicMaterial();const t=new T.Mesh(ringG,o.ringM);t.rotation.x=PI/2;t.position.set(x,.75,z);root.add(t);
      o.pool=new T.Mesh(poolG,new T.MeshBasicMaterial({map:glowT,color:lin(n.c),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));o.pool.rotation.x=-PI/2;o.pool.position.set(x,.82,z);o.pool.scale.set(19,19,1);root.add(o.pool)}
    const L=LAMPS.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a),end=new T.Vector3(x,tool?SH+.6:.8,z),d=L.clone().sub(end);o.beam=new T.Mesh(beamG,beamM());o.beam.position.copy(end).addScaledVector(d,.5);o.beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());o.beam.scale.set(tool?5.4:5.6,d.length(),tool?5.4:5.6);o.beam.renderOrder=6;root.add(o.beam);o.bulb=glow('#ffe9a8',7,L.x,L.y-.6,L.z,root);
    const h=new T.Mesh(new T.BoxGeometry(9,tool?10:14,7));h.position.y=tool?4.5:7;h.visible=false;h.userData.id=n.id;g.add(h);hits.push(h);
    o.say=div('say');o.say.hidden=true;o.say.style.setProperty('--c',n.c);o.name=div('name '+(tool?'tool':'agent'),n.n);o.st=document.createElement('i');o.name.append(o.st);W.state[n.id]={s:'off',say:''};return o});
  route(cables||[]);layout()};
W.link=(a,b,text,kind)=>{
  const A=a==='you'?'in':a,Z=b==='you'?'out':b,q=wires.find(w=>(w.a===A&&w.b===Z)||(w.a===Z&&w.b===A)),src=find(a),col=kind==='bad'?'#ff3355':a==='you'?'#4d8dff':src.c;
  const l={a,b,p:0,done:false,wire:q,rev:!!q&&q.a!==A,tag:div('cargo'+(kind==='bad'?' bad':''),text.length>64?text.slice(0,62)+'...':text)};l.tag.style.setProperty('--c',col);
  if(q){q.link=l;q.lv=1;for(const m of[q.halo,q.core]){m.uniforms.c.value.set(col);m.uniforms.rev.value=l.rev?1:0;m.uniforms.p.value=0}q.ball.material.color.copy(lin(col)).lerp(new T.Color('#fff'),.3)}else console.warn('no cable',a,b);
  W.links.push(l);while(W.links.length>9)kill(W.links.shift());return l};
W.clear=()=>{W.links.forEach(kill);W.links=[];wires.forEach(q=>{q.link=null;q.lv=0})};

/* ---- the user's screen, drawn as real text on the front face ---- */
const scr=document.createElement('div');scr.id='scr';
scr.innerHTML='<div class="half"><b>You send</b><div class="in"><span id="sent"></span></div><div class="btn">Send</div></div><div class="half"><b>You receive</b><div id="got"></div></div><svg id="cur" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2 L4 19 L8.6 15 L11.6 21.6 L14.8 20.2 L11.9 13.8 L18 13.4 Z" fill="#fff" stroke="#1f2747" stroke-width="1.8" stroke-linejoin="round"/></svg>';
stage.append(scr);const $s=q=>scr.querySelector(q);
W.type=(text,k)=>{$s('#sent').textContent=text.slice(0,Math.ceil(text.length*Math.min(1,k/.7)));scr.classList.toggle('typing',k<.7);scr.classList.toggle('press',k>=.85&&k<1)};
W.receive=(name,color,text,bad)=>{const d=document.createElement('div'),b=document.createElement('b');b.textContent=name+': ';d.style.setProperty('--c',color);if(bad)d.className='bad';d.append(b,text);const g=$s('#got');g.append(d);while(g.children.length>2)g.firstChild.remove();g.scrollTop=9999};
W.resetScreen=()=>{$s('#sent').textContent='';$s('#got').replaceChildren();scr.classList.remove('typing','press')};

/* ---- light: a dim room, so that the neon and the spotlights do the talking ---- */
const hemi=new T.HemisphereLight('#dfe6ff','#8f86c9',.6),sun=new T.DirectionalLight('#ffe9cf',.42);sun.position.set(-48,95,62);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-110,right:110,top:95,bottom:-80,near:10,far:330});sun.shadow.bias=-.0006;sun.shadow.normalBias=.35;S.add(hemi,sun);
const dark=matchMedia('(prefers-color-scheme:dark)');let amb=1,focus=0;
function theme(){const a=document.documentElement.dataset.theme;amb=(a?a==='dark':dark.matches)?.68:1}
theme();dark.addEventListener('change',theme);const mo=new MutationObserver(theme);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

/* ---- fixed camera, fitted to the computer ---- */
let WW=1,H=1;const v=new T.Vector3();
const px=(x,y,z)=>{v.set(x,y,z).project(cam);return[(v.x+1)/2*WW,(1-v.y)/2*H]};
function size(){WW=stage.clientWidth;H=stage.clientHeight;if(!WW||!H)return;r.setSize(WW,H);
  let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const x of[X0-1,X1+1])for(const [y,z] of[[GY,ZF+2],[-1,ZF],[23,ZB]]){v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);a=Math.min(a,v.x);b=Math.max(b,v.x);c=Math.min(c,v.y);d=Math.max(d,v.y)}
  const pad=WW<500?1:3,w=b-a+pad*2,h=d-c+(WW<500?2:3.5),k=Math.max(w/WW,h/H),mx=(a+b)/2,my=(c+d)/2;
  cam.left=mx-WW*k/2;cam.right=mx+WW*k/2;cam.top=my+H*k/2;cam.bottom=my-H*k/2;cam.updateProjectionMatrix();
  const A=px(X0+2,-2.2,ZF+1.02),B=px(X1-2,-2.2,ZF+1.02),C=px(X0+2,GY+3,ZF+1.02),w1=Math.hypot(B[0]-A[0],B[1]-A[1]),h1=Math.hypot(C[0]-A[0],C[1]-A[1]);
  scr.style.width=w1+'px';scr.style.height=h1+'px';scr.style.transform=`matrix(${(B[0]-A[0])/w1},${(B[1]-A[1])/w1},${(C[0]-A[0])/h1},${(C[1]-A[1])/h1},${A[0]},${A[1]})`;scr.classList.toggle('tiny',w1<350);stage.classList.toggle('small',WW<620);layout()}
/* labels: agents carry theirs under the circle, tools on the shelf edge; bubbles look for a free place */
let solidR=[];
const hitR=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
function layout(){solidR=[];
  for(const n of nodes){const f=n.tool?px(n.x,SH-.6,ZB+7.1):px(n.x+Math.sin(AZ)*5.6,.2,n.z+Math.cos(AZ)*5.6),w=n.name.offsetWidth,h=n.name.offsetHeight,x=Math.max(2,Math.min(WW-w-2,f[0]-w/2));n.name.style.transform=`translate(${x}px,${f[1]}px)`;solidR.push([x,f[1],x+w,f[1]+h]);
    const u=px(n.x,n.y+n.h,n.z),k=px(n.x,n.y,n.z),half=(k[1]-u[1])*(n.tool?.6:.42);n.top=u;solidR.push([u[0]-half,u[1],u[0]+half,k[1]])}
  document.querySelectorAll('#stage .say,#stage .cargo').forEach(e=>e._k='')}
function put(e,x,y){const key=e.textContent;if(e._k===key)return;e._k=key;const w=e.offsetWidth,h=e.offsetHeight,busy=solidR.concat([...stage.querySelectorAll('.say,.cargo')].filter(o=>o!==e&&!o.hidden&&o._r).map(o=>o._r));let best=null,score=1e9;
  for(let dy=0;dy<=150;dy+=10)for(const dx of[0,-30,30,-60,60,-95,95,-130,130])for(const sg of dy?[-1,1]:[-1]){const X=Math.max(4,Math.min(WW-w-4,x-w/2+dx)),Y=Math.max(4,y-h-6+dy*sg),q=[X,Y,X+w,Y+h];if(Y+h>H-4)continue;const n=busy.filter(b=>hitR(q,b)).length,c=n*400+dy+Math.abs(dx)*.7+(sg>0?25:0);if(c<score){score=c;best=q}}
  best=best||[4,4,4+w,4+h];e._r=best;e.style.transform=`translate(${best[0].toFixed(1)}px,${best[1].toFixed(1)}px)`}
const ro=new ResizeObserver(size);ro.observe(stage);

/* ---- pointer: hover and click only, the view never moves ---- */
const ray=new T.Raycaster(),mv=new T.Vector2();let hover=null;
const at=e=>{const q=r.domElement.getBoundingClientRect();mv.set((e.clientX-q.left)/q.width*2-1,1-(e.clientY-q.top)/q.height*2);ray.setFromCamera(mv,cam);return ray.intersectObjects(hits)[0]?.object.userData.id||null};
r.domElement.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){hover=at(e);stage.classList.toggle('hot',!!hover)}});r.domElement.addEventListener('pointerleave',()=>hover=null);r.domElement.addEventListener('click',e=>W.pick?.(at(e)));

const TXT={off:'off',wait:'waiting',work:'working',on:'active'},tmp=new T.Color(),idle=lin('#4a5670'),amber=lin('#ffb01f'),grey=new T.Color('#7f8aa6').convertSRGBToLinear();
W.frame=(now,dt,clock=now)=>{
  const e=calm?1:Math.min(1,dt*8);let lit=0;flash=Math.max(0,flash-dt*1.4);
  for(const n of nodes){const st=W.state[n.id],off=st.s==='off',wk=st.s==='work',wt=st.s==='wait',hot=!off&&!wt;if(hot)lit=1;
    if(n.was==='off'&&!off){n.hop=1;flash=1}if(n.was!==st.s){n.was=st.s;n.st.textContent=TXT[st.s];n.name.dataset.s=st.s;layout()}
    n.hop=Math.max(0,n.hop-dt*2.4);n.on01+=((hot?1:0)-n.on01)*e;n.k+=((off?1:0)-n.k)*e;n.g.position.y=n.y+(calm?0:Math.sin(n.hop*PI)*(n.tool?1:1.8));
    if(!n.tool){let want=AZ;if(st.to&&!off){const q=find(st.to)||{x:PX.out,z:ZF};let d=(Math.atan2(q.x-n.x,q.z-n.z)-AZ)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;want=AZ+Math.max(-.8,Math.min(.8,d))}
      n.yaw+=(want-n.yaw)*e;n.g.rotation.y=n.yaw;const b=calm?0:Math.sin(now*9+n.i),type=wk&&!calm?Math.sin(now*18)*.25:0;
      n.head.position.y=10*s+(wk?b*.16:0);n.head.rotation.x=wk?.1:0;n.armL.rotation.x=wk?-1.2+type:st.to&&!off&&!wt?-.9:0;n.armR.rotation.x=wk?-1.2-type:0;
      n.on.visible=hot;n.wt.visible=wt;n.off.visible=off}
    else{n.g.rotation.y=AZ*.55+(wk&&!calm?Math.sin(now*16)*.05:0);if(n.blk)n.blk.forEach((b,j)=>b.visible=j<W.ctx[0])}
    const pulse=calm?1:.86+.14*Math.sin(now*7);n.mt.color.setScalar(1).lerp(grey,n.k*.5).multiplyScalar(1+n.on01*.75);const em=hover===n.id?.12:0;n.mt.emissive.setRGB(em,em,em);
    n.ringM.color.copy(idle).lerp(wt?amber:tmp.copy(lin(n.c)).multiplyScalar(1.5),wt?1:n.on01);n.pool.material.opacity=n.on01*.85*pulse+(wt?.22:0);n.pool.material.color.copy(wt?amber:lin(n.c));n.beam.material.uniforms.al.value=n.on01;n.bulb.material.opacity=n.on01;n.beam.visible=n.on01>.01;
    const show=!!st.say&&!off;if(n.say.hidden===show){n.say.hidden=!show;n.say._k=''}if(show){if(n.say.textContent!==st.say)n.say.textContent=st.say;put(n.say,n.top[0],n.top[1])}}
  /* a cable lights up from sender to receiver, then keeps a weak afterglow */
  const recent=W.links.slice(-3);
  for(const q of wires){const l=q.link,live=l&&!l.done,want=!l?0:live?1:recent.includes(l)?.34:0;q.lv+=(want-q.lv)*(live?1:e*.5);
    for(const m of[q.halo,q.core]){m.uniforms.al.value=q.lv;m.uniforms.p.value=l?Math.max(.001,l.p):0;m.uniforms.t.value=live&&!calm?clock:0}
    q.ball.visible=!!live;if(live)q.ball.position.copy(q.curve.getPointAt(l.rev?1-l.p:l.p))}
  W.links.forEach(l=>{l.tag.hidden=l.done;if(!l.done&&l.wire){v.copy(l.wire.curve.getPointAt(.5));const q=px(v.x,v.y+1.5,v.z);put(l.tag,q[0],q[1])}});
  focus+=(lit-focus)*e*.6;hemi.intensity=.74*amb*(1-focus*.3);sun.intensity=.44*amb*(1-focus*.38);
  const w=calm?1:now;leds.forEach(d=>{const b=Math.max(.16,Math.sin(w*(1.1+d.i%4*.45)+d.i*1.9)>.1?1:.16,flash);d.m.color.copy(d.c).multiplyScalar(b);d.g.material.opacity=b*.75});
  bulbs.forEach((b,i)=>{const f=.82+(calm?0:.1*Math.sin(w*1.6+i*2))+flash*.18;b.m.color.setRGB(1,.86*f,.5*f);b.g.material.opacity=f*.8});signGlow.material.opacity=.5+flash*.3;
  if(!calm){fan.rotation.z=-now*(2+focus*5);const ty=scr.classList.contains('typing');keys.forEach((k,i)=>{const d=ty&&Math.sin(Math.floor(now*9)*12.9+i*78.2)>.86;k.position.y=GY+2.75-(d?1:0)})}
  steam.forEach((q,i)=>{const f=(w*.16+i/3)%1;q.position.set(54+f*3,GY+13+f*11,-5);q.scale.setScalar(1.6+f*2.4);q.material.opacity=(1-f)*.7});
  r.render(S,cam)};
size();
}
