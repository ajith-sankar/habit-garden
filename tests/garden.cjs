// Exercise scene construction, projection and game loop without a GPU.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const Three=require('../dist/three.min.js'),lucide=require('../dist/icons.js')
const data={}
const src=['landscape','software','garden','app'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n')
function session(support=true){
 let nodes={},frame,ms=0
 const stage={}
 class Renderer {
  constructor(){if(!support)throw Error('No WebGL')}
  shadowMap={}
  setSize(){} setPixelRatio(){} dispose(){} forceContextLoss(){}
  render(scene,cam){scene.updateMatrixWorld();cam.updateMatrixWorld();stage.scene=scene;stage.cam=cam}
 }
 class Element {
  firstElementChild={style:{}}
  clientWidth=support?1100:756
  clientHeight=support?590:480
  getContext(){return {
   createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
   putImageData:frame=>stage.pixels=frame.data
  }}
  addEventListener(n,cb){this["on"+n]=cb}
  close(){this.open=false}
  showModal(){this.open=true}
  focus(){} blur(){}
  querySelector(){return this}
 }
 const ctx=vm.createContext({window:new Element(),THREE:{...Three,WebGLRenderer:Renderer},stage,assert,AbortController,
  ResizeObserver:class{observe(){}disconnect(){}},requestAnimationFrame(fn){frame=fn},cancelAnimationFrame(){frame=null},
  run(count){for(let i=0;i<count;i++)frame(ms+=16.67)},
  localStorage:{getItem:k=>data[k],setItem:(k,v)=>data[k]=v},
  document:{querySelector:s=>nodes[s]??=new Element()},lucide:{createIcons(){
   for(let el of Object.values(nodes))for(let m of (el.innerHTML||'').matchAll(/data-lucide="([^"]+)"/g))assert(lucide[m[1].split('-').map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join('')],m[1])
  }},setTimeout(){},clearTimeout(){},setInterval(){},console})
 ctx.window.scrollTo=()=>{}
 if(!support)ctx.window.location={pathname:'/garden-3d/'}
 vm.runInContext(src,ctx)
 return code=>vm.runInContext(code,ctx)
}
const test=session()
test(`
writeNote('എന്റെ ദിവസം');mood(3);toggle(1);toggle(2);assert.equal(total(),10)
go(1);assert.equal(db.beds[0].kind,0)
assert(stage.scene.children.some(x=>x.isInstancedMesh))
const project=(x,y,z)=>new THREE.Vector3(x,y,z).project(stage.cam)
for(let [x,z] of plots){let p=project(x,.3,z);assert(Math.abs(p.x)<1&&Math.abs(p.y)<1)}
assert(project(0,5,-10).y<1&&project(0,0,4.6).y>-.85)
const zStart=stage.cam.position.z
window.onkeydown({code:'KeyW',preventDefault(){}})
run(40);window.onkeyup({code:'KeyW'});assert(stage.cam.position.z<zStart-1)
window.onkeydown({code:'KeyS',preventDefault(){}})
run(40);window.onkeyup({code:'KeyS'})
for(let i of [1,4,2,3,5,0]){
 gardenSession.visit(i);run(350);assert(modal.open,'arrive '+i)
 assert(modal.innerHTML.includes(i?'Plant in bed '+(i+1):'Daisy'))
 if(i){
  gardenSession.plant(i,1);run(80);assert.equal(db.beds[i].kind,1)
  gardenSession.visit(i)
 }
 gardenSession.water(i);run(108)
 assert.equal(db.beds[i].drinks,1);assert.equal(tend(i),false)
}
changeSky();gardenSession.turn(1);run(3)
go(0);assert.equal(day().note,'എന്റെ ദിവസം')
`)
session()(`
assert.equal(db.sky,1);assert.equal(db.beds.length,6);assert(db.beds.every(b=>b.last===today()))
assert(!tend(0,4));assert(tend(0,null));assert(!tend(0,4));assert(tend(0,0))
assert.equal(total(),10);assert.equal(day().note,'എന്റെ ദിവസം')
go(1);go(2);moveMonth(-1);go(0)
`)
const soft=session(false)
if(process.argv[2])fs.writeFileSync(process.argv[2],soft("stage.pixels"))
soft(`
assert.equal(page,1)
assert(stage.pixels?.length===756*480*4)
assert(new Set(stage.pixels).size>80)
const first=stage.pixels.slice()
gardenSession.turn(1);run(3)
assert(stage.pixels.some((p,i)=>p!==first[i]))
assert(tend(0))
assert.equal(db.beds[0].last,today())
go(0);assert.equal(day().note,'എന്റെ ദിവസം')
`)
console.log('Garden checks passed')
