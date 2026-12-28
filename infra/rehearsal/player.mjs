// Opens a room, or joins the one given, and stays in it the way the page does: whatever cuts the socket, it goes back to its
// seat. Prints "seated CODE", "closed STATUS", "error KIND" and "moved CODE" as they happen, and ends once there is no seat
// to go back to. Usage: node player.mjs ADDRESS KEY [CODE]. On SIGTERM it gives up its seat.
const [address, key, invited] = process.argv.slice(2)
let seat = null
let socket

function connect() {
  const code = seat?.code ?? invited
  socket = new WebSocket(`ws://${address}/ws${code ? `?room=${code}` : ''}`, { headers: { 'X-Origin-Key': key } })
  socket.onopen = () => {
    const name = 'Rehearsal'
    say(seat ? { type: 'rejoin', ...seat } : invited ? { type: 'join', code: invited, name } : { type: 'create', name })
  }
  socket.onmessage = ({ data }) => hear(JSON.parse(data))
  socket.onclose = ({ code }) => {
    console.log(`closed ${code}`)
    if (!seat || code >= 4000) process.exit()
    setTimeout(connect, 500)
  }
}

function say(message) {
  socket.send(JSON.stringify(message))
}

function hear({ type, code, token }) {
  if (type === 'joined' || type === 'moved') seat = { code, token }
  if (type === 'joined') console.log(`seated ${code}`)
  if (type === 'moved') {
    console.log(`moved ${code}`)
    socket.onclose = null
    socket.close()
    connect()
  }
  if (type === 'error') console.log(`error ${code}`)
  if (type === 'error' && code === 'no_room') process.exit()
}

process.on('SIGTERM', () => say({ type: 'leave' }))
connect()
