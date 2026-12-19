const fs=require('node:fs'),crypto=require('node:crypto')
const page=fs.readFileSync('dist/index.html','utf8').replace(/(href|src)="([\w.-]+\.(?:js|css))(?:\?v=\w+)?"/g,(_,key,name)=>{
 const hash=crypto.createHash('sha256').update(fs.readFileSync('dist/'+name)).digest('hex').slice(0,12)
 return key+'="'+name+'?v='+hash+'"'
})
fs.writeFileSync('dist/index.html',page)
fs.mkdirSync('dist/garden-3d',{recursive:true})
fs.writeFileSync('dist/garden-3d/index.html',page.replace('Daily journal','3D Garden'))
