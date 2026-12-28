// Workers don't inherit the page import map. Import the same revision
// as the synchronous painter, including when a tab upgrades in place.
const painter = import('./groundPaint.js' + new URL(import.meta.url).search)

let canvas, context
self.onmessage = async ({ data: { id, data } }) => {
  try {
    if (!canvas || canvas.width !== data.width) {
      canvas = new OffscreenCanvas(data.width, data.width)
      context = canvas.getContext('2d')
    }
    const { paintDetail } = await painter
    paintDetail(context, data)
    const image = canvas.transferToImageBitmap()
    self.postMessage({ id, image, ...data.center }, [image])
  } catch {
    self.postMessage({ id })
  }
}
