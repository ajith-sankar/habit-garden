// Depth-buffered fallback for embedded browsers without a GPU context.
// Uses the same meshes, perspective camera, animations and hit tests as WebGL.
function softwareGarden(canvas){
 const T=THREE,ctx=canvas.getContext('2d',{alpha:false})
 if(!ctx)throw Error('Canvas unavailable')
 let w,h,frame,depth,fx,fy,sky,sunlight,ambient
 const view=new T.Matrix4(),world=new T.Matrix4(),local=new T.Matrix4()
 const color=new T.Color(),normal=new T.Vector3(),light=new T.Vector3()
 const smallBall=new T.SphereGeometry(1,7,5)
 const storage=new Map()
 function setSize(width,height){
  let ratio=Math.min(1,Math.sqrt(400000/(width*height)))
  w=canvas.width=Math.round(width*ratio);h=canvas.height=Math.round(height*ratio)
  frame=ctx.createImageData(w,h);depth=new Float32Array(w*h)
 }
 function vertex(){return {x:0,y:0,z:0,s:0,t:0,q:0}}
 function project(v){
  v.q=1/v.z;v.s=w*.5+fx*v.x*v.q;v.t=h*.5-fy*v.y*v.q
 }
 function draw(a,b,c){
  const ux=b.s-a.s,uy=b.t-a.t,vx=c.s-a.s,vy=c.t-a.t
  const area=ux*vy-uy*vx
  if(area>=-.001)return
  const left=Math.max(0,Math.ceil(Math.min(a.s,b.s,c.s))),right=Math.min(w-1,Math.floor(Math.max(a.s,b.s,c.s)))
  const top=Math.max(0,Math.ceil(Math.min(a.t,b.t,c.t))),bottom=Math.min(h-1,Math.floor(Math.max(a.t,b.t,c.t)))
  if(left>right||top>bottom)return
  let x=b.x-a.x,y=b.y-a.y,z=a.z-b.z,X=c.x-a.x,Y=c.y-a.y,Z=a.z-c.z
  normal.set(y*Z-z*Y,z*X-x*Z,x*Y-y*X).normalize()
  const lum=ambient+Math.max(0,normal.dot(light))*sunlight
  const fog=Math.min(.92,1-Math.exp(-.00095*((a.z+b.z+c.z)/3)**2))
  const factor=lum*(1-fog)
  const r=color.r*factor+sky.r*fog,g=color.g*factor+sky.g*fog,blue=color.b*factor+sky.b*fog
  const ru=vy/area,rv=-uy/area,dq=b.q-a.q,eq=c.q-a.q,buf=frame.data
  for(let row=top;row<=bottom;row++){
   let u=((left-a.s)*vy-(row-a.t)*vx)/area,v=(ux*(row-a.t)-uy*(left-a.s))/area
   let p=row*w+left
   for(let j=left;j<=right;j++,p++,u+=ru,v+=rv){
    if(u<-.00001||v<-.00001||u+v>1.00001)continue
    let q=a.q+dq*u+eq*v
    if(q<=depth[p])continue
    depth[p]=q;const i=p*4;buf[i]=r;buf[i+1]=g;buf[i+2]=blue
   }
  }
 }
 function cut(a,b){
  const u=(.1-a.z)/(b.z-a.z),v={x:a.x+u*(b.x-a.x),y:a.y+u*(b.y-a.y),z:.1}
  project(v);return v
 }
 function triangle(a,b,c){
  if(a.z>=.1&&b.z>=.1&&c.z>=.1)return draw(a,b,c)
  if(a.z<.1&&b.z<.1&&c.z<.1)return
  const list=[]
  let prev=c
  for(let p of [a,b,c]){
   if((prev.z<.1)!==(p.z<.1))list.push(cut(prev,p))
   if(p.z>=.1)list.push(p)
   prev=p
  }
  draw(list[0],list[1],list[2]);if(list.length===4)draw(list[0],list[2],list[3])
 }
 function mesh(geo,matrix){
  view.multiplyMatrices(camera.matrixWorldInverse,matrix)
  const m=view.elements,z=-m[14]
  const radius=Math.hypot(m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10])
  if(z+radius<.1||Math.abs(m[12])-radius>(z+radius)*w/(2*fx)||Math.abs(m[13])-radius>(z+radius)*h/(2*fy))return
  if(geo.type==='SphereGeometry')geo=smallBall
  const pos=geo.attributes.position,indices=geo.index?.array
  if(!storage.has(geo))storage.set(geo,Array.from({length:pos.count},vertex))
  const points=storage.get(geo)
  for(let i=0;i<points.length;i++){
   const v=points[i],x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   v.x=m[0]*x+m[4]*y+m[8]*z+m[12]
   v.y=m[1]*x+m[5]*y+m[9]*z+m[13]
   v.z=-(m[2]*x+m[6]*y+m[10]*z+m[14])
   if(v.z>=.1)project(v)
  }
  color.convertLinearToSRGB().multiplyScalar(255)
  if(indices)for(let i=0;i<indices.length;i+=3)triangle(points[indices[i]],points[indices[i+1]],points[indices[i+2]])
  else for(let i=0;i<points.length;i+=3)triangle(points[i],points[i+1],points[i+2])
 }
 let camera
 function render(scene,cam){
  camera=cam;scene.updateMatrixWorld();cam.updateMatrixWorld()
  fx=w*.5*cam.projectionMatrix.elements[0];fy=h*.5*cam.projectionMatrix.elements[5]
  sky=scene.background.clone().convertLinearToSRGB().multiplyScalar(255)
  const sun=scene.children.find(m=>m.isDirectionalLight)
  light.copy(sun.position).transformDirection(cam.matrixWorldInverse)
  sunlight=sun.intensity*.205;ambient=.41+sunlight*.56
  depth.fill(0)
  const buf=frame.data
  for(let i=0;i<buf.length;i+=4){buf[i]=sky.r;buf[i+1]=sky.g;buf[i+2]=sky.b;buf[i+3]=255}
  scene.traverseVisible(m=>{
   if(!m.isMesh)return
   if(m.isInstancedMesh){
    for(let j=0;j<m.count;j++){
     m.getMatrixAt(j,local);m.getColorAt(j,color)
     mesh(m.geometry,world.multiplyMatrices(m.matrixWorld,local))
    }
   }else{color.copy(m.material.color);mesh(m.geometry,m.matrixWorld)}
  })
  ctx.putImageData(frame,0,0)
 }
 return {software:true,shadowMap:{},setPixelRatio(){},setSize,render,forceContextLoss(){},dispose(){smallBall.dispose();storage.clear()}}
}
