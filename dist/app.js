const $=s=>document.querySelector(s),modal=$('dialog'),icon=n=>'<i data-lucide="'+n+'"></i>',esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const seedIcon='<svg class="seed" viewBox="0 0 24 24"><path fill="#efa92f" stroke="#af691c" stroke-width="1.6" d="M19 3C20 10 21 18 13 21C4 24 1 14 7 9Q10 6 19 3Z"/><path stroke="#fff0a2" stroke-width="2" fill="none" stroke-linecap="round" d="M7 16Q7 12 14 9"/></svg>'
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'),today=()=>dateKey(new Date()),date=s=>new Date(s+'T12:00:00'),shift=(s,n)=>{let d=date(s);d.setDate(d.getDate()+n);return dateKey(d)}
const types=['droplets','book-open','footprints','lotus','smartphone','sun','heart','pencil','dumbbell','moon'].map(x=>x==='lotus'?'flower-2':x)
const colors=['#e3f3ff #337dc0','#f1e9ff #8b5ac2','#e5f5de #438950','#ffede0 #e97945','#ffe7ef #c25779']
const plants=['Daisy','Poppy','Lavender','Sunflower','Rose'],petals=['#fff','#ff512b','#b486fc','#ffee24','#ff739e'],levels=[0,10,25,50,100]
let db=JSON.parse(localStorage.getItem('garden-v1')||'null')||{habits:['Drink water','Read for 20 minutes','Go for a walk','Meditate for 5 minutes','Limit Instagram scrolling'].map((name,i)=>({name,id:i,type:i})),days:{},garden:[0],sky:0}
let page=0,key=today(),month=key.slice(0,7),timer
function save(){try{localStorage.setItem('garden-v1',JSON.stringify(db));return true}catch{toast('Storage unavailable. Export a backup in Settings.');return false}}
const empty=()=>({done:[],logs:[],note:'',mood:-1}),day=()=>db.days[key]??=empty(),points=d=>d?d.done.length*5+d.logs.reduce((n,l)=>n+l.value,0):0,total=()=>Object.values(db.days).reduce((n,d)=>n+points(d),0)
function streak(){let k=today(),n=0;if(!db.days[k]?.done.length)k=shift(k,-1);while(db.days[k]?.done.length){n++;k=shift(k,-1)}return n}
function toast(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',2400)}
function go(p,k=today()){page=p;key=k;if(p===2)month=k.slice(0,7);render();window.scrollTo(0,0)}
function render(){
let t=total(),h=new Date().getHours(),past=key!==today()
$('nav').innerHTML=['Today','My garden','Progress'].map((n,i)=>'<button onclick="go('+i+')" class="'+(page===i?'on':'')+'">'+icon(['calendar-days','sprout','chart-no-axes-column'][i])+n+'</button>').join('')
$('#wallet').innerHTML=seedIcon+t+' seeds'
let title=['Good '+(h<12?'morning':h<17?'afternoon':'evening')+'!','My garden','My progress'][page]
$('main').innerHTML='<div class="hero"><canvas aria-label="Pixel art cottage and flower garden"></canvas><div class="row date">'+icon('calendar-days')+date(key).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})+'</div><h1>'+(!page&&past?'Daily journal':title)+'</h1><div class="stats"><span>'+icon('flame')+streak()+' day streak</span><span>'+seedIcon+points(db.days[key])+' seeds '+(past?'earned':'today')+'</span></div></div><div class="grid">'+[journal,garden,progress][page]()+'</div>'
paint($('canvas'),db.garden.filter(i=>levels[i]<=t).map(i=>petals[i]),Math.floor(t/5),db.sky)
lucide.createIcons()
}
const moods=['Rough','Low','Okay','Good','Great']
function face(i){
let eyes=i===4?'<path d="M13 21q4 -7 8 0m8 0q4 -7 8 0"/>':'<path stroke-width="4" d="M16 20v2m18 -2v2"/>'
return '<svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="24" fill="'+['#ffaaaa','#ffc18d','#ffe18a','#bce18b','#79d4a0'][i]+'"/><g stroke="#3f402f" fill="none" stroke-linecap="round" stroke-width="2.6">'+eyes+'<path d="'+['M16 35Q25 24 34 35','M19 33q6 -5 12 0','M19 31h12','M17 30q8 10 16 0','M15 29Q25 44 35 29Z'][i]+'"/></g></svg>'
}
const visible=()=>db.habits.filter(h=>(!h.start||h.start<=key)&&(!h.end||h.end>key||day().done.includes(h.id)))
function tile(i){let [bg,fg]=colors[i%5].split(' ');return '<span class="tile" style="background:'+bg+';color:'+fg+'">'+icon(types[i])+'</span>'}
function journal(){
let d=day(),hs=visible(),n=d.done.length,p=hs.length?Math.round(n/hs.length*100):0,past=key!==today()
return '<section><div class="between"><h2>'+icon('sprout')+(past?'Habits':'Today’s habits')+'</h2>'+(past?'<button class="soft" onclick="go(2,key)">Calendar</button>':'<button class="soft" onclick="edit()">'+icon('plus')+'Add habit</button>')+'</div><div class="between muted" style="margin-top:21px"><span>'+n+' of '+hs.length+' completed</span><strong>'+p+'%</strong></div><div class="meter"><div style="width:'+p+'%"></div></div>'+
hs.map(h=>{let done=d.done.includes(h.id);return '<div class="habit '+(done?'done':'')+'"><button aria-label="Edit '+esc(h.name)+'" onclick="edit('+h.id+')">'+tile(h.type)+'<strong>'+esc(h.name)+'</strong></button><span class="reward">+5 '+seedIcon+'</span><button aria-label="Complete '+esc(h.name)+'" aria-pressed="'+done+'" class="check" onclick="toggle('+h.id+')">'+(done?icon('check'):'')+'</button></div>'}).join('')+'</section>'+
'<section><div class="between"><h2>'+icon('notebook-pen')+'Daily reflection</h2><small id="saved">'+(d.note?icon('check')+' Saved':'')+'</small></div><div class="label" style="margin-top:23px">How are you feeling?</div><div class="moods">'+moods.map((m,i)=>'<button aria-pressed="'+(d.mood===i)+'" onclick="mood('+i+')">'+face(i)+m+'</button>').join('')+'</div><label for="note">What did you do today?</label><textarea id="note" oninput="writeNote(this.value)" placeholder="Write about your day, little wins, or anything on your mind…">'+esc(d.note)+'</textarea>'+
d.logs.map((l,i)=>'<div class="row log"><span>'+esc(l.name)+(l.minutes?' · '+l.minutes+' min':'')+'</span><small>+'+l.value+' seeds</small><button aria-label="Edit activity" onclick="activity('+i+')">'+icon('pencil')+'</button></div>').join('')+
'<div class="between"><button class="soft" onclick="activity()">'+icon('plus')+'Log activity</button><button class="primary" onclick="reflect()">'+icon('check')+'Save reflection</button></div></section>'
}
function writeNote(v){day().note=v;$('#saved').textContent=save()?'Saved':'Unsaved'}
function reflect(){if(save())toast('Reflection saved · '+points(day())+' seeds earned')}
function mood(i){day().mood=day().mood===i?-1:i;update()}
function update(msg){let ok=save();modal.close();render();if(msg&&ok)toast(msg)}
function toggle(id){let d=day(),i=d.done.indexOf(id),old=total();if(i<0)d.done.push(id);else d.done.splice(i,1);let grow=levels.findIndex(v=>v>old&&v<=total());update(i<0?'+5 seeds'+(grow>=0?' · '+plants[grow]+' unlocked!':''):'Completion undone')}
function show(title,body,action){
modal.innerHTML='<div class="between"><h2>'+title+'</h2><button aria-label="Close" onclick="modal.close()">'+icon('x')+'</button></div><form>'+body+'</form>'
modal.querySelector('form').onsubmit=e=>{e.preventDefault();action?.()};lucide.createIcons();modal.showModal()
}
function edit(id){
let h=db.habits.find(h=>h.id===id)
show(h?'Edit habit':'New daily habit','<label for="name">Habit name</label><input id="name" required pattern=".*\\S.*" maxlength="70" placeholder="e.g. Call a friend" value="'+esc(h?.name||'')+'"><label for="type">Icon</label><select id="type">'+['Water','Book','Steps','Flower','Phone','Sun','Heart','Pencil','Weights','Moon'].map((n,i)=>'<option value="'+i+'" '+(h?.type===i?'selected':'')+'>'+n+'</option>').join('')+'</select><p class="muted">Earn 5 seeds each day you complete this habit.</p><div class="actions"><button class="primary">Save habit</button>'+(h&&!h.end?'<button type="button" class="danger" onclick="archive('+id+')">Remove habit</button>':'')+'</div>',()=>{
let data={name:$('#name').value.trim(),type:+$('#type').value};if(h)Object.assign(h,data);else db.habits.push({...data,id:Date.now(),start:today()});update()})
}
function archive(id){let h=db.habits.find(h=>h.id===id);h.end=today();let d=db.days[today()];if(d)d.done=d.done.filter(i=>i!==id);update('Removed from today onward')}
function activity(i){
let l=day().logs[i]
show(l?'Edit activity':'Log activity','<label for="name">What did you do?</label><input id="name" required pattern=".*\\S.*" maxlength="120" value="'+esc(l?.name||'')+'" placeholder="e.g. Scrolled Instagram"><label for="minutes">Minutes (optional)</label><input id="minutes" type="number" min="1" max="1440" value="'+(l?.minutes||'')+'"><label for="value">How many seeds would you give yourself?</label><select id="value">'+[0,1,2,3,4,5].map(n=>'<option value="'+n+'" '+(l?.value===n?'selected':'')+'>'+n+(n?' seeds':' · Just log it')+'</option>').join('')+'</select><div class="actions"><button class="primary">Save activity</button>'+(l?'<button class="danger" type="button" onclick="day().logs.splice('+i+',1);update()">Delete</button>':'')+'</div>',()=>{
let data={name:$('#name').value.trim(),minutes:+$('#minutes').value,value:+$('#value').value};if(l)Object.assign(l,data);else day().logs.push(data);update('Activity saved')})
}
function garden(){
let t=total()
return '<section><h2>'+icon('flower-2')+'Plant collection</h2><p>Every 5 seeds helps your flowers grow. Planting keeps your seeds.</p>'+plants.map((p,i)=>'<div class="habit"><span class="tile" style="background:#f4f5e9;color:'+(i?petals[i]:'#ad9326')+'">'+icon('flower')+'</span><strong>'+p+'</strong><button class="soft" style="margin-left:auto" onclick="plant('+i+')" '+(t<levels[i]?'disabled>'+icon('lock')+levels[i]+' seeds': '>'+(db.garden.includes(i)?'Put away':'Plant'))+'</button></div>').join('')+'</section><section><h2>'+icon('sun')+'Garden sky</h2><div class="actions">'+['Daylight','Sunset','Twilight'].map((s,i)=>'<button class="'+(db.sky===i?'primary':'soft')+'" onclick="db.sky='+i+';update()">'+s+'</button>').join('')+'</div><p>Earn seeds for habits and activities. When a new flower unlocks, choose Plant to add it to the garden.</p><button class="soft" onclick="go(2)">View achievements</button></section>'
}
function plant(i){db.garden=db.garden.includes(i)?db.garden.filter(j=>j!==i):[...db.garden,i];update()}
function progress(){
let start=date(month+'-01'),days=Object.keys(db.days).filter(k=>k.startsWith(month)),sum=days.reduce((s,k)=>s+points(db.days[k]),0),active=Object.keys(db.days).filter(k=>db.days[k].done.length),notes=Object.values(db.days).filter(d=>d.note.trim()).length
let best=0
for(let k of active)if(!db.days[shift(k,1)]?.done.length){let len=0;while(db.days[k]?.done.length){len++;k=shift(k,-1)}best=Math.max(best,len)}
let cells=['S','M','T','W','T','F','S'].map(x=>'<small>'+x+'</small>').join('')+'<div></div>'.repeat(start.getDay())
while(dateKey(start).startsWith(month)){
let k=dateKey(start),d=db.days[k],used=d&&(d.note.trim()||d.logs.length||d.done.length||d.mood>=0)
cells+='<button class="'+(used?'active ':'')+(k===today()?'current':'')+'" '+(k>today()?'disabled':'')+' onclick="go(0,\''+k+'\')">'+start.getDate()+'</button>';start.setDate(start.getDate()+1)}
return '<section><div class="between"><button aria-label="Previous month" onclick="moveMonth(-1)">'+icon('chevron-left')+'</button><h2>'+date(month+'-01').toLocaleDateString('en-US',{month:'long',year:'numeric'})+'</h2><button aria-label="Next month" '+(month===today().slice(0,7)?'disabled':'')+' onclick="moveMonth(1)">'+icon('chevron-right')+'</button></div><p style="text-align:center">'+days.filter(k=>db.days[k].done.length).length+' habit days · '+sum+' seeds</p><div class="calendar">'+cells+'</div><p class="muted">Green dates have entries. Choose a date to open its journal.</p></section><section><h2>'+icon('trophy')+'Achievements</h2><p>Best streak · '+best+' days</p>'+[['First habit',active.length],['First reflection',notes],['3-day streak',best>=3],['7-day streak',best>=7],['100 seeds',total()>=100]].map(([n,ok])=>'<div class="habit">'+icon(ok?'medal':'lock')+'<strong>'+n+'</strong><small style="margin-left:auto">'+(ok?'Unlocked':'Locked')+'</small></div>').join('')+'</section>'
}
function moveMonth(i){let d=date(month+'-01');d.setMonth(d.getMonth()+i);month=dateKey(d).slice(0,7);render()}
function settings(){
show('Your journal','<p>Entries stay in this browser. Clearing site data will erase them. Export a backup to keep a copy or move devices.</p><p class="muted">Tap a habit name to edit or remove it. Use the circle to earn 5 seeds. Complete any habit to count the day toward your streak. Activities and mood are self-reported.</p><button type="button" class="soft" onclick="backup()">Export backup</button><label for="file">Restore from a backup</label><input id="file" type="file" accept=".json" onchange="restore(this)">')
}
function backup(){
let a=document.createElement('a');a.download='habit-garden-'+today()+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
async function restore(el){
if(!el.files.length)return
try{
let x=JSON.parse(await el.files[0].text()),num=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max,valid=k=>typeof k==='string'&&/^\d{4}-\d\d-\d\d$/.test(k)&&dateKey(date(k))===k
if(!num(x.sky,2)||!x.garden.every(i=>num(i,4))||!x.habits.every(h=>num(h.id,Number.MAX_SAFE_INTEGER)&&num(h.type,9)&&typeof h.name==='string')||Array.isArray(x.days)||typeof x.days!=='object'||!Object.entries(x.days).every(([k,d])=>valid(k)&&num(d.mood+1,5)&&typeof d.note==='string'&&d.done.every(i=>x.habits.some(h=>h.id===i))&&d.logs.every(l=>typeof l.name==='string'&&num(l.value,5)&&num(l.minutes,1440))))throw Error()
if(confirm('Replace this browser’s journal with the selected backup?')){db=x;update('Journal restored')}
}catch{alert('Choose a valid Habit Garden backup.')}
}
render()
setInterval(()=>{if(!page&&key!==today()&&key===lastDay&&!modal.open&&document.activeElement!==$('#note')){lastDay=today();go(0)}},30000)
let lastDay=today()
