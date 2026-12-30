// Share a budget across nested builders. Yield to the browser's paint and media
// tasks, without waiting a whole refresh interval after each batch.
// A posted message lets pending paint tasks run before the next batch.
// A chain of boosted scheduler.yield continuations can starve video paints.
let channel
function postTask(resolve) {
  channel ??= new MessageChannel()
  channel.port1.addEventListener('message', resolve, { once: true })
  channel.port1.start()
  channel.port2.postMessage(null)
}

let lastBreak = 0
export async function yieldIfBusy() {
  if (performance.now() - lastBreak < 10 || typeof window === 'undefined') return
  await new Promise(postTask)
  lastBreak = performance.now()
}
