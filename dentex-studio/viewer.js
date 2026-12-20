import * as T from './lib/three.module.min.js'

// A studio reflection map with rectangular strip lights and a curved cyclorama.
function studio(renderer) {
  const w=1024,h=512,pixels=new Float32Array(w*h*4)
  const panels=[
    [.11,.47,.011,.46,3.6], [.165,.44,.025,.5,5], [.234,.46,.019,.35,1.2],
    [.39,.33,.058,.25,4.8],[.57,.55,.012,.42,6],[.77,.28,.065,.115,4.2],
    [.82,.5,.016,.28,4],[.95,.48,.032,.44,.95],[.33,.78,.14,.013,3.3]
  ]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h
    let L=.023+.13*Math.cos(8*Math.PI*u)**6+Math.max(0,.3-v)*2.9
    for(const [s,t,a,b,intensity] of panels){
      const d=Math.max(Math.abs((u-s)/a),Math.abs((v-t)/b))
      if (d<1.2) L+=intensity*Math.min(1,(1.2-d)*4)
    }
    const i=4*(y*w+x)
    pixels[i]=L*.93; pixels[i+1]=L; pixels[i+2]=L*1.07; pixels[i+3]=1
  }
  const tex = new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType)
  tex.mapping=T.EquirectangularReflectionMapping
  tex.needsUpdate=true
  const gen=new T.PMREMGenerator(renderer)
  const env=gen.fromEquirectangular(tex).texture
  gen.dispose();tex.dispose()
  return env
}
const {sin,cos,PI,pow,abs}=Math, tau=PI*2
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
const ramp=(x,a,b)=>ease((x-a)/(b-a))
function shape(rows,N,section){
  const pos=[],idx=[]
  for(let j=0;j<rows;j++)for(let i=0;i<N;i++){
    const a=tau*i/N
    const [r,y]=section(j,a)
    pos.push(r*cos(a),y,-r*sin(a))
    if(!j)continue
    const k=(j-1)*N+i,l=(j-1)*N+(i+1)%N
    idx.push(k,l,l+N,k,l+N,k+N)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
function add(parent,geo,mat){
  const obj=new T.Mesh(geo,mat)
  parent.add(obj)
  return obj
}
function lathe(parent,mat,pts,deform=null){
  return add(parent,shape(pts.length,144,(j,a)=>{
    const [r,y]=pts[j]
    return deform?deform(r,y,a):[r,y]
  }),mat)
}
// Continuous porcelain shell, from the abutment seat to the chewing surface.
// The cervical edge is round, the contact areas approach a rounded rectangle.
function porcelain(crown,mat){
  const profile=[[.0001,.84],[.28,.84],[.36,.78],[.403,.38],[.428,.332],[.505,.323],
    [.554,.348],[.603,.432],[.696,.579],[.832,.784],[.939,1.014],[.985,1.246],
    [.981,1.452],[.949,1.602],[.879,1.714],[.772,1.767],[.63,1.776],[.505,1.767],
    [.371,1.75],[.228,1.738],[.106,1.735],[.00001,1.735]]
  const rows=190, N=256
  const curve=new T.CatmullRomCurve3(profile.map(([r,y])=>new T.Vector3(r,y,0)))
  const pts=curve.getPoints(rows-1)
  const pos=[], uv=[], color=[], idx=[]
  const bell=d=>Math.exp(-d*d)
  const cusp=(x,z,w,d)=>bell(x/w)*bell(z/d)
  for(let j=0;j<rows;j++){
    const {x:r,y:h}=pts[j]
    const side=ramp(j,44,113),top=ramp(j,110,146), edge=ramp(j,64,108)*(1-ramp(j,132,170))
    for(let i=0;i<=N;i++){
      const u=i/N, a=tau*u, s=sin(a), c=cos(a)
      const squircle=pow(pow(abs(c),2.82)+pow(abs(s),2.82),-1/2.82)
      const asym=.023*sin(3*a+.3)+.024*sin(a-.1)+.039*cos(a*2)-.017*cos(5*a-.4)
      const furrow=bell((c+.108+.085*sin(5*h))/.139)*(.5-.22*s)
        +bell((s-.07+.085*cos(4*h))/.15)*(.43+.14*c)
      const R=r*(1+side*(squircle-1+asym)-.049*edge*furrow)
      const X=R*c-.035*side, Z=-R*s*.952+.062*side
      const x=X+.015, z=Z-.06
      // Four individual triangular ridges. The two buccal cusps are unequal.
      const hills=.312*cusp(x-.496,z+.458,.382,.357)
        +.257*cusp(x+.515,z+.486,.422,.39)
        +.294*cusp(x+.503,z-.423,.384,.368)
        +.221*cusp(x-.531,z-.448,.441,.369)
      const major=z-.056*sin(5*x+.21)-.018*sin(17*x)+.04*x
      const branch=x-.094*Math.tanh(9*z)+.036*sin(8*z)+.015*sin(21*z)
      const a1=bell(major/.036)*bell((x+.045)/.589)
      const a2=bell(branch/.034)*bell((z+.042)/.596)
      const split=bell((abs(x)-.413-.7*abs(z))/.026)*bell(z/.21)
      const fissure=top*(a1+.8*a2+.52*split)
      const basin=top*(.049*bell(major/.176)*bell(x/.62)+.041*bell(branch/.17)*bell(z/.64))
      const Y=h+hills*ramp(j,96,131)-basin-.026*fissure
        +edge*(.043*sin(3*a+.8)+.016*cos(5*a)-.025*furrow+.007*sin(a*13+3*h))
      const ao=(.62+.38*ramp(j,34,81))*(1-.046*furrow*edge-.16*fissure-.74*basin)
      const neck=1-ramp(h,.57,1.76)
      pos.push(X,Y,Z)
      color.push(ao*1.005,ao*(.967-.116*neck-.147*fissure),ao*(.915-.205*neck-.197*fissure))
      uv.push(u*2,j/(rows-1))
      if(j && i) {
        const b=j*(N+1)+i,t=b-N-1
        idx.push(t-1,t,b-1,t,b,b-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const n=g.getAttribute('normal')
  for(let j=0;j<rows;j++){
    const a=j*(N+1), b=a+N
    const average=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize()
    n.setXYZ(a,...average);n.setXYZ(b,...average)
  }
  add(crown,g,mat)
  // One surface map controls enamel colour, fine relief and roughness.
  new T.TextureLoader().load(new URL('images/enamel.webp',import.meta.url).href,texture=>{
    texture.colorSpace=T.SRGBColorSpace
    texture.wrapS=texture.wrapT=T.MirroredRepeatWrapping
    texture.anisotropy=8
    mat.map=texture
    mat.bumpMap=texture
    mat.bumpScale=.014
    mat.roughnessMap=texture
    mat.needsUpdate=true
    crown.onTextureReady?.()
  })
}
function machine(bolt,joint,crown) {
  const metal=(color,roughness)=>new T.MeshStandardMaterial({color,metalness:.96,roughness,side:T.DoubleSide})
  const titanium=metal(0xa3acb9,.296), polished=metal(0xe2e5ee,.154),inside=metal(0x4c5666,.34)
  const ceramic=new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.33,clearcoat:.49,clearcoatRoughness:.092,metalness:.035,ior:1.54,side:T.DoubleSide})
  porcelain(crown,ceramic)
  // A single turned surface, including the fine pitch and the milled flats.
  const turns=15, pitch=2.26/turns
  const radius=y=>.388-.076*pow(clamp((-y-1.06)/1.42),1.24)
  const profile=(y,a)=>{
    const phase=(y+2.45)/pitch-a/tau
    const flank=phase-Math.floor(phase)
    const crest=ramp(flank,.16,.536)*ramp(flank,.93,.656)
    const fade=ramp(y,-2.50,-2.37)*ramp(y,-.205,-.31)
    const core=radius(y)
    const r=core+(.093+.009*cos(y*2))*crest*fade
    const end=ramp(-y,1.42,1.93)
    const angle=(a+.1+.155*y+tau)%(tau/3)-PI/3
    const cut=.359+.68*pow(1-end,3)-.048*(-y-1.5)
    return Math.min(r,cut/cos(angle))
  }
  const rows=turns*28, N=184
  const geometry=shape(rows+1,N,(j,a)=>{
    const y=-2.5+2.31*j/rows
    return [profile(y,a),y]
  })
  const uv=[],shading=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<N;i++){
    uv.push(i/N,j/rows)
    const y=-2.5+2.31*j/rows
    const light=.61+.39*ramp(profile(y,tau*i/N)-radius(y),-.01,.105)
    shading.push(light,light,light)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(shading,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const alloy=titanium.clone()
  const grains=new Uint8Array(512*512)
  let seed=47
  for(let i=0;i<grains.length;i++){
    seed=(1664525*seed+1013904223)>>>0
    grains[i]=seed>>>24
  }
  const surface=new T.DataTexture(grains,512,512,T.RedFormat)
  surface.wrapS=surface.wrapT=T.RepeatWrapping
  surface.generateMipmaps=true
  surface.magFilter=T.LinearFilter
  surface.minFilter=T.LinearMipMapLinearFilter
  surface.repeat.set(1.5,1.5)
  surface.needsUpdate=true
  alloy.bumpMap=surface
  alloy.vertexColors=true
  alloy.bumpScale=.028
  add(bolt,geometry,alloy)
  lathe(bolt,titanium,[[0,-2.542],[.23,-2.542],[.267,-2.539],[.295,-2.521],[.312,-2.50],[.31,-2.464]],(r,y,a)=>[Math.min(r,profile(y,a)),y])
  lathe(bolt,titanium,[[.372,-.223],[.388,-.19],[.392,-.178],[.412,-.14],[.418,-.129]])
  lathe(bolt,polished,[[.389,-.16],[.448,-.141],[.467,-.119],[.467,-.039],[.457,-.019],[.434,-.003],[.416,0],[.283,0],[.263,-.018],[.255,-.05]])
  lathe(bolt,inside,[[.272,-.031],[.224,-.078],[.224,-.098],[.224,-.6],[.18,-.63],[0,-.63]],(r,y,a)=>[y<-.07?r/cos(a%(PI/3)-PI/6):r,y])
  lathe(joint,polished.clone(),[[0,-.31],[.153,-.31],[.178,-.298],[.195,-.26],[.198,-.04],[.227,0],[.394,.001],[.45,.008],[.464,.027],[.464,.056],[.448,.074],[.421,.094],[.416,.107],[.421,.127],[.457,.266],[.478,.298],[.481,.323],[.462,.336],[.356,.336],[.346,.361],[.292,.701],[.282,.738],[.265,.746],[.14,.746],[.127,.734],[.126,.42],[0,.408]])
  for(let i=0;i<4;i++){
    const y=.39+i*.078,r=.352-.012*i
    lathe(joint,titanium,[[r-.031,y-.018],[r-.002,y-.014],[r,y],[r-.006,y+.012],[r-.03,y+.02]])
  }
}
export function createViewer(container,initial,reduce){
  const canvas=document.createElement('canvas')
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  if (!gl) return null
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.01
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,3,-3,.1,60)
  camera.position.set(0,0,15)
  scene.environment=studio(renderer)
  scene.environmentIntensity=.43
  const key=new T.DirectionalLight(0xfffaf7,2.15)
  key.position.set(-4,6,4)
  const rim=new T.DirectionalLight(0xb6d6ff,3.18)
  rim.position.set(4,3,-4)
  const model=new T.Group(), focus=new T.Group(), bolt=new T.Group(), joint=new T.Group(), crown=new T.Group()
  const occlusion=new T.Color()
  const glint=new T.DirectionalLight(0xffffff,1.6)
  glint.position.set(1.3,4,-.54)
  scene.add(key,rim,glint,model);model.add(focus);focus.add(bolt,joint,crown)
  machine(bolt,joint,crown)
  canvas.className='turntable'
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label','Трёхмерная модель имплантата. Для поворота перетащите модель или нажмите клавиши влево и вправо.')
  canvas.tabIndex=0
  const guide=document.createElement('div')
  guide.className='drag-guide'
  guide.innerHTML='<svg viewBox="0 0 36 26" fill="none" stroke="currentColor" stroke-width="1.3"><ellipse cx="18" cy="13" rx="16" ry="6" transform="rotate(-18 18 13)"/><circle cx="28" cy="5.5" r="2.4" fill="currentColor"/></svg>Поверните модель'
  container.classList.add('live')
  container.append(canvas,guide)
  let width=0,height=0,target=initial,p=initial,az=0,drag=null,rot=0,polar=0,tilt=0,running=false,raf=0,previous=0
  function resize(){
    const w=container.clientWidth,h=container.clientHeight
    if(!w||!h || (w===width&&h===height)) return
    width=w;height=h
    renderer.setPixelRatio(Math.min(2.6,Math.max(1.5,devicePixelRatio),2240/Math.max(w,h)))
    renderer.setSize(w,h,false)
    schedule()
  }
  function draw(ms){
    raf=0
    if(!running || !height)return
    const dt=Math.min(.075,(ms-previous)*.001)
    previous=ms
    const k=reduce.matches?1:1-Math.exp(-dt*11.5)
    p+=(target-p)*k;rot+=(az-rot)*k;tilt+=(polar-tilt)*k
    const time=reduce.matches?0:ms/1000
    const aspect=width/height
    // Continuous dolly with a pause on each piece. Calculate the point
    // of interest in local model space before applying the orbit.
    const lower=ramp(p,.01,.17)-ramp(p,.26,.422)
    const upper=ramp(p,.26,.422)-ramp(p,.555,.71)
    const closeCrown=ramp(p,.555,.71)-ramp(p,.813,.977)
    const whole=ramp(p,.813,.977)
    const spread=1-lower-upper-closeCrown-whole
    const connector=ramp(p,.341,.55), seating=ramp(p,.605,.776)
    // Contact darkening under each shoulder as the parts seat.
    joint.children[0].material.color.copy(occlusion.setHex(0xe2e5ee)).multiplyScalar(1-.35*seating)
    joint.position.y=1.05*(1-connector)
    crown.position.y=joint.position.y+1.64*(1-seating)
    const anchor=1.16*spread-1.21*lower+(.24+.55*joint.position.y)*upper
      +(crown.position.y+1.12)*closeCrown-.193*whole
    focus.position.y=-anchor
    bolt.rotation.y=3.62*ramp(p,.024,.335)+2.14*connector
    joint.rotation.y=-4.1*connector
    model.rotation.order='ZXY'
    model.rotation.z=.43*spread+.56*lower-.13*upper-.23*closeCrown-.44*whole+.013*sin(time)
    model.rotation.x=.355*spread+.51*lower+.118*upper+.782*closeCrown+.34*whole+tilt+.028*sin(time*.84)
    model.rotation.y=.12+rot+p*4.5+.54*ramp(p,.59,.815)+.09*sin(time*.73)
    const fit=(v,h)=>Math.max(v,h/aspect)
    const size=spread*fit(8.36,5.2)+lower*fit(3.73,2.93)+upper*fit(2.62,2.13)
      +closeCrown*fit(3.51,2.92)+whole*fit(5.79,4.74)
    const padding = .156*(spread+whole)
    camera.left=-size*aspect/2;camera.right=-camera.left
    camera.top=size/2-padding;camera.bottom=-size/2-padding
    camera.updateProjectionMatrix()
    guide.style.opacity=String(Math.max(0,(whole+spread)*1.3-.3))
    renderer.render(scene,camera)
    if(!reduce.matches) schedule()
  }
  function schedule(){if(!raf&&running)raf=requestAnimationFrame(draw)}
  crown.onTextureReady=schedule
  new ResizeObserver(resize).observe(container)
  new IntersectionObserver(([entry])=>{
    running=entry.isIntersecting
    if(running){resize();schedule()}
  }).observe(container)
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button)return
    drag={x:e.clientX,y:e.clientY,az,polar}
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor='grabbing'
  })
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return
    az=drag.az+(e.clientX-drag.x)*tau/Math.max(320,width)
    polar=Math.max(-.72,Math.min(.72,drag.polar+(e.clientY-drag.y)*.005))
    schedule()
  })
  canvas.addEventListener('lostpointercapture',()=>{
    drag=null;canvas.style.cursor='';polar=0;schedule()
  })
  canvas.addEventListener('keydown',e=>{
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
    e.preventDefault()
    az+=(e.key==='ArrowRight'?1:-1)*.48
    schedule()
  })
  resize()
  return next=>{target=next;schedule()}
}
