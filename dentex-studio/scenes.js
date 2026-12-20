(() => {
  const $ = s=>document.querySelector(s)
  const scene = $('#implant'), stage = $('.implant-stage')
  const labels = $('.part-labels'), buttons = [...labels.children], notes = [...$('.part-notes').children]
  const sequence = $('.sequence'), ctx = sequence.getContext('2d'), fallback = $('.base-frame')
  const still = matchMedia('(prefers-reduced-motion: reduce), (max-height: 515px)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const narrow = matchMedia('(max-width:760px)')
  const clamp = v=>Math.min(1,Math.max(0,v))
  const ease = t=>t*t*(3-2*t)
  const images = new Map()
  const count = 84
  let turn, loading
  let last=-1, choice=-1, wanted=0, motion=0, busy=0, scheduled=0, active=false
  function showFrame() {
    if(turn || loading) return
    let frame = wanted
    let img = images.get(frame)
    if (!img?.naturalWidth) {
      for (let i=1;i<count;i++){
        const prev=images.get(wanted-i),next=images.get(wanted+i)
        if(prev?.naturalWidth){frame=wanted-i;img=prev;break}
        if(next?.naturalWidth){frame=wanted+i;img=next;break}
      }
    }
    if(!img?.naturalWidth || frame===last) return
    last=frame
    if (ctx) {
      ctx.clearRect(0,0,sequence.width,sequence.height)
      ctx.drawImage(img,0,0,sequence.width,sequence.height)
      fallback.style.opacity='0'
    } else fallback.src=img.src
  }
  // Cache a rolling window of frames around the current camera pose.
  // A reduced-motion visit downloads only the chosen poses.
  function fill(){
    if (!active || turn || loading) return
    for(const [index,img] of images){
      if(img.complete && Math.abs(index-wanted)>12) images.delete(index)
    }
    const order = [wanted]
    if (!still.matches) for (let i=1;i<=10;i++) {
      if(wanted+i<count) order.push(wanted+i)
      if(wanted-i>=0) order.push(wanted-i)
    }
    for (const i of order) {
      if (busy>=5) break
      if (images.has(i)) continue
      const img = new Image()
      images.set(i,img)
      busy++
      img.onload=img.onerror=()=>{
        busy--
        if (active) {showFrame();fill()}
      }
      img.src=new URL(String(i).padStart(2,'0')+'.webp',fallback.src).href
    }
  }
  function select(index,force=false){
    if(choice===index && !force) return
    choice=index
    const label=buttons[index]
    labels.style.setProperty('--bar-x',label.offsetLeft+'px')
    labels.style.setProperty('--bar-w',label.offsetWidth+'px')
    buttons.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===index))
      notes[i].classList.toggle('current',index===i)
      notes[i].setAttribute('aria-hidden',String(index!==i))
    })
  }
  function scrub(p){
    motion=p
    scene.style.setProperty('--spin',motion.toFixed(4))
    wanted=Math.round(motion*(count-1))
    select(p<.34?0:p<.63?1:2)
    if(turn) turn(p)
    else {
      fill()
      showFrame()
    }
  }
  function startViewer(){
    if (loading!==undefined || turn) return
    loading=true
    import('./viewer.js').then(({createViewer})=>{
      turn=createViewer($('.exhibit'),motion,reduced)
    }).catch(()=>{turn=null}).finally(()=>{
      loading=false
      if(!turn) {
        fallbackDrag()
        fill()
      }
      schedule()
    })
  }
  function fallbackDrag(){
    let start
    sequence.addEventListener('pointerdown',e=>{
      start={x:e.clientX,p:motion}
      sequence.setPointerCapture(e.pointerId)
    })
    sequence.addEventListener('pointermove',e=>{
      if(start)scrub(clamp(start.p+(e.clientX-start.x)/sequence.clientWidth))
    })
    sequence.addEventListener('lostpointercapture',()=>{start=null})
  }
  const travel = ()=>Math.max(1,scene.offsetHeight-stage.offsetHeight)
  buttons.forEach((button,index)=>button.addEventListener('click',()=>{
    const pose=[.212,.483,.768][index]
    if(still.matches) {scrub(pose);return}
    const aim = scrollY+scene.getBoundingClientRect().top + travel()*(.06+.88*pose)
    window.dispatchEvent(new CustomEvent('dentex-step',{detail:aim}))
  }))
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting
    if (active) {startViewer();fill();schedule()}
  },{rootMargin:'1400px 0px'}).observe(scene)
  const sky=$('.sky'), trail=$('.trail'), butterfly=$('.butterfly')
  const length=trail.getTotalLength()
  const tail=trail.cloneNode()
  trail.parentNode.appendChild(tail)
  trail.setAttribute('stroke','none')
  function flight(){
    if (reduced.matches) {
      sky.style.removeProperty('--open')
      butterfly.style.removeProperty('transform')
      return
    }
    const rect=sky.getBoundingClientRect()
    if(rect.top>innerHeight*1.18 || rect.bottom<0) return
    const progress=clamp((innerHeight*1.03-rect.top)/(innerHeight*(narrow.matches?.54:.78)))
    sky.style.setProperty('--open',ease(clamp(progress*1.24)))
    const pos=length*(narrow.matches?.63+.37*ease(progress):.42+.58*ease(progress))
    const pt=trail.getPointAtLength(pos)
    const x=rect.width*pt.x/1000,y=rect.height*pt.y/660
    const angle= -16+48*Math.sin(progress*4*Math.PI)*(1-progress)
    butterfly.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-92%) rotate('+angle+'deg) rotateX(19deg)'
    const points=[]
    for (let i=0;i<=32;i++){
      const pt=trail.getPointAtLength(pos-(1-i/32)*240)
      points.push((i?'L':'M')+pt.x.toFixed(1)+' '+pt.y.toFixed(1))
    }
    tail.setAttribute('d',points.join(''))
    tail.style.opacity=String((1-ease(clamp((progress-.76)/.24)))*.9)
  }
  function draw(){
    scheduled=0
    if(active && !still.matches) {
      const bounds=scene.getBoundingClientRect()
      const t=-bounds.top/travel()
      scrub(clamp((t-.06)/.88))
    }
    flight()
  }
  function schedule(){ if(!scheduled)scheduled=requestAnimationFrame(draw) }
  function resize(){
    scene.style.setProperty('--sticky-top',Math.min(0,innerHeight-stage.offsetHeight)+'px')
    select(Math.max(0,choice),true)
    schedule()
  }
  new ResizeObserver(resize).observe(stage)
  window.addEventListener('resize',resize)
  window.addEventListener('scroll',schedule,{passive:true})
  still.addEventListener('change',resize)
  document.fonts.ready.then(resize)
  resize()
})()
