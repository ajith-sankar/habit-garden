// Positions in the same coordinate system as the path grid.
const plots=[[-2.25,3],[2.25,3],[-2.25,0],[2.25,0],[-2.25,-3],[2.25,-3]]
function loadBeds(){
 if(!db.beds)db.beds=plots.map((_,i)=>i<db.garden.length?{kind:db.garden[i],drinks:0,last:null}:null)
 return db.beds
}
function tend(i,kind){
 const beds=loadBeds(),b=beds[i],previous=b&&{...b},collectionBefore=db.garden
 if(kind===undefined){
  if(!b||b.last===today())return false
  b.last=today();b.drinks=Math.min(3,b.drinks+1)
 }else if(kind===null)beds[i]=null
 else if(!b&&Number.isInteger(kind)&&levels[kind]<=total())beds[i]={kind,drinks:0,last:null}
 else return false
 db.garden=[...new Set(beds.filter(Boolean).map(x=>x.kind))]
 if(save())return true
 beds[i]=previous;db.garden=collectionBefore;return false
}
function gardenView(){
 loadBeds()
 return '<div class="world"><div id="field"><canvas id="walk" aria-label="3D garden. Click to walk or use WASD. Press space next to a bed."></canvas><div class="worldHead"><b>3D Garden</b><button onclick="gardenHelp()" aria-label="Garden controls">'+icon('circle-help')+'</button><button onclick="changeSky()" id="skyMode" aria-label="Change time of day">'+icon(['sun','sunset','moon'][db.sky])+'</button><button onclick="expandGarden()" aria-label="Toggle expanded garden">'+icon('maximize')+'</button></div><div id="stick"><div></div></div><div class="orbit"><button aria-label="Rotate left" onclick="gardenSession.turn(-1)">'+icon('rotate-ccw')+'</button><button aria-label="Rotate right" onclick="gardenSession.turn(1)">'+icon('rotate-cw')+'</button></div><button id="do" class="primary" onclick="gardenSession.act()"></button></div><div class="guide"><span>'+icon('mouse-pointer-2')+' Tap a bed to walk over · Drag to look around</span><span>WASD to move · Space to interact</span></div></div><section class="bedPanel"><div class="between"><h2>'+icon('sprout')+'Planting beds</h2><button class="soft" onclick="collection()">Flowers · '+levels.filter(v=>v<=total()).length+'/5</button></div><div id="bedList"></div></section>'
}
function gardenHelp(){
 show('Garden controls','<p>Tap the ground to walk, or use the joystick, WASD or arrow keys. Drag the scene or use Q and E to rotate.</p><p>Tap a bed to approach it. Use the action button or Space to plant or water. You can also choose a bed from the list below.</p><p>Water each day for three days to grow a full flower. Habit seeds help flowers grow too. Mature plants stay in bloom even if you miss a day.</p><button type="button" class="primary" onclick="modal.close()">Got it</button>')
}
function expandGarden(){$('.world').classList.toggle('expanded')}
function changeSky(){
 db.sky=(db.sky+1)%3;save();gardenSession.sky()
 $('#skyMode').innerHTML=icon(['sun','sunset','moon'][db.sky]);lucide.createIcons()
}
function collection(index){
 const pick=Number.isInteger(index),t=total()
 show(pick?'Plant in bed '+(index+1):'Flowers','<p>Earn seeds from habits and activities to unlock flowers. Planting is free.</p>'+plants.map((p,i)=>'<div class="habit"><svg width="44" height="44" viewBox="-27 -27 54 54">'+bloom(i,petals[i],i===0?4:8)+'</svg><strong>'+p+'</strong><button type="button" style="margin-left:auto" class="soft" '+(levels[i]>t?'disabled>'+icon('lock')+levels[i]+' seeds':pick?'onclick="gardenSession.plant('+index+','+i+')">Plant':'disabled>Unlocked')+'</button></div>').join(''))
}
function refreshBeds(){
 $('#bedList').innerHTML=db.beds.map((b,i)=>'<button onclick="visitBed('+i+')"><span>Bed '+(i+1)+'</span><strong>'+(b?plants[b.kind]:'Empty')+'</strong><small>'+(b?(b.last===today()?'Watered today':'Needs water'):'Plant here')+'</small></button>').join('')
}
function visitBed(i){
 $('#field').scrollIntoView({block:'center'})
 gardenSession.visit(i)
}
function bedMenu(i){
 let b=db.beds[i]
 if(!b)return collection(i)
 show(plants[b.kind]+' · Bed '+(i+1),'<p>'+(b.last===today()?'Watered today. Come back tomorrow.':'Ready for water.')+' '+(b.drinks===3?'Fully grown.':b.drinks+' of 3 growth waterings.')+'</p><div class="actions">'+(b.last===today()?'':'<button type="button" class="primary" onclick="gardenSession.water('+i+')">Water now</button>')+'<button type="button" class="soft" onclick="removeFlower('+i+')">Clear bed</button></div>')
}
function removeFlower(i){
 if(confirm('Remove this flower and its growth? You keep all seeds.'))gardenSession.plant(i,null)
}
function openGround(x,z){
 return Math.abs(x)<=5.5&&Math.abs(z)<=5.5&&!plots.some(([a,b])=>Math.abs(a-x)<1.22&&Math.abs(b-z)<1.04)
}
// Breadth-first routing keeps auto-walk on the paths between raised beds.
function route(x,z,tx,tz){
 const queue=[[Math.round(x*4)/4,Math.round(z*4)/4,-1]],seen=new Set()
 let best=0,dist=Infinity
 for(let i=0;i<queue.length;i++){
  const [a,b]=queue[i],d=(a-tx)**2+(b-tz)**2
  if(d<dist){best=i;dist=d}
  if(dist<.032)break
  for(let [u,v] of [[a+.25,b],[a-.25,b],[a,b+.25],[a,b-.25]]){
   let id=u+','+v
   if(!seen.has(id)&&openGround(u,v)){seen.add(id);queue.push([u,v,i])}
  }
 }
 const path=[]
 for(let j=best;j>0;j=queue[j][2])path.unshift(queue[j])
 return path
}
function startGarden(){
 refreshBeds()
 const canvas=$('#walk')
 let renderer
 try{
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false})}
  catch{renderer=softwareGarden(canvas)}
 }
 catch{
  $('#field').innerHTML='<div class="noGL"><h2>My garden</h2><p>3D graphics could not start. You can still tend the beds below.</p>'+planters()+'</div>'
  return {stop(){},visit:bedMenu,plant(i,k){modal.close();if(tend(i,k))render()},water(i){this.plant(i)}}
 }
 const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.1,100)
 const parts=[],materials=new Map(),geos={box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,12,9),rock:new T.DodecahedronGeometry(1,0),pole:new T.CylinderGeometry(1,1,1,12),cone:new T.ConeGeometry(1,1,10)}
 function group(parent,x=0,y=0,z=0){
  let g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
 }
 const landscape=group(scene)
 function shape(parent,type,color,x,y,z,w,h,d,rot=0){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.92,flatShading:type==='rock'}))
  let m=new T.Mesh(geos[type],materials.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=rot
  m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 const ball=(p,...a)=>shape(p,'ball',...a),box=(p,...a)=>shape(p,'box',...a),rod=(p,...a)=>shape(p,'pole',...a),rock=(p,...a)=>shape(p,'rock',...a)
 let seed=83
 function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 const pick=a=>a[Math.floor(rnd()*a.length)]
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(0xfffbea,0xffddba,1.7)
 scene.add(hemi,sun);sun.position.set(-7,13,6);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.1,far:40})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.022;sun.shadow.bias=-.00025
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 function sky(){
  const i=db.sky
  scene.background=new T.Color([0xb6e6ff,0xffbd96,0x747abe][i]);scene.fog=new T.FogExp2(scene.background,.036)
  sun.color.set([0xfff2d3,0xffb27c,0xc2caff][i]);sun.intensity=[2.15,2.1,.97][i]
  hemi.color.set([0xe4f6ff,0xffdfc3,0xb2b6ff][i]);hemi.intensity=[1.69,1.4,1.25][i]
 }
 sky()
 const wood=0x996038,cream=0xffefcb,leaf=0x45824a
 box(landscape,0x92c962,0,-.12,0,110,.24,110).castShadow=false
 box(landscape,0xeec285,0,.008,0,2,.02,16)
 for(let z of [-4.55,-1.5,1.5,4.55])box(landscape,0xeec285,0,.015,z,9,.016,1)
 for(let i=0;i<150;i++){
  let z=rnd()*12-6,x=(rnd()-.5)*2
  rock(landscape,pick([0xf8d79f,0xdcae73]),x,.025,z,.04+rnd()*.09,.012,.06)
 }
 function tree(x,z,s){
  const g=group(landscape,x,0,z);g.scale.setScalar(s)
  rod(g,wood,0,1.15,0,.24,2.3,.24)
  for(let q of [-1,1])rod(g,wood,q*.33,1.65,0,.12,1.3,.12,-q*.65)
  for(let k=0;k<8;k++)rock(g,pick([0x569643,0x77af43,0x388051,0x91bd46]),Math.cos(k*2.4)*.85,2.35+k*.18,Math.sin(k*2.4)*.8,1.23,1.18,1.24)
  for(let k=0;k<(Math.hypot(x,z)<14?14:0);k++)ball(g,0xf05432,Math.sin(k*2.4)*1.7,2.05+rnd()*1.4,Math.cos(k*2.4)*1.7,.13,.15,.13)
 }
 for(let j=0;j<4;j++){
  let fence=group(landscape);fence.rotation.y=j*Math.PI/2
  for(let k=-12;k<=12;k++){
   if(!j&&Math.abs(k)<2)continue
   box(fence,cream,k*.55,.51,-6.7,.32,1.03,.13)
   shape(fence,'cone',cream,k*.55,1.12,-6.7,.22,.2,.13)
  }
  for(let y of [.34,.78])for(let s of [-1,1])box(fence,0xf5dba2,s*3.78,y,-6.75,j?7.6:5.95,.13,.12)
  for(let k=0;k<35;k++){
   let x=rnd()*13-6.5
   if(!j&&Math.abs(x)<1)continue
   rock(fence,pick([0x528f36,0x79aa3e,0x3b844c]),x,.23,-6.43,.55,.28+rnd()*.4,.45)
   for(let n=0;n<4;n++)ball(fence,pick([0xffbd24,0xff7a73,0xfffcdb,0xc297fa]),x+rnd()*.5-.25,.48+rnd()*.27,-6.12,.11,.1,.1)
  }
 }
 for(let s of [-1,1])for(let z of [-6,-1,5])tree(s*(9.4+rnd()),z,.9+rnd()*.37)
 for(let i=0;i<30;i++){
  let a=i*2.4
  tree(16*Math.sin(a),16*Math.cos(a),.85+rnd())
  rock(landscape,pick([0x82b783,0x6aafa0,0x609689]),32*Math.sin(a),-1,32*Math.cos(a),9,4+rnd()*8,9)
  ball(landscape,0xfffef5,24*Math.sin(a),8+rnd()*5,24*Math.cos(a),3.2,.83,1.8)
 }
 // Plaster cottage, timber framing, roof tiles and flower boxes.
 let home=group(landscape,0,0,-10)
 box(home,0xffe5ae,0,1.67,0,6,3.34,4)
 box(home,0x477e76,0,1,2.03,1.28,2,.12)
 ball(home,0xf9b333,.43,1,2.16,.09,.09,.09)
 for(let s of [-1,1]){
  let x=s*1.86
  box(home,wood,x,1.67,2.03,1.4,1.52,.13)
  for(let dx of [-.28,.28])for(let dy of [-.31,.31])box(home,0x9bdbdf,x+dx,1.67+dy,2.12,.49,.53,.08)
  box(home,wood,x,.92,2.28,1.58,.34,.41)
  for(let k=-3;k<4;k++){ball(home,leaf,x+k*.2,1.16,2.3,.16,.17,.18);ball(home,0xff7080,x+k*.2,1.34,2.3,.09,.1,.1)}
  box(home,wood,s*2.92,1.66,2,.15,3.3,.15)
  for(let k=0;k<9;k++){
   let tile=box(home,k%2?0xc95634:0xd6693d,0,4.89-k*.216,s*(.12+k*.29),6.74,.2,.46);tile.rotation.x=s*.64
  }
 }
 box(home,0xbb6240,2.2,4.73,0,.58,2,.6);box(home,cream,2.2,5.7,0,.74,.24,.76)
 for(let i=0;i<650;i++){
  let x=rnd()*12-6,z=rnd()*12-6
  if(Math.abs(x)<1.05||Math.abs(x)<4.5&&Math.abs(z-Math.round(z/3)*3)>1)continue
  shape(landscape,'cone',pick([0x629e45,0xb5d95d,0x82b149]),x,.08,z,.046,.18+rnd()*.18,.053,rnd()-.5)
  if(i%5===0)ball(landscape,pick([cream,0xffb522,0xff8981]),x,.22,z,.07,.064,.07)
 }
 const beds=plots.map(([x,z],i)=>{
  let bed=group(landscape,x,0,z)
  for(let s of [-1,1]){
   box(bed,0xb7723c,0,.17,s*.69,1.93,.34,.11)
   box(bed,0xcb884c,s*.92,.17,0,.12,.34,1.41)
   for(let q of [-1,1])box(bed,wood,q*.92,.21,s*.7,.15,.42,.15)
  }
  let soil=box(scene,0x915038,x,.19,z,1.8,.2,1.33)
  for(let j=-1;j<=1;j++)box(bed,0x703f2d,0,.293,j*.37,1.65,.02,.046)
  let mark=group(scene,x,.325,z)
  for(let r of [0,Math.PI/2])box(mark,cream,0,0,0,.49,.035,.11).rotation.y=r
  return {soil,mark,flowers:group(scene,x,.3,z)}
 })
 // Batch fixed scenery by geometry and tint with per-instance colors.
 landscape.updateMatrixWorld(true)
 for(let [name,g] of Object.entries(geos)){
  const list=[];landscape.traverse(m=>{if(m.geometry===g)list.push(m)})
  const mat=new T.MeshStandardMaterial({roughness:1,flatShading:name==='rock'})
  const batch=new T.InstancedMesh(g,mat,list.length)
  list.forEach((m,i)=>{batch.setMatrixAt(i,m.matrixWorld);batch.setColorAt(i,m.material.color)})
  batch.castShadow=batch.receiveShadow=true;scene.add(batch);parts.push(batch)
 }
 scene.remove(landscape);landscape.clear()
 function grow(i){
  let {soil,mark,flowers}=beds[i],b=db.beds[i]
  flowers.clear();mark.visible=!b
  soil.material=materials.get(0x915038)
  if(!b)return
  if(b.last===today()){
   if(!materials.has(0x58332b))materials.set(0x58332b,new T.MeshStandardMaterial({color:0x58332b}))
   soil.material=materials.get(0x58332b)
  }
  let k=b.kind,h=.46+.19*b.drinks+Math.min(.35,Math.max(0,total()-levels[k])*.007)+(k===3?.32:0)
  for(let j=-1;j<=1;j++){
   let f=group(flowers,j*.48,0,j===0?-.17:.16)
   f.scale.setScalar(j===0?1:.78)
   rod(f,leaf,0,h/2,0,.035,h,.035)
   for(let s of [-1,1])ball(f,s===1?0x499346:0x70b741,s*.13,h*(.48+s*.11),0,.19,.07,.09,s*.56)
   let head=group(f,0,h,0);head.rotation.x=-.69;head.rotation.y=j*.55
   head.scale.setScalar(.58+b.drinks*.14)
   if(k===2){
    for(let n=0;n<12;n++)ball(f,0xa674cf,.058*Math.sin(n*2.4),h-.14+n*.04,.058*Math.cos(n*2.4),.08,.1,.08)
   }else{
    let count=[10,6,0,13,8][k]
    for(let n=0;n<count;n++){
     let a=n*2*Math.PI/count
     ball(head,petals[k],Math.sin(a)*.16,Math.cos(a)*.16,0,k===0||k===3?.073:.13,.17,.077,-a)
    }
    ball(head,[0xffb300,0x462f33,0xffcc55,0x7e4025,0xffbc49][k],0,0,.065,.134,.134,.09)
   }
  }
 }
 beds.forEach((_,i)=>grow(i))
 // Articulated gardener, facing local +Z.
 const player=group(scene,0,0,4.6),torso=group(player,0,.61,0),legs=[],arms=[]
 if(renderer.software){
  const shadow=ball(scene,0xb98e57,0,.038,0,.45,.012,.26)
  player.add(shadow)
 }
 const jeans=0x246173,skin=0xd78b5f,hair=0x4c2e26,shirt=0xffb336,straw=0xf9c973
 player.rotation.y=Math.PI
 ball(torso,shirt,0,.32,0,.303,.385,.211)
 ball(torso,jeans,0,.11,0,.315,.24,.226)
 box(torso,jeans,0,.29,.187,.37,.245,.061)
 for(let s of [-1,1]){
  let leg=group(player,s*.144,.59,0);legs.push(leg)
  rod(leg,jeans,0,-.215,0,.125,.44,.125)
  rod(leg,0x874835,0,-.394,0,.133,.21,.135)
  ball(leg,0x603426,0,-.48,.045,.14,.116,.194)
  let arm=group(torso,s*.312,.49,0);arms.push(arm)
  arm.rotation.z=s*.15
  ball(arm,shirt,0,-.125,0,.115,.2,.117)
  rod(arm,skin,0,-.325,0,.078,.22,.08)
  ball(arm,skin,0,-.44,0,.097,.11,.097)
  box(torso,jeans,s*.141,.478,.164,.081,.28,.055).rotation.x=-.24
  ball(torso,straw,s*.14,.39,.224,.032,.032,.02)
 }
 box(torso,0xb86034,0,.334,-.218,.416,.437,.218)
 box(torso,0xe3974d,0,.442,-.333,.442,.19,.056)
 box(torso,straw,0,.36,-.368,.075,.119,.04)
 let head=group(torso,0,.91,0)
 ball(head,hair,0,.02,-.075,.377,.402,.339)
 ball(head,skin,0,0,.052,.359,.357,.338)
 for(let s of [-1,1]){
  ball(head,hair,s*.31,.058,.08,.07,.161,.117)
  ball(head,hair,s*.129,.012,.367,.033,.055,.024)
  ball(head,0xe87a5a,s*.2,-.064,.325,.057,.026,.028)
  ball(head,skin,s*.36,-.047,.012,.065,.077,.063)
 }
 ball(head,skin,0,-.054,.39,.049,.036,.035)
 rod(head,straw,0,.216,0,.58,.069,.559)
 ball(head,straw,0,.32,0,.391,.26,.378)
 rod(head,0xc95439,0,.304,0,.398,.09,.381)
 for(let k=0;k<5;k++)ball(head,cream,.316+.064*Math.sin(k*1.257),.32+.064*Math.cos(k*1.257),-.262,.048,.05,.05)
 ball(head,shirt,.316,.32,-.29,.05,.05,.05)
 const can=group(player,.29,.79,.56)
 rod(can,0x229a9d,0,0,0,.187,.31,.187)
 rod(can,0x80d7ca,0,.15,0,.199,.037,.199)
 rod(can,0x117d82,0,.296,0,.035,.37,.035,Math.PI/2)
 for(let s of [-1,1])rod(can,0x117d82,s*.15,.223,0,.03,.164,.03)
 rod(can,0x59bebe,0,.055,.3,.051,.46,.051).rotation.x=.98
 ball(can,0x306c73,0,.193,.5,.096,.082,.06)
 can.visible=false
 const drops=Array.from({length:23},()=>ball(scene,0x76e1ff,0,0,0,.028,.049,.028))
 const halo=group(scene)
 for(let s of [-1,1]){
  box(halo,0xffe379,s*1,.36,0,.047,.04,1.6)
  box(halo,0xffe379,0,.36,s*.8,2,.04,.047)
 }
 const seedling=ball(scene,0x9e5427,0,0,0,.07,.1,.07)
 seedling.visible=false
 const ring=rod(scene,0xfff5bd,0,.045,0,.21,.035,.21)
 ring.visible=halo.visible=false
 const keys=new Set(),v=player.position,stick=$('#stick'),button=$('#do'),field=$('#field')
 let yaw=0,pitch=.365,path=[],goal=-1,near=-1,joyX=0,joyY=0,drag,phase=0,action=null,frame,prev=0,stopped=false,stickId=null
 const events=new AbortController()
 function listen(o,n,fn){o.addEventListener(n,fn,{signal:events.signal})}
 let lastDate=today(),lastView=""
 function hint(){
  const b=db.beds[near]
  button.textContent=action?(action.water?'Watering…':action.clearing?'Clearing…':'Planting…'):goal>=0?'Walking…':near<0?'Find a bed':!b?'Plant here':b.last===today()?'View '+plants[b.kind]:'Water '+plants[b.kind]
  button.disabled=!!action
  halo.visible=near>=0
  if(near>=0)halo.position.set(plots[near][0],0,plots[near][1])
 }
 function visit(i){
  if(action)return
  const [x,z]=plots[i]
  if(Math.hypot(v.x-x,v.z-z)<1.75){arrive(i);return}
  let side=v.x*Math.sign(x)>Math.abs(x)?1:-1
  path=route(v.x,v.z,x+side*Math.sign(x)*1.5,z);goal=i;ring.visible=false;hint()
 }
 function faceBed(i){player.rotation.y=Math.atan2(plots[i][0]-v.x,plots[i][1]-v.z)}
 function arrive(i){
  goal=-1;path=[];near=i;faceBed(i);hint();bedMenu(i)
 }
 function interact(){
  if(action||modal.open)return
  if(near>=0){arrive(near);return}
  let best=0,dist=Infinity
  plots.forEach(([x,z],i)=>{let d=Math.hypot(x-v.x,z-v.z)+(db.beds[i]?5:0);if(d<dist){best=i;dist=d}})
  visit(best)
 }
 function work(i,k){
  modal.close()
  if(action||Math.hypot(v.x-plots[i][0],v.z-plots[i][1])>1.85||!tend(i,k))return
  faceBed(i);action={i,water:k===undefined,time:0,clearing:k===null};path=[];goal=-1;hint()
 }
 listen(window,'keydown',e=>{
  if(e.key==='Escape'&&!modal.open)$('.world').classList.remove('expanded')
  if(modal.open||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.code==='Space'&&(e.target.tagName!=='BUTTON'||keys.size||e.target===button)){e.preventDefault();if(!e.repeat)interact()}
  if(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault();keys.add(e.code)
  }
 })
 listen(window,'keyup',e=>keys.delete(e.code))
 function center(){joyX=joyY=0;stickId=null;stick.firstElementChild.style.transform=''}
 listen(window,'blur',()=>{keys.clear();center();drag=null})
 listen(modal,'close',()=>{keys.clear();button.blur()})
 function steer(e){
  if(stickId!==e.pointerId)return
  let r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.max(29,Math.hypot(dx,dy))
  joyX=dx/l;joyY=dy/l;stick.firstElementChild.style.transform='translate('+joyX*29+'px,'+joyY*29+'px)'
 }
 listen(stick,'pointerdown',e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);steer(e)})
 listen(stick,'pointermove',steer);listen(stick,'lostpointercapture',center)
 listen(canvas,'pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,pitch};canvas.focus({preventScroll:true})})
 listen(canvas,'pointermove',e=>{
  if(!drag)return
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(dx,dy)>5)drag.moved=true
  if(drag.moved){yaw=drag.yaw-dx*.008;pitch=Math.max(.18,Math.min(.93,drag.pitch+dy*.006))}
 })
 listen(canvas,'pointercancel',()=>drag=null)
 listen(canvas,'pointerup',e=>{
  const tap=drag&&!drag.moved;drag=null
  if(!tap||action)return
  let r=canvas.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-(e.clientY-r.top)*2/r.height),cam)
  let hit=ray.intersectObjects(beds.flatMap(b=>[b.flowers,b.mark,b.soil]),true)[0]
  if(hit){
   let obj=hit.object;while(obj.parent!==scene)obj=obj.parent
   let i=beds.findIndex(b=>[b.flowers,b.mark,b.soil].includes(obj))
   if(i>=0)return visit(i)
  }
  let p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
  if(!p)return
  let bed=plots.findIndex(([x,z])=>Math.abs(p.x-x)<1.08&&Math.abs(p.z-z)<.94)
  if(bed>=0)return visit(bed)
  goal=-1;path=route(v.x,v.z,p.x,p.z);hint()
  if(path.length){let [x,z]=path[path.length-1];ring.position.set(x,.051,z);ring.visible=true}
 })
 function resize(){
  const w=field.clientWidth,h=field.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6))
  renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<640?61:49;cam.updateProjectionMatrix()
 }
 const observer=new ResizeObserver(resize);observer.observe(field);resize()
 function tick(now){
  if(stopped)return
  if(renderer.software&&now&&now-prev<33){frame=requestAnimationFrame(tick);return}
  const dt=Math.min(.08,(now-prev)*.001);prev=now
  if(!action&&now%1000<60&&lastDate!==today()){lastDate=today();beds.forEach((_,i)=>grow(i));refreshBeds();hint()}
  const held=(...names)=>Number(names.some(k=>keys.has(k)))
  if(modal.open){keys.clear();center();frame=requestAnimationFrame(tick);return}
  yaw+=(held('KeyQ')-held('KeyE'))*dt*2
  let ax=held('ArrowRight','KeyD')-held('ArrowLeft','KeyA')+joyX,az=held('ArrowDown','KeyS')-held('ArrowUp','KeyW')+joyY
  const sn=Math.sin(yaw),cs=Math.cos(yaw),speed=dt*3.55
  let dx=cs*ax+sn*az,dz=cs*az-sn*ax,len=Math.hypot(dx,dz),moving=false
  if(!action&&!modal.open){
   if(len>.12){path=[];if(goal>=0){goal=-1;hint()}ring.visible=false;dx*=speed/Math.max(1,len);dz*=speed/Math.max(1,len)}
   else if(path.length){
    dx=path[0][0]-v.x;dz=path[0][1]-v.z;len=Math.hypot(dx,dz)
    if(len<=speed)path.shift()
    else{dx*=speed/len;dz*=speed/len}
   }else dx=dz=0
   if(Math.hypot(dx,dz)>.0001){
    let ox=v.x,oz=v.z
    if(openGround(v.x+dx,v.z))v.x+=dx
    if(openGround(v.x,v.z+dz))v.z+=dz
    moving=ox!==v.x||oz!==v.z
    if(moving)player.rotation.y=Math.atan2(dx,dz)
   }
   if(!path.length){
    ring.visible=false
    if(goal>=0)arrive(goal)
   }
   let n=-1,d=1.8
   plots.forEach(([x,z],i)=>{let l=Math.hypot(v.x-x,v.z-z);if(l<d){n=i;d=l}})
   if(n!==near){near=n;hint()}
  }
  if(moving)phase+=dt*11
  const swing=moving?Math.sin(phase):0
  legs[0].rotation.x=swing*.61;legs[1].rotation.x=-swing*.61
  torso.position.y=.61+Math.abs(swing)*.055+.009*Math.sin(now*.003)
  torso.rotation.x=0
  arms[0].rotation.x=-swing*.55;arms[1].rotation.x=swing*.55
  can.visible=seedling.visible=false;drops.forEach(d=>d.visible=false)
  if(action){
   const {water,i,clearing}=action
   action.time+=dt
   let t=Math.min(1,action.time/(water?1.65:.95)),bend=Math.sin(t*Math.PI)
   torso.rotation.x=bend*(water?.36:.98)
   torso.position.y-=bend*(water?.08:.18)
   arms[1].rotation.x=-bend*1.5;arms[0].rotation.x=-bend*.94
   if(water){
    can.visible=true;can.rotation.x=.3+.69*bend
    let source=can.localToWorld(new T.Vector3(0,.19,.5)),[x,z]=plots[i]
    drops.forEach((d,j)=>{
     let u=(action.time*2+j/drops.length)%1
     d.visible=t>.15&&t<.94
     d.position.set(source.x+(x-source.x+.35*Math.sin(j*7))*u,source.y+u*.3-(source.y+.01)*u*u,source.z+(z-source.z+.26*Math.cos(j*3))*u)
    })
   }
   if(!water&&!clearing&&t<.52){
    const [x,z]=plots[i],u=Math.min(1,t/.52)
    seedling.visible=true
    seedling.position.set(v.x+(x-v.x)*u,1.06+.44*u-1.2*u*u,v.z+(z-v.z)*u)
   }
   if(t>.51&&!action.changed){grow(i);action.changed=true}
   if(action.changed&&!clearing)beds[i].flowers.scale.setScalar(.65+.35*(t-.5)*2)
   if(t===1){
    action=null;refreshBeds();hint()
    toast(clearing?'Bed cleared':plants[db.beds[i].kind]+(water?' watered · Come back tomorrow':' planted'))
   }
  }
  // Raise the camera near boundaries so foliage and the cottage cannot obscure the player.
  let distance=cam.aspect<1?7.35:6.45
  let back=Math.min(distance*Math.cos(pitch),(7.4-v.x*Math.sign(sn))/(Math.abs(sn)||.001),((cs>0?12:6.7)-v.z*Math.sign(cs))/(Math.abs(cs)||.001))
  cam.position.set(v.x+sn*back,1+Math.sqrt(distance*distance-back*back),v.z+cs*back)
  cam.lookAt(v.x-sn*1.25,1.08,v.z-cs*1.25)
  if(renderer.software){
   // Idle frames do not need to be rasterized again on the CPU.
   const view=[v.x,v.z,player.rotation.y,pitch,yaw,cam.aspect,field.clientWidth,db.sky,near,lastDate].join(',')
   if(view!==lastView||action||moving)renderer.render(scene,cam)
   lastView=action||moving?'':view
  }else renderer.render(scene,cam)
  frame=requestAnimationFrame(tick)
 }
 function stop(){
  stopped=true;cancelAnimationFrame(frame);observer.disconnect();events.abort()
  parts.forEach(m=>{m.dispose();m.material.dispose()})
  Object.values(geos).forEach(g=>g.dispose());materials.forEach(m=>m.dispose())
  sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss()
 }
 canvas.tabIndex=0;canvas.focus({preventScroll:true});hint();tick(0)
 return {stop,visit,turn:s=>yaw+=s*Math.PI/4,act:interact,sky,water:i=>work(i),plant:work}
}
