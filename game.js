import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const viewport=document.querySelector('#viewport');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x9db8b0);
scene.fog=new THREE.Fog(0x9db8b0,24,75);
const camera=new THREE.PerspectiveCamera(58,1,0.1,140);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe4f1df,0x526047,2.0));
const sun=new THREE.DirectionalLight(0xffe1ae,2.2);sun.position.set(-12,22,12);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);

const mat=(color,roughness=0.9)=>new THREE.MeshStandardMaterial({color,roughness});
const groundMat=mat(0x536b45), pathMat=mat(0xa18b65), wood=mat(0x684b35), roof=mat(0x49332c), wall=mat(0xd0b991), leaf=mat(0x35553c), robe=mat(0x263f55), skin=mat(0xe0c5a0), steel=mat(0xd7e1df,.35), enemyMat=mat(0x75443a), gold=mat(0xc7a35e);
function box(w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
function tree(x,z,s=1){const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18*s,.25*s,2.2*s,7),wood);trunk.position.set(x,1.1*s,z);trunk.castShadow=true;scene.add(trunk);for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.ConeGeometry(1.25*s-i*.16*s,2.1*s,7),leaf);crown.position.set(x,2.5*s+i*.65*s,z);crown.castShadow=true;scene.add(crown)}}
function house(x,z){box(5,2.5,4,wall,x,1.25,z);const r=new THREE.Mesh(new THREE.ConeGeometry(3.7,1.8,4),roof);r.rotation.y=Math.PI/4;r.position.set(x,3.1,z);r.scale.z=.8;r.castShadow=true;scene.add(r);box(.9,1.6,.15,wood,x,0.8,z+2.08)}
// landscape
const floor=new THREE.Mesh(new THREE.PlaneGeometry(110,110),groundMat);floor.rotation.x=-Math.PI/2;floor.position.y=-.08;floor.receiveShadow=true;scene.add(floor);
const path=new THREE.Mesh(new THREE.PlaneGeometry(8,65),pathMat);path.rotation.x=-Math.PI/2;path.position.set(0,.005,-8);scene.add(path);
for(let i=0;i<22;i++){const x=(i%2?1:-1)*(10+(i*7)%13),z=12-(i*11)%55;tree(x,z,.8+(i%3)*.15)}
house(-10,-5);house(-16,2);house(11,-12);
for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(9+i*.8,15+i,6),mat(i%2?0x718c7b:0x607e70));m.position.set(-32+i*11,6,-38-(i%3)*5);scene.add(m)}

