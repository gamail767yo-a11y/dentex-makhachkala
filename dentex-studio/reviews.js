(() => {
  const root=document.querySelector('#reviews')
  const stage=root.querySelector('.voices')
  const stack=stage.querySelector('.letters')
  const cards=[...stack.querySelectorAll('.letter')]
  const counter=stage.querySelector('.letter-number')
  const status=stage.querySelector('.review-status')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const manual=matchMedia('(max-height:575px), (prefers-reduced-motion: reduce)')
  const mobile=matchMedia('(max-width:760px)')
  const count=cards.length
  const clamp=v=>Math.max(0,Math.min(1,v))
  const wrap=x=>((x%count)+count)%count
  const smooth=t=>t*t*(3-2*t)
  const mix=(x,y,n)=>x+(y-x)*n
  const spread=[-4,6,-10.5,11,-3]
  const xOffsets=[-1.2,1.5,-1.25,.2,0]
  const yOffsets=[-1,-.2,1.5,1,0]
  const interpolate=(arr,j)=>mix(arr[Math.floor(j)],arr[Math.ceil(j)],smooth(j%1))
  let frame=0, last=0, angle=0, target=0, shift=0, index=-1, scroll=0
  let drag=null, progress=0, stopTimer, intro=0
  function select(i){
    if(index===i)return
    index=i
    cards.forEach((card,j)=>card.inert=j!==i)
    counter.style.setProperty('--index',i)
    counter.firstElementChild.textContent=String(i+1).padStart(2,'0')
    status.textContent=cards[i].getAttribute('aria-label')+'. '+cards[i].querySelector('blockquote').textContent
  }
  function render(ms){
    frame=0
    const dt=Math.min(64,ms-last)
    last=ms
    const dest=target+progress
    angle+= (dest-angle)*(1-Math.exp(-dt/(drag?41:99)))
    if(reduced.matches || Math.abs(dest-angle)<.001)angle=dest
    const narrow=mobile.matches
    select(wrap(Math.floor(angle+.5)))
    cards.forEach((card,i)=>{
      const relative=wrap(i-angle+1)-1
      const depth=Math.max(0,relative)
      const fly=clamp(-relative)
      const visible=clamp((3.93-depth)*1.43)*clamp((1-fly)*3)
      const flip=i%2===0?-1:1
      const lift=Math.sin(fly*Math.PI)
      const height=42*lift
      const x=interpolate(xOffsets,depth)+flip*(narrow?126:98)*Math.pow(fly,1.65)
      const y=interpolate(yOffsets,depth)-(narrow?86:136)*Math.pow(fly,1.32)+intro*(15+depth*3)
      const r=interpolate(spread,depth)*(1+intro*.7)+flip*(34*fly+7*lift)
      const scale=1-.012*depth+.042*lift
      card.style.zIndex=String(10-Math.floor(relative))
      card.style.opacity=visible
      card.style.transform='translate3d('+x+'%,'+y+'%,'+height+'px) rotate('+r+'deg) rotateX('+(-20*lift)+'deg) rotateY('+(flip*16*lift)+'deg) scale('+scale+')'
      card.style.setProperty('--gleam',.055+.52*lift)
    })
    if(angle!==dest)schedule()
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(render)}
  function read(){
    if(manual.matches){intro=0;schedule();return}
    const rect=root.getBoundingClientRect()
    if(rect.bottom<0 || rect.top>innerHeight)return
    const span=Math.max(1,root.offsetHeight-stage.offsetHeight)
    const p=clamp(-rect.top/span)
    stage.style.setProperty('--light',p)
    intro=smooth(clamp(rect.top/innerHeight))
    scroll=Math.max(0,Math.min(count-1,p*(count-.6)-.2))
    if(!drag){
      const part=scroll%1
      target=shift+Math.floor(scroll)+smooth(clamp((part-.16)/.68))
      clearTimeout(stopTimer)
      if(part>.16 && part<.84)stopTimer=setTimeout(()=>{
        if(!drag){target=shift+Math.round(scroll);schedule()}
      },148)
    }
    schedule()
  }
  function turn(amount){
    clearTimeout(stopTimer)
    shift=Math.round(target)+amount-Math.round(scroll)
    target=shift+Math.round(scroll)
    schedule()
  }
  stage.querySelectorAll('.voice-nav button').forEach((button,i)=>button.addEventListener('click',()=>turn(i?1:-1)))
  stage.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      turn(e.key==='ArrowRight'?1:-1)
    }
  })
  stack.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button||e.target.closest('a'))return
    clearTimeout(stopTimer)
    drag={x:e.clientX,y:e.clientY}
    stack.setPointerCapture(e.pointerId)
    target=Math.round(target)
  })
  stack.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary)return
    const dx=drag.x-e.clientX
    const dy=drag.y-e.clientY
    progress=Math.max(-1,Math.min(1,(Math.abs(dx)>Math.abs(dy)?dx:dy)/(.68*stack.clientWidth)))
    schedule()
  })
  function release(e){
    if(!drag)return
    const click=e.type==='pointerup' && Math.abs(drag.x-e.clientX)+Math.abs(drag.y-e.clientY)<7
    const add=click?1:e.type==='pointerup'&&Math.abs(progress)>.18?Math.sign(progress):0
    progress=0;drag=null
    turn(add)
  }
  stack.addEventListener('lostpointercapture',release)
  stack.addEventListener('pointerup',release)
  stack.addEventListener('pointercancel',release)
  const observe=new ResizeObserver(read)
  observe.observe(stage)
  addEventListener('scroll',read,{passive:true})
  manual.addEventListener('change',read)
  read()
  schedule()
})()
