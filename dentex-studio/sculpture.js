// A single cloud of points moves between three parametric surfaces.
// Its position on the timeline is the distance between the visit headings.
(() => {
  const canvas = document.getElementById('particles')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const mobile = matchMedia('(max-width:760px)')
  const steps = [...document.querySelectorAll('.steps article')]
  const clamp = n=>Math.min(1,Math.max(0,n))
  const ease = t=>t*t*(3-2*t)
  const mix = (a,b,t)=>a+(b-a)*t
  const tau = 2*Math.PI
  const {sin,cos} = Math
  let seed = 372
  function noise() {
    seed = (seed*16807)%2147483647
    return seed/2147483647
  }
  // Contours in a 200 by 200 square, centred on the origin.
  function contour(path) {
    const curve = document.createElementNS('http://www.w3.org/2000/svg','path')
    curve.setAttribute('d',path)
    const length = curve.getTotalLength()
    return u => curve.getPointAtLength(u*length)
  }
  const heart = contour('M0 -46 C-24 -92 -95 -76 -92 -20 C-89 23 -30 64 0 85 C30 64 89 23 92 -20 C95 -76 24 -92 0 -46Z')
  const tooth = contour('M0 -68 C-16 -68 -28 -84 -52 -75 C-82 -64 -81 -32 -69 -9 C-55 18 -57 75 -35 83 C-17 91 -21 10 0 10 C21 10 17 91 35 83 C57 75 55 18 69 -9 C81 -32 82 -64 52 -75 C28 -84 16 -68 0 -68Z')
  const tick = contour('M-14 9 L-39 -16 Q-43 -20 -47 -16 L-55 -7 Q-59 -3 -55 1 L-18 39 Q-14 43 -10 39 L55 -27 Q59 -31 55 -35 L46 -44 Q42 -48 38 -44Z')
  const surfaces = [[],[],[]], random = []
  const around = 156, layers = 38
  for (let j=0;j<layers;j++) {
    const v = j/layers*tau
    for(let i=0;i<around;i++){
      const u = (i+.35*(j%2))/around
      const h = heart(u), t = tooth(u), c = tick(u)
      const radius = .58+.42*cos(v)
      const a = -u*tau
      surfaces[0].push(h.x*radius,h.y*radius,34*sin(v)+5*sin(a*3))
      surfaces[1].push(t.x*radius,t.y*radius-9*(1-radius),36*sin(v)+5*cos(4*a))
      if (j<24) {
        const angle = j/24*tau
        const r = 80+6*cos(angle)
        surfaces[2].push(r*sin(a),-r*cos(a),10*sin(angle))
      } else {
        const angle = (j-24)/14*tau
        surfaces[2].push(c.x,c.y,9*sin(angle)+4)
      }
      random.push(noise()-.5,noise()-.5,noise()-.5)
    }
  }
  let width,frame,active=false,timeOfFrame=0,destination=0,current=0
  function size(){
    const pixelRatio = Math.min(2.5,Math.max(1.5,devicePixelRatio||1))
    width = Math.ceil(canvas.clientWidth*pixelRatio)
    canvas.width = canvas.height = width
    if(active) requestDraw()
  }
  function update(){
    if (!active) return
    const focus = innerHeight*(mobile.matches ? .62 : .5)
    const centers = steps.map(el=>{
      const {top,height} = el.getBoundingClientRect()
      return top+height*.44
    })
    destination = reduce.matches ? 1 : centers.slice(1).reduce((sum,center,i)=>{
      const t = (focus-centers[i])/(center-centers[i])
      return sum+ease(clamp((t-.26)/.48))
    },0)
    requestDraw()
  }
  function draw(ms){
    frame = 0
    if(!active || !width) return
    if(ms-timeOfFrame<30 && !reduce.matches) {requestDraw();return}
    timeOfFrame=ms
    const time = reduce.matches ? 0 : ms*.001
    current = reduce.matches ? 1 : mix(current,destination,.19)
    if(Math.abs(current-destination)<.0005)current=destination
    const index = Math.min(1,Math.floor(current)), fraction = current-index
    const A = surfaces[index],B = surfaces[index+1]
    const burst = 4*fraction*(1-fraction)
    const ry = .34*sin(time*.93)+burst*.49, rx = .13*cos(time*.72)
    const rz = .08*sin(time*.73)+.24*burst
    const cy=cos(ry),sy=sin(ry),cx=cos(rx),sx=sin(rx),cz=cos(rz),sz=sin(rz)
    const scale = width/238
    ctx.setTransform(scale,0,0,scale,width/2,width/2)
    ctx.clearRect(-120,-120,240,240)
    ctx.save()
    ctx.globalAlpha = .45
    ctx.strokeStyle='#b9d9ff'
    ctx.lineWidth=.32
    ctx.rotate(-.48+.15*sin(time*.45)+current*.72)
    ctx.beginPath()
    ctx.ellipse(0,0,116,42,0,0,tau)
    ctx.stroke()
    const phase = time*.69+current*2
    ctx.fillStyle='#ffac8a'
    ctx.globalAlpha=.98
    ctx.beginPath()
    ctx.arc(116*cos(phase),42*sin(phase),2.6,0,tau)
    ctx.fill()
    ctx.restore()
    const groups = Array.from({length:6},()=>new Path2D())
    for(let k=0;k<A.length;k+=3){
      const x=mix(A[k],B[k],fraction)+burst*random[k]*58
      const y=mix(A[k+1],B[k+1],fraction)+burst*random[k+1]*58
      const z=mix(A[k+2],B[k+2],fraction)+burst*random[k+2]*105
      const X=x*cy-z*sy, depth=x*sy+z*cy
      const Y=y*cx+depth*sx, Z=depth*cx-y*sx
      const focal = 400/(400-Z)
      const group = Math.max(0,Math.min(5,Math.floor(3+Z*.061+random[k+1]*1.5)))
      const px = focal*(X*cz-Y*sz)
      const py = focal*(Y*cz+X*sz)+2.8*sin(time*1.35)
      const r=(.36+group*.092+random[k]*.34)*focal
      groups[group].moveTo(px+r,py)
      groups[group].arc(px,py,r,0,tau)
    }
    groups.forEach((path,i)=>{
      ctx.fillStyle=current<1&&i<4?'rgb(255,'+Math.round(167+88*current)+','+Math.round(144+111*current)+')':(i>2?'#ffffff':'#add6ff')
      ctx.globalAlpha=.24+i*.15
      ctx.fill(path)
    })
    ctx.globalAlpha=1
    if (!reduce.matches) requestDraw()
  }
  function requestDraw() { if(!frame)frame=requestAnimationFrame(draw) }
  new ResizeObserver(size).observe(canvas)
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting
    if(active){size();update()}
  }).observe(canvas)
  window.addEventListener('scroll',update,{passive:true})
  window.addEventListener('resize',update)
  reduce.addEventListener('change',update)
})()
