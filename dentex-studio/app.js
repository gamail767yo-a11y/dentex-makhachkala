(() => {
  const $ = (selector, parent = document) => parent.querySelector(selector)
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)]
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const hero = $('.hero'), studio = $('.studio'), header = $('#mast')
  const navigation = $$('nav a'), menu = $('.menu-toggle')
  const sections = navigation.map(a => $(a.hash))
  const clamp = n => Math.min(1,Math.max(0,n))

  const pin = $('.pin-wrap'), progressBar = $('#progress')
  const paper = $('#about'), rows = $$('.row')
  const smooth = t=>t*t*(3-2*t)
  let smoothScroll
  function setupWheel() {
    smoothScroll?.destroy()
    smoothScroll = null
    if (!reduce.matches && window.Lenis) {
      smoothScroll = new Lenis({lerp:.1,autoRaf:true,prevent:()=>dialog.open})
    }
  }
  $$('a[href^="#"]').forEach(link=>link.addEventListener('click', event=>{
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !smoothScroll) return
    const section = $(link.hash)
    if (!section) return
    event.preventDefault()
    if (location.hash !== link.hash) history.pushState(null,'',link.hash)
    smoothScroll.scrollTo(section,{ duration:1.15, easing:t=>1-Math.pow(1-t,4),onComplete:()=>{
      section.tabIndex = -1
      section.focus({preventScroll:true})
    }})
  }))
  function toggleMenu(open) {
    header.classList.toggle('open',open)
    menu.setAttribute('aria-expanded',open)
    menu.setAttribute('aria-label',open ? 'Закрыть меню' : 'Открыть меню')
  }
  menu.addEventListener('click',()=>toggleMenu(!header.classList.contains('open')))
  document.addEventListener('click',event=>{
    if (!event.target.closest('.menu-toggle')) toggleMenu(false)
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('open')) {
      toggleMenu(false)
      menu.focus()
    }
  })
  header.addEventListener('focusout', e=>{
    if (!header.contains(e.relatedTarget)) toggleMenu(false)
  })

  const slides = [
    ['Улыбка','начинается','с заботы',0,0],
    ['Восстановим','вашу','улыбку',5,47],
    ['Лечим зубы','с самого','детства',3,-12]
  ]
  const models = $$('.model'), counter = $('.track span'), bookHero = $('.hero .cta')
  let active = 0
  function slide(direction) {
    active = (active + direction + slides.length) % slides.length
    const [first,second,accent,service,angle] = slides[active]
    const h1 = $('h1')
    h1.innerHTML = '<span><b>'+first+'</b></span> <span><b>'+second+'</b></span> <span><em>'+accent+'</em></span>'
    models.forEach((m,i)=>m.classList.toggle('active',i === active))
    hero.style.setProperty('--slide',active)
    $('.orbit').style.transform = 'rotate('+(angle-24)+'deg)'
    counter.textContent = '0'+(active+1)
    bookHero.dataset.book = String(service)
  }
  $$('.slider button').forEach((button,i)=>button.addEventListener('click',()=>slide(i?1:-1)))
  hero.addEventListener('keydown', e=>{
    if (e.key === 'ArrowRight') slide(1)
    if (e.key === 'ArrowLeft') slide(-1)
  })
  let drag
  hero.addEventListener('pointerdown', event=>{
    if (!event.isPrimary || event.button || event.target.closest('button,a')) return
    drag = {x:event.clientX,y:event.clientY}
    hero.setPointerCapture(event.pointerId)
  })
  hero.addEventListener('pointercancel',()=>{ drag=null })
  hero.addEventListener('pointerup',event=>{
    if (!drag) return
    const delta = event.clientX - drag.x
    if (Math.abs(delta)>45 && Math.abs(event.clientY - drag.y)<Math.abs(delta)*.85) slide(delta<0 ? 1 : -1)
    drag = null
  })

  const target = {x:0,y:0}, current = {x:0,y:0}
  let pointerFrame
  function follow() {
    pointerFrame = 0
    if (reduce.matches) return
    for (const key of ['x','y']) {
      current[key] += (target[key] - current[key]) * .065
      studio.style.setProperty('--p'+key,current[key].toFixed(4))
    }
    if (Math.abs(target.x-current.x)+Math.abs(target.y-current.y)>.001)
      pointerFrame = requestAnimationFrame(follow)
  }
  hero.addEventListener('pointermove',e=>{
    if (reduce.matches || e.pointerType !== 'mouse') return
    target.x = 2*e.clientX / innerWidth - 1
    target.y = 2*e.clientY / innerHeight - 1
    if (!pointerFrame) follow()
  })
  hero.addEventListener('pointerleave',()=>{
    target.x = target.y = 0
    if (!pointerFrame) follow()
  })

  $$('.opener').forEach(button=>{
    function expand(trigger, value) {
      trigger.setAttribute('aria-expanded',value)
      document.getElementById(trigger.getAttribute('aria-controls')).inert = !value
    }
    button.addEventListener('click',()=>{
      const other = button.closest('.services')?.querySelector('[aria-expanded=true]')
      if (other && other !== button) expand(other,false)
      expand(button,button.getAttribute('aria-expanded') !== 'true')
    })
  })
  const dialog = $('#booking'), topic = $('#topic')
  function updateLink(){
    const interest = topic.selectedIndex ? ' Интересует услуга «'+topic.value+'».' : ''
    $('.chat').href = 'https://wa.me/79280485515?text='+encodeURIComponent('Здравствуйте! Хочу записаться на приём в Dentex.'+interest+' Подскажите, пожалуйста, ближайшее свободное время.')
  }
  setupWheel()
  window.addEventListener('dentex-step',event=>{
    if (smoothScroll) smoothScroll.scrollTo(event.detail,{duration:1.05,easing:t=>1-Math.pow(1-t,3)})
    else window.scrollTo({top:event.detail,behavior:'instant'})
  })
  dialog.addEventListener('close',()=>smoothScroll?.start())
  topic.addEventListener('change',updateLink)
  $$('[data-book]').forEach(b=>b.addEventListener('click',()=>{
    topic.selectedIndex = Number(b.dataset.book)
    updateLink()
    smoothScroll?.stop()
    dialog.showModal()
  }))
  $('.close').addEventListener('click',()=>dialog.close())
  dialog.addEventListener('click',e=>{ if (e.target===dialog) dialog.close() })

  const reader = $('.reader')
  reader.innerHTML = reader.innerHTML.split(/(<\/?em>|\s+)/).map(s=>
    !s.trim() || s.includes('<') ? s : '<span>'+s+'</span>').join('')
  const words = $$('span',reader), crops = $$('.crop'), end = $('.end-mark')
  $$('.end-mark span').forEach((s,i)=>s.style.transitionDelay=(i*.055)+'s')
  const reveal = new IntersectionObserver(entries=>{
    entries.forEach(({target,isIntersecting})=>{
      if (isIntersecting) {
        target.classList.remove('waiting')
        target.classList.add('visible')
        reveal.unobserve(target)
      }
    })
  })
  $$('[data-in],.end-mark').forEach(el=>{
    if (el.getBoundingClientRect().top > innerHeight && !reduce.matches) el.classList.add('waiting')
    reveal.observe(el)
  })
  let frame, activeLink
  function render(){
    frame = 0
    const height = innerHeight, y = scrollY
    const bottom = y+height >= document.documentElement.scrollHeight - 4
    const index = bottom ? sections.length-1 : sections.findLastIndex(el=>el.getBoundingClientRect().top <= height*.3)
    if (index!==activeLink) {
      navigation.forEach((a,i)=> i===index ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'))
      activeLink = index
    }
    header.classList.toggle('solid',y>28)
    const maxScroll = document.documentElement.scrollHeight-height
    progressBar.style.transform='scaleX('+clamp(y/maxScroll)+')'
    if (reduce.matches) return
    if (y <= hero.offsetHeight+height*.25) {
      const overflow = Math.max(0,pin.offsetHeight-height)
      const distance = Math.max(1,hero.offsetHeight-pin.offsetHeight)
      const t = (y-overflow)/distance
      const params = {
        'slide-out':smooth(clamp(t*1.55)),
        center:smooth(clamp(t*1.18)),
        brand:smooth(clamp((t-.24)*1.67)),
        zoom:clamp(t*.6),
        depart:smooth(clamp((t-.96)*.76))
      }
      hero.style.setProperty('--offset',-overflow+'px')
      for (const [key,value] of Object.entries(params)) hero.style.setProperty('--'+key,value.toFixed(4))
      hero.classList.toggle('flying',params['slide-out']>=.999)
      paper.style.setProperty('--arch',Math.round(smooth(clamp((paper.getBoundingClientRect().top+3)/height))*Math.min(innerWidth*.105,115))+'px')
    }
    for (const row of rows) {
      const top = row.parentNode.getBoundingClientRect().top+row.offsetTop
      const ratio = clamp((top-height*.68)/(height*.36))
      row.style.setProperty('--row-rise',Math.round(smooth(ratio)*54)+'px')
    }
    const bounds = reader.getBoundingClientRect()
    if (bounds.top<height && bounds.bottom>0) {
      const progress = clamp((height*.92-bounds.top)/(height*.45))
      words.forEach((word,i)=>word.style.opacity = .28+.72*clamp(progress*words.length-i+1))
    }
    for (const crop of crops) {
      const b = crop.getBoundingClientRect()
      if (b.top<height && b.bottom>0) {
        const p = (height-b.top)/(height+b.height)
        crop.style.setProperty('--clip', (27*(1-smooth(clamp(p*2.8)))).toFixed(2)+'%')
        $('img',crop).style.transform = 'translate3d(0,'+(12*p-6)+'%,0) scale('+(1.22-.095*p)+')'
      }
    }
  }
  function schedule() {if (!frame) frame=requestAnimationFrame(render)}
  addEventListener('scroll',schedule,{passive:true})
  addEventListener('resize',()=>{schedule();if(innerWidth>960)toggleMenu(false)})
  new IntersectionObserver(([entry])=>pin.classList.toggle('outside',!entry.isIntersecting)).observe(pin)
  document.fonts.ready.then(schedule)
  reduce.addEventListener('change',()=>{
    setupWheel()
    hero.classList.remove('flying')
    crops.forEach(crop=>$('img',crop).style.transform='')
    schedule()
  })
  render()
})()
