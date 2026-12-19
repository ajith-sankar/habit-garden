function bloom(i,petal,radius=10){
 const count=[12,6,7,15,8][i]
 return Array.from({length:count},(_,j)=>'<ellipse cy="-11" rx="'+radius+'" ry="13" transform="rotate('+j*360/count+')" fill="'+petal+'" stroke="#794c341a"/>').join('')+'<circle r="8" fill="'+['#f3ac39','#54392b','#f3cc8e','#93522a','#e4a344'][i]+'"/>'
}
function planters(){
 const t=total()
 return '<div class="shelf">'+db.garden.filter(i=>levels[i]<=t).map(i=>{
 let y=70-Math.min(40,(t-levels[i])*.5)
 return '<svg viewBox="0 0 84 138" role="img" aria-label="'+plants[i]+'"><ellipse cx="42" cy="129" rx="31" ry="5" fill="#46351b29"/><path d="M42 99Q36 83 42 '+y+'" fill="none" stroke="#426c43" stroke-width="3"/><path d="M41 94Q15 95 11 73Q33 73 41 94" fill="#497446"/><path d="M40 89Q44 65 70 65Q62 89 40 89" fill="#83a750"/><g transform="translate(42 '+y+')">'+bloom(i,petals[i],[4,10,8,5,10][i])+'</g><path d="M17 96H67L60 128Q42 133 24 128Z" fill="#b66040"/><path d="M17 96H49L46 130L24 128Z" fill="#dc8859"/><rect x="14" y="94" width="56" height="10" rx="3" fill="#ed9d6b"/></svg>'}).join('')+'</div>'
}
function week(){
 let first=shift(key,-((date(key).getDay()+6)%7))
 return '<div class="week"><button aria-label="Previous week" onclick="go(0,shift(key,-7))">'+icon('chevron-left')+'</button>'+Array.from({length:7},(_,i)=>{
 let k=shift(first,i),d=date(k),entry=db.days[k],active=entry&&(entry.done.length||entry.mood>=0||entry.logs.length||entry.note.trim())
 return '<button class="weekday '+(k===key?'selected ':'')+(active?'recorded':'')+'" aria-label="'+d.toDateString()+'" aria-pressed="'+(k===key)+'" '+(k>today()?'disabled':'')+' onclick="go(0,this.dataset.day)" data-day="'+k+'"><span>'+d.toLocaleDateString('en-US',{weekday:'short'})+'</span><b>'+d.getDate()+'</b></button>'
 }).join('')+'<button aria-label="Next week" '+(shift(first,7)>today()?'disabled':'')+' onclick="go(0,shift(key,7)>today()?today():shift(key,7))">'+icon('chevron-right')+'</button></div>'
}
function hero(){
 const d=db.days[key],past=key!==today(),h=new Date().getHours(),name=typeof db.name==='string'?db.name:''
 const greeting='Good '+(h<12?'morning':h<17?'afternoon':'evening')+(name?', '+esc(name):'')+'!'
 const title=[past?'Daily journal':greeting,'My garden','My progress'][page]
 const earned=points(d),n=d?.done.length||0
 const sub=[past?earned+' seeds earned on this day.':earned?earned+' seeds earned today.'+(n&&n===visible().length?' All habits complete!':''):'Small steps today, a blooming garden tomorrow.', total()+' seeds earned · '+levels.filter(v=>v<=total()).length+' of 5 flowers unlocked','Your habits, reflections and milestones.'][page]
 return '<div class="panorama"><div class="hero sky'+db.sky+'"><div class="date">'+icon('calendar-days')+date(key).toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})+'</div><h1 class="'+(title.length>21?'long':'')+'">'+title+'</h1><div class="subtitle">'+sub+'</div><button class="primary visit" onclick="go('+(!page&&!past?1:0)+')">'+icon(!page&&!past?'sprout':'calendar-days')+(!page&&!past?'Enter 3D garden':'Back to today')+'</button></div>'+(!page?week():'')+'</div>'
}
