(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const hpEl = document.getElementById('hp');
  const staminaEl = document.getElementById('stamina');
  const questEl = document.getElementById('quest');
  const tipEl = document.getElementById('tip');
  const dialog = document.getElementById('dialog');
  const dialogText = document.getElementById('dialog-text');
  const dialogTitle = document.getElementById('dialog-title');
  let keys = {}, last = 0, talkDone = false, defeated = 0, gameOver = false;
  const player = {x:180,y:385,hp:100,stamina:100,face:1,attack:0,dodge:0,invuln:0};
  const elder = {x:315,y:390};
  const enemies = [
    {x:680,y:390,hp:45,max:45,alive:true,hit:0},
    {x:805,y:410,hp:45,max:45,alive:true,hit:0}
  ];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function roundedRect(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
  function drawBackground(){
    const g=ctx.createLinearGradient(0,0,0,540);g.addColorStop(0,'#9bb2a0');g.addColorStop(.52,'#6e927d');g.addColorStop(.53,'#526c4e');g.addColorStop(1,'#263d32');ctx.fillStyle=g;ctx.fillRect(0,0,960,540);
    // distant mountains
    ctx.fillStyle='#647f72';ctx.beginPath();ctx.moveTo(0,260);ctx.lineTo(115,95);ctx.lineTo(220,250);ctx.lineTo(360,110);ctx.lineTo(520,260);ctx.lineTo(680,100);ctx.lineTo(850,260);ctx.lineTo(960,150);ctx.lineTo(960,350);ctx.lineTo(0,350);ctx.fill();
    ctx.fillStyle='#3e604c';ctx.beginPath();ctx.moveTo(0,310);ctx.lineTo(150,185);ctx.lineTo(285,320);ctx.lineTo(440,190);ctx.lineTo(610,330);ctx.lineTo(790,180);ctx.lineTo(960,315);ctx.lineTo(960,430);ctx.lineTo(0,430);ctx.fill();
    // village roofs
    for(let i=0;i<3;i++){let x=55+i*150;roundedRect(x,275,112,88,5,'#d0b88d');ctx.fillStyle='#5b3830';ctx.beginPath();ctx.moveTo(x-12,280);ctx.lineTo(x+55,230);ctx.lineTo(x+124,280);ctx.closePath();ctx.fill();ctx.fillStyle='#392b25';ctx.fillRect(x+43,315,26,48)}
    // path
    ctx.fillStyle='#9a8764';ctx.beginPath();ctx.moveTo(370,540);ctx.lineTo(470,315);ctx.lineTo(660,315);ctx.lineTo(820,540);ctx.fill();
    // trees
    for(let i=0;i<11;i++){let x=(i*103+25)%960,y=265+(i%3)*34;ctx.fillStyle='#3b4f35';ctx.beginPath();ctx.arc(x,y,32,0,Math.PI*2);ctx.fill();ctx.fillStyle='#604b35';ctx.fillRect(x-5,y+15,10,38)}
  }
  function drawPerson(x,y,color,face=1,isEnemy=false){
    ctx.save();ctx.translate(x,y);ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(0,4,23,8,0,0,Math.PI*2);ctx.fill();
    // robe
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-13,-47);ctx.lineTo(13,-47);ctx.lineTo(21,-5);ctx.lineTo(-20,-5);ctx.closePath();ctx.fill();
    ctx.fillStyle='#e2c9a1';ctx.beginPath();ctx.arc(0,-58,12,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=isEnemy?'#34201b':'#262b28';ctx.fillRect(-13,-72,26,7);ctx.fillRect(-8,-78,16,8);
    ctx.strokeStyle='#e8d7b2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(face*10,-34);ctx.lineTo(face*28,-20);ctx.stroke();
    if(!isEnemy){ctx.strokeStyle='#d9e5df';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(face*20,-22);ctx.lineTo(face*43,-55);ctx.stroke()}
    ctx.restore();
  }
  function drawEnemy(e){
    if(!e.alive)return;drawPerson(e.x,e.y,'#75463b',-1,true);
    roundedRect(e.x-23,e.y-91,46,6,3,'#2a1b18');roundedRect(e.x-23,e.y-91,46*(e.hp/e.max),6,3,'#d45c49');
  }
  function draw(){
    drawBackground();
    drawPerson(elder.x,elder.y,'#c2a66e',1);
    enemies.forEach(drawEnemy);
    drawPerson(player.x,player.y,gameOver?'#555':'#263f55',player.face);
    if(player.attack>0){ctx.strokeStyle='#fff0bd';ctx.lineWidth=5;ctx.beginPath();ctx.arc(player.x+player.face*20,player.y-43,48,-.8,.8);ctx.stroke()}
    // signs and labels
    ctx.fillStyle='#fff1d0';ctx.font='15px sans-serif';ctx.textAlign='center';ctx.fillText('村口',220,205);ctx.fillText('山道',730,285);
    if(!talkDone){ctx.fillStyle='#f5df9a';ctx.font='bold 22px sans-serif';ctx.fillText('！',elder.x,elder.y-100)}
    if(gameOver){roundedRect(300,210,360,110,12,'#101b1bee');ctx.fillStyle='#fff';ctx.font='bold 28px sans-serif';ctx.fillText('少侠暂歇',480,255);ctx.font='16px sans-serif';ctx.fillText('刷新页面即可重新开始',480,290)}
  }
  function update(dt){
    if(gameOver)return;
    player.invuln=Math.max(0,player.invuln-dt);player.attack=Math.max(0,player.attack-dt);player.dodge=Math.max(0,player.dodge-dt);
    player.stamina=clamp(player.stamina+dt*9,0,100);
    let speed=player.dodge>0?360:190;
    if(keys.left){player.x-=speed*dt;player.face=-1}
    if(keys.right){player.x+=speed*dt;player.face=1}
    player.x=clamp(player.x,30,930);
    enemies.forEach(e=>{
      if(!e.alive)return;
      const dx=player.x-e.x;
      if(Math.abs(dx)<260){e.x+=Math.sign(dx)*55*dt;if(Math.abs(dx)<42&&player.invuln<=0){player.hp-=12*dt;hpEl.textContent=Math.max(0,Math.ceil(player.hp));if(player.hp<=0)gameOver=true}}
    });
    if(defeated===2){questEl.textContent='任务完成：击退山贼';tipEl.textContent='你已守护村口，少侠继续前行！'}
    else if(talkDone){questEl.textContent=`击退山贼（${defeated}/2）`;tipEl.textContent='靠近山贼后按「出剑」攻击'}
    staminaEl.textContent=Math.floor(player.stamina);
  }
  function loop(t){const dt=Math.min((t-last)/1000||0,.04);last=t;update(dt);draw();requestAnimationFrame(loop)}
  function showDialog(title,text){dialogTitle.textContent=title;dialogText.textContent=text;dialog.classList.remove('hidden')}
  document.getElementById('dialog-ok').addEventListener('click',()=>dialog.classList.add('hidden'));
  function action(name){
    if(gameOver)return;
    if(name==='left'||name==='right'){keys[name]=true;return}
    if(name==='talk'){
      if(Math.abs(player.x-elder.x)<115){talkDone=true;showDialog('老侠客','少侠，山道上有两名山贼。请出手教训他们，守住村口！')}
      else tipEl.textContent='靠近村口的老侠客再交谈';return;
    }
    if(name==='attack'){
      if(player.stamina<12){tipEl.textContent='体力不足，请稍候恢复';return}
      player.stamina-=12;player.attack=.22;
      enemies.forEach(e=>{if(e.alive&&Math.abs(player.x-e.x)<92&&Math.abs(player.y-e.y)<70){e.hp-=25;e.hit=.2;if(e.hp<=0){e.alive=false;defeated++}}});
      return;
    }
    if(name==='dodge'&&player.stamina>=20){player.stamina-=20;player.dodge=.25;player.invuln=.45;player.x=clamp(player.x+player.face*75,25,935)}
  }
  document.querySelectorAll('[data-action]').forEach(btn=>{
    const a=btn.dataset.action;
    btn.addEventListener('pointerdown',e=>{e.preventDefault();action(a)});
    if(a==='left'||a==='right'){btn.addEventListener('pointerup',()=>keys[a]=false);btn.addEventListener('pointerleave',()=>keys[a]=false);btn.addEventListener('pointercancel',()=>keys[a]=false)}
  });
  window.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='a')keys.left=true;if(e.key==='ArrowRight'||e.key==='d')keys.right=true;if(e.key===' '){action('attack');e.preventDefault()}});
  window.addEventListener('keyup',e=>{if(e.key==='ArrowLeft'||e.key==='a')keys.left=false;if(e.key==='ArrowRight'||e.key==='d')keys.right=false});
  requestAnimationFrame(loop);
})();