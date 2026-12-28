const $ = (id) => document.getElementById(id)
export function movementControls(player, switchMode, changed) {
  const st = player.state
  const toast = $('trickToast'),
    count = $('trickCount'),
    splash = $('splash')
  const easing = getComputedStyle(document.documentElement).getPropertyValue('--ease').trim()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  st.onGrind = (m) => {
    const label = (st.mode === 'Bike' ? 'Double Peg' : 'Boardslide') + ' · ' + m + ' m'
    if ($('trickName').textContent !== label) $('trickName').textContent = label
  }
  function clearToast() {
    toast.hidden = true
  }
  st.onTrick = (name, total) => {
    $('trickName').textContent = name
    count.textContent = '×' + total
    toast.hidden = false
    if (!reduced.matches) {
      toast.animate(
        [
          { transform: 'translateY(7px) scale(.91)' },
          { transform: 'translateY(-2px) scale(1.05)', offset: 0.55 },
          { transform: 'none' },
        ],
        { duration: 220, easing },
      )
      count.animate(
        [{ transform: 'skew(-9deg) scale(1.38)' }, { transform: 'skew(-9deg) scale(1)' }],
        { duration: 260, easing },
      )
    }
  }
  st.onComboEnd = clearToast
  st.onSplash = () => {
    clearToast()
    splash.hidden = false
    const fade = splash.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: reduced.matches ? 160 : 540,
      easing,
    })
    fade.onfinish = () => {
      splash.hidden = true
    }
  }
  function syncModes(mode) {
    clearToast()
    const flying = mode === 'Jetpack'
    $('thrust').hidden = !flying
    $('jumps').hidden = flying
    if (flying) $('board').hidden = true
    changed()
    for (const b of document.querySelectorAll('[data-mode]')) {
      b.hidden = mode === 'Walk' ? b.dataset.mode === 'Walk' : b.dataset.mode !== 'Walk'
    }
  }
  st.onMode = syncModes
  // Secondary touches do not reliably synthesize a click while steering.
  function press(button, action) {
    button.onpointerdown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      e.preventDefault()
      action()
    }
    button.onclick = (e) => {
      if (e.detail === 0) action()
    }
  }
  for (const b of document.querySelectorAll('[data-mode]'))
    press(b, () => switchMode(b.dataset.mode))
  press($('jump'), () => player.jump())
  let steering = null
  const stick = $('stick'),
    knob = stick.firstElementChild
  function steer(e) {
    if (steering !== e.pointerId) return
    const box = stick.getBoundingClientRect(),
      x = e.clientX - box.left - box.width / 2,
      y = e.clientY - box.top - box.height / 2
    const d = Math.max(40, Math.hypot(x, y))
    st.dx = x / d
    st.dy = y / d
    stick.classList.toggle('sprinting', st.mode === 'Walk' && Math.hypot(st.dx, st.dy) > 0.83)
    knob.style.transform = 'translate(' + st.dx * 37 + 'px,' + st.dy * 37 + 'px)'
  }
  stick.onpointerdown = (e) => {
    if (steering !== null) return
    e.preventDefault()
    steering = e.pointerId
    stick.setPointerCapture(steering)
    steer(e)
  }
  stick.onpointermove = steer
  function release(e) {
    if (e && e.pointerId !== steering) return
    steering = null
    stick.classList.remove('sprinting')
    st.dx = st.dy = 0
    knob.style.transform = 'none'
  }
  stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = release
  window.addEventListener('blur', () => release())
  for (const [id, dir] of [
    ['up', 1],
    ['down', -1],
  ]) {
    const control = $(id)
    control.onpointerdown = (e) => {
      control.setPointerCapture(e.pointerId)
      st.climb = dir
    }
    control.onlostpointercapture = () => {
      if (st.climb === dir) st.climb = 0
    }
  }
  syncModes(st.mode)
}
