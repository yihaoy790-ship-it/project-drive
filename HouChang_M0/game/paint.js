// 运行地图的纹理缓存与角色层。只读 HC 状态，装饰不参与物理计算。
function createPainter(canvas,whenLoaded){
 const ctx=canvas.getContext('2d'), tiles=document.createElement('canvas'),t=tiles.getContext('2d');
 const unit=64, W=15,H=9;
 canvas.width=unit*W;canvas.height=unit*H;
 const art={};
 for(const [key,url] of Object.entries({hero:'../assets/characters/02.png',foe:'../assets/foes/03.png'})){
  const img=art[key]=new Image();img.onload=whenLoaded;img.src=url
 }
 let previous=null;
 function rect(c,x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function grad(c,y,h,a,b){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 function light(c,x,y,r,color){const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');rect(c,x-r,y-r,r*2,r*2,g)}
 function shadow(c,x,y,a,b){c.fillStyle='#02090cd9';c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()}
 function cache(m){
  previous=m;const w=m.rows[0].length,h=m.rows.length;
  tiles.width=w*unit; tiles.height=h*unit;
  const at=(x,y)=>m.rows[y]?.[x];
  let rand=131;
  const noise=()=> (rand=rand*16807%2147483647)/2147483647;
  const rock=at=>at==='#';
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const s=at(x,y); t.save();t.translate(x*unit,y*unit);
   if(s==='~'){
    rect(t,0,0,64,64,'#030b0e');rect(t,0,2,64,5,'#304043');rect(t,0,7,64,2,'#627375');
    for(let j=0;j<4;j++)rect(t,4+j*16,10,7,48,'#0e2125');
    rect(t,0,35,64,4,'#26363b');
   }else if(s==='#'){
    const face=at(x,y+1)&&!rock(at(x,y+1));
    rect(t,0,0,64,64,'#050e12');
    rect(t,0,1,64,face?17:60,grad(t,0,36,'#24383d','#0e1a1e'));
    rect(t,0,1,64,2,'#53636766');
    if(face){
     rect(t,0,18,64,42,grad(t,18,42,'#14292e','#3c5555'));rect(t,0,20,63,2,'#688482');
     rect(t,0,38,64,7,'#173a42');rect(t,0,45,64,1,'#81b2ae');
     rect(t,0,48,64,11,'#29393d');rect(t,0,60,64,4,'#061418');rect(t,62,20,2,39,'#0004');
     if(x%5===3){
      rect(t,7,15,50,34,'#08171b');rect(t,9,17,46,30,m.id==='platform'?'#285578':'#15504e');
      t.fillStyle='#d9e4d4';t.font='bold 16px monospace';t.fillText(m.id==='platform'?'← 02':'B2 →',13,38);
     }else if(x%6===1){rect(t,0,24,64,2,'#597576'); for(let i=2;i<58;i+=10)rect(t,i,28,5,6,'#091e25')}
    }
    if(!rock(at(x+1,y)))rect(t,59,0,5,64,'#355258');
    if(!rock(at(x-1,y)))rect(t,0,0,3,64,'#112225');
   }else{
    rect(t,0,0,64,64,'#203439');rect(t,1,1,63,63,noise()>.49?'#40585b':'#455d61');rect(t,2,2,61,2,'#aac0b32e');
    for(let j=0;j<33;j++)rect(t,noise()*64|0,noise()*64|0,noise()*6|0,2,noise()>.52?'#90b5bc22':'#01121a21');
    if(at(x,y+1)==='~'||(m.id==='platform'&&y===4)){
     rect(t,0,42,64,13,'#9b884f');rect(t,0,42,64,1,'#ffe391');
     for(let j=0;j<6;j++)rect(t,j*11+1,46,8,5,'#604e33');
    }
    if(rock(at(x,y-1)))rect(t,0,0,64,40,grad(t,0,40,'#010e14da','#00111800'));
    if(rock(at(x-1,y))){for(let k=0;k<18;k+=3)rect(t,k,0,3,64,'rgba(4,15,18,'+(18-k)/36+')')}
   }
   t.restore()
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   if(at(i,j)==='#'&&at(i,j+1)==='.'&&(i%6===2||i%6===5)){
    let a=i*64+32,b=j*64+18;
    light(t,a,b+70,174,'#74b7ce5e');light(t,a,b,54,'#95eff0ba');
    rect(t,a-25,b-4,50,7,'#91bfbf');rect(t,a-23,b-3,46,4,'#d3fffc')
   }
  }
 }
 function drawObject(o){
  const c=ctx;c.save();c.translate(o.x*64,o.y*64);
  if(o.kind==='bed'){
   rect(c,2,16,64,44,'#0a1922ab');rect(c,2,11,60,42,'#233036');
   rect(c,3,9,58,37,'#859390');rect(c,5,11,54,31,'#c1bfa9');rect(c,7,13,15,26,'#ebe5cf');rect(c,23,10,35,33,'#717d73');rect(c,25,10,5,33,'#a6a592');rect(c,38,11,2,31,'#586963');rect(c,1,6,5,41,'#433b32');rect(c,57,6,5,41,'#433b32');
  }
  if(o.kind==='door'){
   rect(c,3,1,58,62,'#100f0d94');rect(c,6,1,52,62,o.open?'#345758':grad(c,2,60,'#77604b','#382e27'));
   for(const x of [3,56])rect(c,x,0,6,64,'#b3a078');
   if(o.open){rect(c,10,0,44,60,'#153338');light(c,31,42,74,'#70ebca62');rect(c,15,5,34,3,'#8be9d4')}
   else {rect(c,14,7,34,20,'#29231b');rect(c,16,9,30,16,'#5b7675');for(let j=0;j<3;j++)rect(c,15,32+j*8,32,1,'#201912');rect(c,42,36,9,5,'#ecc879')}
  }
  if(o.kind==='portal'){
   rect(c,2,3,60,61,'#0a151c');rect(c,6,2,52,61,'#baaa77');rect(c,9,6,46,56,'#152126');
   light(c,31,31,75,'#ffc64e61');rect(c,19,7,26,4,'#fff7cf');rect(c,31,14,2,47,'#ccb97a');
   c.font='bold 18px sans-serif';c.fillStyle='#fff6de';c.fillText('⇄',23,38);
  }
  if(o.kind==='monster'){
   let w=o.size*64;shadow(c,w/2,w*.86,w*.4,w*.1);
   if(art.foe.naturalWidth)c.drawImage(art.foe,w*.13,-w*.17,.74*w,1.11*w);else rect(c,w*.24,0,.5*w,.85*w,'#692e2b')
  }
  c.restore()
 }
 function draw(s,pos,showGrid){
  const m=HC.map(s),w=m.rows[0].length,h=m.rows.length;
  if(previous!==m)cache(m);
  const clamp=(x,max)=>max<=0?max/2:Math.max(0,Math.min(max,x));
  const x=pos?.x??s.x,y=pos?.y??s.y;
  const left=Math.round(64*clamp(x-7,w-W)),top=Math.round(64*clamp(y-4,h-H));
  const a=x*64+32,b=y*64+32;
  const c=ctx;
  rect(c,0,0,canvas.width,canvas.height,'#071317');c.save();c.translate(-left,-top);
  c.drawImage(tiles,0,0);rect(c,0,0,w*64,h*64,'#04162742');
  for(const o of m.objects)if(o.kind!=='monster')drawObject(o);
  light(c,a,b,200,'#e9c27c37');
  // 怪物只在视线所及并位于本试段四格可见范围才绘制，隔角两侧均需畅通。
  const walls=new Set(m.objects.filter(o=>o.kind==='door'&&!o.open||o.kind==='portal').map(o=>o.x+','+o.y));
  const free=(x,y)=>m.rows[y]?.[x]==='.'&&!walls.has(x+','+y);
  function clear(X,Y){
   let x=s.x,y=s.y;
   let dx=X-x,dy=Y-y,nx=Math.abs(dx),ny=Math.abs(dy),px=Math.sign(dx),py=Math.sign(dy),ix=0,iy=0;
   if(Math.max(nx,ny)>4)return false;
   while(ix<nx||iy<ny){
    const d=(1+2*ix)*ny-(1+2*iy)*nx;
    if(d===0&&(!free(x+px,y)||!free(x,y+py)))return false;
    if(d<=0){x+=px;ix++}if(d>=0){y+=py;iy++}
    if(!free(x,y))return false;
   }return true
  }
  for(const o of m.objects.filter(o=>o.kind==='monster')){
   let visible=false;
   for(let i=0;i<o.size;i++)for(let j=0;j<o.size;j++)visible ||= clear(o.x+i,o.y+j);
   if(visible)drawObject(o)
  }
  if(showGrid){
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    c.strokeStyle='#c1c8a541';c.strokeRect(i*64+.5,j*64+.5,64,64);
    c.font='12px monospace';c.fillStyle='#d0d9ca99';c.fillText(i+','+j,64*i+2,64*j+13)
   }
  }
  shadow(c,a,b+19,24,8);
  if(art.hero.naturalWidth)c.drawImage(art.hero,a-29,b-68,58,93);else rect(c,a-13,b-44,26,53,'#d4c8ab');
  c.translate(a,b);c.rotate(Math.atan2(s.dy,s.dx));
  c.fillStyle='#ffe5ad';c.strokeStyle='#202420';c.lineWidth=2;c.beginPath();c.moveTo(42,0);c.lineTo(29,-9);c.lineTo(29,9);c.closePath();c.fill();c.stroke();c.restore();
  const g=c.createRadialGradient(a-left,b-top,75,a-left,b-top,680);g.addColorStop(0,'transparent');g.addColorStop(1,'#020710a8');rect(c,0,0,canvas.width,canvas.height,g)
 }
 return draw
}
