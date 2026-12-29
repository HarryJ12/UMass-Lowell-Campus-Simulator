export function setupReports() {
  const form = document.getElementById('bugForm')
  const message = document.getElementById('bugMessage')
  const send = document.getElementById('sendBug')
  const status = document.getElementById('bugStatus')
  function notify(text) {
    status.hidden = !text
    status.textContent = text
  }
  message.oninput = () => {
    send.disabled = !message.value.trim()
    notify('')
  }
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (send.disabled || !message.value.trim()) return
    message.readOnly = send.disabled = true
    send.textContent = 'Sending…'
    notify('')
    try {
      const response = await fetch('/api/bugs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.value.trim() }),
        signal: AbortSignal.timeout(15000),
      })
      if (response.status === 429) {
        notify('Too many reports. Please try again later.')
        return
      }
      if (!response.ok || !(await response.json()).saved) throw Error()
      form.reset()
      form.hidden = true
      notify(
        response.status === 202
          ? 'Thanks! Your report is saved for delivery.'
          : 'Thanks! Your report was sent.',
      )
      if (!form.parentElement.hidden) form.parentElement.querySelector('[data-back]').focus()
    } catch {
      notify('Couldn’t confirm delivery. Check your connection and try again.')
    } finally {
      message.readOnly = false
      send.textContent = 'Send report'
      send.disabled = !message.value.trim()
    }
  }
  return () => {
    if (form.hidden) {
      form.hidden = false
      notify('')
    }
    if (!message.readOnly) message.focus()
  }
}
