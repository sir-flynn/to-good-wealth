// Opens a room and stays in it. Prints "seated" once in, then the close code when the socket ends.
// Usage: node player.mjs ADDRESS KEY. On SIGTERM it gives up its seat.
const [address, key] = process.argv.slice(2)
const socket = new WebSocket(`ws://${address}/ws`, { headers: { 'X-Origin-Key': key } })
socket.onopen = () => socket.send(JSON.stringify({ type: 'create', name: 'Rehearsal' }))
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data)
  if (message.type === 'joined') console.log('seated')
  if (message.type === 'error') console.log(`error ${message.code}`)
}
socket.onclose = ({ code }) => {
  console.log(`closed ${code}`)
  process.exit()
}
process.on('SIGTERM', () => socket.send(JSON.stringify({ type: 'leave' })))