// character builder: stylized low-poly person
function person(color,x,z,scale=1){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.CylinderGeometry(.38*scale,.55*scale,1.25*scale,7),color);body.position.y=.95*scale;body.castShadow=true;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.29*scale,8,7),skin);head.position.y=1.78*scale;head.castShadow=true;g.add(head);
 const hat=new THREE.Mesh(new THREE.CylinderGeometry(.38*scale,.38*scale,.12*scale,8),wood);hat.position.y=2.05*scale;g.add(hat);
 const sword=new THREE.Mesh(new THREE.BoxGeometry(.07*scale,.9*scale,.08*scale),steel);sword.position.set(.55*scale,.95*scale,0);sword.rotation.z=-.35;g.add(sword);
 g.position.set(x,0,z);scene.add(g);return g;
}
const player=person(robe,0,8,1);
const elder=person(gold,-5,1,.95);
const enemies=[person(enemyMat,2,-19,1),person(enemyMat,-4,-25,1)];
const enemyState=enemies.map(()=>({hp:50,alive:true,attackCooldown:0}));
const hpEl=document.querySelector('#hp'),stEl=document.querySelector('#st'),questEl=document.querySelector('#quest'),hint=document.querySelector('#hint');
const dialog=document.querySelector('#dialog');
let hp=100,st=100,attackTimer=0,dodgeTimer=0,invuln=0,talked=false,defeated=0,gameOver=false;
const held={left:false,right:false,forward:false,back:false};
const clock=new THREE.Clock();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
new ResizeObserver(resize).observe(viewport);resize();
function say(title,text){document.querySelector('#dialogTitle').textContent=title;document.querySelector('#dialogText').textContent=text;dialog.classList.remove('hidden')}
document.querySelector('#dialogOK').onclick=()=>dialog.classList.add('hidden');
function doAction(a){
 if(gameOver)return;
 if(a==='talk'){if(player.position.distanceTo(elder.position)<5){talked=true;say('老侠客','少侠，山道上有两名山贼。请出手教训他们，守住村口！')}else hint.textContent='请先靠近村口的老侠客';}
 if(a==='attack'&&st>=12){st-=12;attackTimer=.35;let hit=false;enemies.forEach((e,i)=>{if(enemyState[i].alive&&player.position.distanceTo(e.position)<4.3){enemyState[i].hp-=28;hit=true;if(enemyState[i].hp<=0){enemyState[i].alive=false;e.visible=false;defeated++}}});hint.textContent=hit?'剑锋命中！':'挥剑试探：靠近敌人再攻击';}
 if(a==='dodge'&&st>=20){st-=20;dodgeTimer=.28;invuln=.55;const f=new THREE.Vector3(0,0,-1).applyQuaternion(player.quaternion);player.position.addScaledVector(f,3.2)}
}
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();doAction(b.dataset.action)}));
document.querySelectorAll('[data-hold]').forEach(b=>{const k=b.dataset.hold;const on=e=>{e.preventDefault();held[k]=true};const off=()=>held[k]=false;b.addEventListener('pointerdown',on);['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,off))});
window.addEventListener('keydown',e=>{if(e.key==='a'||e.key==='ArrowLeft')held.left=true;if(e.key==='d'||e.key==='ArrowRight')held.right=true;if(e.key==='w'||e.key==='ArrowUp')held.forward=true;if(e.key==='s'||e.key==='ArrowDown')held.back=true;if(e.code==='Space'){doAction('attack');e.preventDefault()}});
window.addEventListener('keyup',e=>{if(e.key==='a'||e.key==='ArrowLeft')held.left=false;if(e.key==='d'||e.key==='ArrowRight')held.right=false;if(e.key==='w'||e.key==='ArrowUp')held.forward=false;if(e.key==='s'||e.key==='ArrowDown')held.back=false});

function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
 if(!gameOver){
  st=clamp(st+dt*8,0,100);attackTimer=Math.max(0,attackTimer-dt);dodgeTimer=Math.max(0,dodgeTimer-dt);invuln=Math.max(0,invuln-dt);
  let dx=(held.right?1:0)-(held.left?1:0),dz=(held.back?1:0)-(held.forward?1:0);
  const len=Math.hypot(dx,dz)||1;dx/=len;dz/=len;
  if(dx||dz){const speed=dodgeTimer>0?15:6.2;player.position.x+=dx*speed*dt;player.position.z+=dz*speed*dt;player.rotation.y=Math.atan2(dx,dz)}
  player.position.x=clamp(player.position.x,-25,25);player.position.z=clamp(player.position.z,-38,18);
  enemies.forEach((e,i)=>{const s=enemyState[i];if(!s.alive)return;const dist=e.position.distanceTo(player.position);s.attackCooldown=Math.max(0,s.attackCooldown-dt);if(dist<12&&dist>2.1){const dir=new THREE.Vector3().subVectors(player.position,e.position).normalize();e.position.addScaledVector(dir,1.5*dt);e.rotation.y=Math.atan2(dir.x,dir.z)}else if(dist<=2.1&&s.attackCooldown<=0&&invuln<=0){hp-=9;s.attackCooldown=1.1;hpEl.textContent=Math.max(0,Math.ceil(hp));if(hp<=0)gameOver=true}});
  if(talked){questEl.textContent=`击退山贼（${defeated}/2）`;if(defeated===2){questEl.textContent='任务完成：村口已恢复安宁';hint.textContent='任务完成！山河之旅才刚刚开始。'}}
  stEl.textContent=Math.floor(st);
 }
 const target=new THREE.Vector3(player.position.x,1.2,player.position.z);
 const offset=new THREE.Vector3(0,7,11).applyAxisAngle(new THREE.Vector3(0,1,0),player.rotation.y*.18);
 camera.position.lerp(target.clone().add(offset),.09);camera.lookAt(target);
 renderer.render(scene,camera);
}
animate();
window.addEventListener('contextmenu',e=>e.preventDefault());
