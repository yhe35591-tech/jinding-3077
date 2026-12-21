'use strict'
const byId=id=>document.getElementById(id)
const tabs=[...byId('floors').children],levelNames=tabs.map(el=>el.textContent.trim())
function artwork(id){
 const stem='art/v'+String(id).padStart(2,'0')
 const version=id===6?'':'?v=f552100e'
 return {small:stem+'-s.webp'+version,full:stem+'.webp'+version}
}
// The exterior retains its original ID. Interiors follow the approved PDF page order.
const shots=[
 [6,0,'临水门头',[4.58,3.97,-11.735]],
 [5,1,'餐厅入口',[6.525,1.52,-10.73]],
 [3,1,'金顶标识墙',[8.53,1.92,-5.45]],
 [8,1,'传餐窗与礼架',[3.36,1.53,-5.97]],
 [9,1,'乐山小吃明档',[5.59,1.50,-9.11]],
 [2,2,'云海山墙',[8.39,4.76,-5.57]],
 [1,2,'坡顶餐区',[8.39,4.66,-2.12]],
 [4,2,'梯间双窗',[.30,4.55,-2.25]],
 [7,2,'水墨长墙',[4.38,4.40,-.32]],
 [11,2,'卡座地台',[3.75,3.47,-7.14]],
 [10,2,'中轴花箱',[4.74,4.02,-3.85]]
].map(([id,floor,name,pos])=>({id,floor,name,pos,...artwork(id)}))
const viewer=byId('viewer'),photo=byId('photo'),film=byId('film'),spots=byId('spots')
let active=0,level=0,engine=null,failed=false,mode='loading',lastFocus,req=0
shots.forEach((item,i)=>{
 const btn=document.createElement('button'),dot=document.createElement('button')
 btn.className='tile'+([1,5].includes(i)?' gap':'')
 btn.setAttribute('aria-label',levelNames[item.floor]+' · '+item.name)
 btn.innerHTML='<img alt="" src="'+item.small+'"><span>'+item.name+'</span>'
 dot.className='spot';dot.setAttribute('aria-label','查看'+item.name+'效果图')
 dot.innerHTML='<i></i><b>'+item.name+(i===0?' · 看效果图':'')+'</b>'
 if(!i)dot.dataset.main='1'
 dot.hidden=true
 btn.onclick=dot.onclick=()=>openArt(i)
 btn.onmouseenter=()=>dot.classList.add('active');btn.onmouseleave=()=>dot.classList.remove('active')
 film.append(btn);spots.append(dot);item.btn=btn;item.dot=dot
})
function locate(i,scroll=true){
 active=i
 const item=shots[i]
 shots.forEach((s,j)=>{s.btn.classList.toggle('current',i===j);s.btn.setAttribute('aria-current',String(i===j))})
 if(scroll&&film.clientWidth){
   const r=item.btn.getBoundingClientRect(),f=film.getBoundingClientRect()
   if(r.left<f.left+4||r.right>f.right-4)film.scrollLeft+=r.left+r.width/2-f.left-f.width/2
 }
}
function setFloor(n,focus=true){
 level=n
 for(const s of shots)s.dot.hidden=true
 tabs.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(n===i)))
 byId('caption').textContent=levelNames[n]
 if(focus)locate(shots.findIndex(s=>s.floor===n))
 if(engine)engine.floor(n)
 if(failed)showFallback()
}
function showFallback(){
 const s=shots[active]
 byId('stage').style.backgroundImage='url("'+s.full+'")'
 byId('stage').onclick=()=>openArt(active)
 byId('tip').textContent='当前为平面预览，点缩略图查看'
}
function failModel(){
 if(failed)return
 engine=null;failed=true;mode='gallery';byId('scene').classList.add('fallback')
 byId('loading').hidden=true;byId('stage').replaceChildren();byId('tools').hidden=true;spots.hidden=true;showFallback()
}
function openArt(i){
 if(!viewer.open)lastFocus=document.activeElement
 i=(i+shots.length)%shots.length
 const shot=shots[i];locate(i)
 if(shot.floor!==level)setFloor(shot.floor,false)
 byId('tag').textContent=levelNames[shot.floor];byId('name').textContent=shot.name
 byId('count').textContent=(i+1)+' / '+shots.length
 byId('state').textContent='';photo.alt=shot.name+'效果图';photo.src=shot.small
 const ticket=++req,large=new Image()
 large.onload=()=>{if(ticket===req){photo.src=large.src;byId('state').textContent=''}}
 large.onerror=()=>{if(ticket===req)byId('state').textContent='高清图加载失败，轻触图片重试'}
 large.src=shot.full
 if(!viewer.open){viewer.showModal();byId('closeBtn').focus()}
}
viewer.onclose=()=>{if(lastFocus&&lastFocus.isConnected&&!lastFocus.hidden)lastFocus.focus({preventScroll:true});else shots[active].btn.focus({preventScroll:true})}
byId('closeBtn').onclick=()=>viewer.close()
byId('photoBox').onclick=()=>{if(byId('state').textContent)openArt(active)}
byId('album').onclick=()=>openArt(active)
byId('next').onclick=()=>openArt(active+1);byId('previous').onclick=()=>openArt(active-1)
tabs.forEach((btn,i)=>btn.onclick=()=>setFloor(i))
let start
byId('photoBox').addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true})
byId('photoBox').addEventListener('touchend',e=>{
 if(!start||e.touches.length||(window.visualViewport?.scale||1)>1.05)return
 const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
 if(Math.abs(dx)>Math.max(45,Math.abs(dy)*1.35))openArt(active+(dx<0?1:-1))
 start=null
},{passive:true})
document.addEventListener('keydown',e=>{
 if(!viewer.open)return
 if(e.key==='ArrowLeft')openArt(active-1)
 if(e.key==='ArrowRight')openArt(active+1)
})
byId('recenter').onclick=()=>engine?.floor(level)
byId('zoomIn').onclick=()=>engine?.zoom(.82)
byId('zoomOut').onclick=()=>engine?.zoom(1.22)
setFloor(0)
const script=document.createElement('script')
script.src='model.js'
script.onload=async()=>{
 try{
   const control=await window.loadJinding(byId('stage'),shots,failModel)
   if(failed)return
   engine=control;mode='3d';engine.floor(level);byId('loading').hidden=true
 }catch{failModel()}
}
script.onerror=failModel;document.head.append(script)
