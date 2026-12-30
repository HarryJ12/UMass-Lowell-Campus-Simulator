// Start independently of the game module graph. Nothing in startup waits on media.
const video = document.getElementById('campusLoop')
const loader = document.getElementById('loading')
const wide = matchMedia('(orientation: landscape)')
const scope = new AbortController()
const { signal } = scope
let timeout

function fallback() {
  if (signal.aborted) return
  clearTimeout(timeout)
  video.classList.remove('playing')
  // Same silent 8.175-second loop, encoded as animation for autoplay restrictions.
  loader.classList.add('loopFallback')
}

function playing() {
  if (video.paused) return
  clearTimeout(timeout)
  loader.classList.remove('loopFallback')
  video.classList.add('playing')
}

function start() {
  if (document.hidden) return
  video.muted = true
  video.playsInline = true
  if (wide.matches && video.currentSrc.includes('campus-portrait.mp4')) video.load()
  clearTimeout(timeout)
  timeout = setTimeout(fallback, 1500)
  video.play().then(playing, (error) => {
    if (error.name !== 'AbortError' || video.paused) fallback()
  })
}

video.addEventListener('playing', playing, { signal })
video.addEventListener('error', fallback, { signal })
video.addEventListener('pause', fallback, { signal })
video.addEventListener(
  'waiting',
  () => {
    clearTimeout(timeout)
    timeout = setTimeout(fallback, 1000)
  },
  { signal },
)
wide.addEventListener('change', start, { signal })
document.addEventListener('visibilitychange', start, { signal })
loader.addEventListener(
  'click',
  () => {
    if (video.paused) start()
  },
  { signal },
)
start()

export function releaseVideo() {
  if (signal.aborted) return
  scope.abort()
  clearTimeout(timeout)
  loader.classList.remove('loopFallback')
  video.hidden = true
  video.pause()
  video.replaceChildren()
  video.removeAttribute('src')
  video.load()
}
