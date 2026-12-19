function paint(canvas,plants=[],score=0,season=0){
const c=canvas.getContext('2d'),W=canvas.width=560,H=canvas.height=132
let seed=181
function r(n){seed=seed*16807%2147483647;return Math.floor(seed/2147483647*n)}
function b(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
function oval(x,y,w,h,col){for(let j=-h;j<=h;j++){let a=Math.round(w*Math.sqrt(1-j*j/h/h));b(x-a,y+j,2*a+1,1,col)}}
let sky=c.createLinearGradient(0,0,0,91)
sky.addColorStop(0,['#a9defb','#ffc4ac','#cebff8'][season]);sky.addColorStop(1,'#fffee1');b(0,0,W,H,sky)
function cloud(x,y,k){
for(let i=0;i<k;i++){let f=r(11)+4;oval(x+r(48),y-f/2,f,f/2|0,'#fffef0')}
b(x-9,y,69,2,'#fffef0');b(x-17,y+4,22,1,'#fffef0')}
cloud(242,25,12);cloud(321,48,8);cloud(14,62,6);cloud(426,13,10);cloud(163,72,6)
for(let [x,y] of [[307,20],[320,15],[331,24]])for(let i=0;i<4;i++){b(x-i,y-i/2,2,1,'#45777a');b(x+i,y-i/2,2,1,'#45777a')}
for(let l=0;l<3;l++)for(let x=0;x<W;x++){
let y=Math.floor(76+l*9+6*Math.cos(x/31+l*3)+4*Math.sin(x/17)+4*Math.sin(x/65)-9*Math.sin(x/54-4))
b(x,y,1,60,['#a5dace','#83c6a5','#a7d86d'][l])}
b(0,97,W,38,'#b6dd67')
for(let i=0;i<1500;i++)b(r(W),97+r(35),r(6)+1,1,['#d6ec79','#a6d05b','#8fc856'][r(3)])
function bush(x,y,s,p=['#367961','#4e995a','#7abb53','#a3d954']){
for(let i=0;i<4;i++)oval(x-i,y-i*s*.23,s-i,s-i,p[i])
for(let i=0;i<s*3;i++){let a=r(s*2)-s,d=r(s*2)-s;if(a*a+d*d<s*s)b(x+a,y+d,2+r(3),2,p[d>3?r(3):1+r(3)])}}
for(let x=0;x<W;x+=8)bush(x,94-r(4),5+r(8))
function fence(x){for(let y of [86,94]){b(x,y,13,5,'#a4633a');b(x,y,13,3,'#e49e58');b(x,y,13,1,'#ffcf81')}
b(x,82,6,19,'#965337');b(x+1,81,4,18,'#f7b767');b(x,84,2,15,'#ffda91');b(x+2,86,1,1,'#925037')}
for(let x=209;x<560;x+=13)fence(x)
for(let y=94;y<132;y++){let x=401+12*Math.sin((y-94)/9),w=8+(y-94)*.48;b(x-w-r(4),y,Math.floor(2*w)+r(6),1,'#f4ce83');b(x+r(12)-7,y,4,1,'#ffe4a3')}
function house(x,y){
b(x-2,y-36,88,37,'#754432');b(x,y-35,82,34,'#ffdf9b');b(x+47,y-35,34,34,'#e8a467')
b(x+61,y-65,10,21,'#8f4935');b(x+62,y-65,6,20,'#d47443');b(x+59,y-66,14,5,'#743d32');b(x+59,y-66,14,2,'#f49956')
for(let j=0;j<34;j++){
let w=Math.floor(j*.84)
b(x+23-w,y-68+j,39+2*w,6,'#793537')
b(x+23-w,y-68+j,38+2*w,2,j%6===5?'#bc452d':'#ee6530')
for(let k=0;k<5;k++)b(x+22+w+r(37),y-68+j,2,1,'#ff9241')
b(x+23-w,y-68+j,2*w+1,3,'#9e4830')
if(w>5)b(x+28-w,y-66+j,2*w-9,3,'#ffe4a7')
b(x+22-w,y-69+j,4,2,'#ff9441');b(x+23+w,y-69+j,4,2,'#ffae51')}
for(let a of [1,43,78])b(x+a,y-32,4,32,'#98462e')
b(x,y-5,82,5,'#a35a3e')
for(let [a,d,s] of [[23,41,6],[62,18,9],[9,18,5]]){
oval(x+a,y-d,s+2,s+2,'#90412e');oval(x+a,y-d,s,s,'#75b1af')
b(x+a-1,y-d-s,2,2*s,'#ffdb8f');b(x+a-s,y-d,2*s,2,'#ffdb8f');b(x+a-s-2,y-d+s,2*s+4,2,'#824533')}
oval(x+27,y-18,9,10,'#783934');b(x+18,y-18,19,19,'#783934')
for(let j=0;j<4;j++)b(x+20+j*4,y-20,3,21,'#b76235')
b(x+31,y-11,2,2,'#ffdf6b');b(x+15,y,24,3,'#ba7948');b(x+15,y,24,1,'#ffe4a2')
}
house(373,98)
function tree(x,y,s){
oval(x,y,35,5,'#7fb74c');b(x-7,y-48,16,49,'#694331');b(x-5,y-45,7,45,'#ac6032')
for(let i=0;i<22;i++){b(x-5-i,y-19-i,7,5,'#75462e');b(x+4+i,y-14-i,6,6,'#75462e')}
for(let j=0;j<3;j++)for(let i=-2+j;i<=2-j;i++)bush(x+i*s*.76,y-40-j*s*.73-r(9),s+r(6),['#246451','#368348','#61ac3f','#9dd83f'])
for(let j=0;j<20;j++){let a=x+r(76)-38,d=y-36-r(43);oval(a,d,2,2,'#cb3c23');b(a-1,d-1,2,2,'#ff9952')}}
tree(524,99,30);tree(322,94,17)
for(let x of [272,350,362,455,466,485,555,15,42,74,105,193,225,250])bush(x,102,9+r(7))
function flower(x,y,col,h){
b(x,y-h,2,h,'#488340');b(x-3,y-h/2,3,2,'#47933c');b(x+2,y-h*.7,3,2,'#699d32')
b(x-2,y-h-3,5,7,col);b(x-3,y-h-2,7,5,col);b(x-1,y-h-1,3,3,'#ffbd27')}
for(let i=0;i<105;i++){let x=r(W),y=107+r(32);if(x>374&&x<444)continue
if(y>126||x<60||x>520||x>338&&x<375)flower(x,y,['#fffdee','#fff55a','#ff8191','#ffae47'][r(4)],5+r(10));else b(x,y,2,2,'#fffcbb')}
for(let [i,p] of plants.entries()){
let x=268+i*21,y=120;oval(x,y,10,2,'#86b04b')
b(x-6,y-9,13,10,'#a2462e');b(x-5,y-9,9,9,'#e77e41');b(x-8,y-11,17,4,'#fc9953')
flower(x,y-11,p,5+Math.min(16,score))}
let fog=c.createLinearGradient(0,0,317,0);fog.addColorStop(0,'#fffce8ed');fog.addColorStop(.48,'#fffce8cc');fog.addColorStop(1,'#fffce800');b(0,0,W,H,fog)
}
