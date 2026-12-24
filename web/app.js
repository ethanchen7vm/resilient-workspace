import { preview } from './preview.js'
const $ = (s) => document.querySelector(s)
const local =
  location.hostname === '127.0.0.1' &&
  location.pathname === '/' &&
  !new URLSearchParams(location.search).has('preview')
$('#engine').textContent = local ? 'Local service · SQLite' : 'Browser simulation · sample data'
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const requested = new URLSearchParams(location.search).get('as')
let user = ['owner', 'review', 'south', 'guest'].includes(requested) ? requested : 'owner',
  ar = false,
  state,
  timer,
  seq = 0,
  q = '',
  offline = false
const say = (m) => {
  $('#note').textContent = m
  clearTimeout(timer)
  timer = setTimeout(() => ($('#note').textContent = ''), 3500)
}
const btn = (id, title, primary = false, disabled = false) =>
  '<button id="' +
  id +
  '" ' +
  (disabled ? 'disabled' : '') +
  ' class="' +
  (primary ? 'primary' : '') +
  '">' +
  title +
  '</button>'
const on = (id, f) => {
  let b = $('#' + id)
  if (b)
    b.onclick = async () => {
      try {
        await f()
      } catch (e) {
        say(e.message)
      }
    }
}
const entry = (l, r) =>
  '<div class="row entry"><span>' + l + '</span><span>' + r + '</span></div>'
async function api(action = '', more = {}) {
  const payload = { user, q, action, ...more }
  if (!local) return preview(payload)
  const response = await fetch('/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok) throw Error(data.error || 'Local service unavailable')
  return data
}
async function load(action, more) {
  const id = ++seq
  const s = await api(action, more)
  if (seq !== id) return
  state = s
  pulse(s)
}
function results(s) {
  $('#list').innerHTML = offline
    ? '<div class="alert">Project API unavailable. No cached results displayed.</div>' +
      btn('retry', 'Retry connection')
    : s.projects
        .map((x) =>
          entry(
            '<b>' + x + '</b>',
            '<span class="tag">' + (x.startsWith('Lead') ? 'Paused' : 'Active') + '</span>',
          ),
        )
        .join('') || '<p>No matching projects</p>'
  on('retry', async () => {
    offline = false
    results(await api())
    $('#offline').textContent = 'Simulate outage'
  })
}
function pulse(s) {
  $('#demo').innerHTML =
    '<div class="dashboard"><div class="card"><div class="row"><h2>Projects</h2>' +
    btn('offline', offline ? 'Reconnect' : 'Simulate outage') +
    '</div><input type="search" aria-label="Search projects" placeholder="Search projects…" value="' +
    esc(q) +
    '"><div id="list"></div></div><div class="stack"><div class="card"><small>WORKSPACE SETTINGS</small><form><label>Workspace name<input id="name" required maxlength="55" value="' +
    esc(s.name) +
    '"></label><label><input type="checkbox" id="fail"> Simulate save failure</label><div class="tools">' +
    btn('save', 'Save changes', true) +
    '<button type="reset">Cancel</button></div></form><p id="saved" role="status">Stored · ' +
    esc(s.name) +
    '</p><a href="' +
    esc(location.href) +
    '" target="_blank" rel="noopener">Open in another window ↗</a></div></div></div>'
  results(s)
  $('form').onreset = () => {
    $('#saved').textContent = 'Draft discarded'
  }
  $('input[type=search]').oninput = async (e) => {
    q = e.target.value
    const id = ++seq
    try {
      const r = await api()
      if (seq === id) results(r)
    } catch {
      if (seq === id) {
        offline = true
        results(s)
      }
    }
  }
  on('offline', async () => {
    offline = !offline
    ++seq
    $('#offline').textContent = offline ? 'Reconnect' : 'Simulate outage'
    results(await api())
  })
  $('form').onsubmit = async (e) => {
    e.preventDefault()
    say('')
    $('#save').disabled = true
    try {
      if (offline || $('#fail').checked) throw Error('Save failed · Draft retained')
      const r = await api('save', { name: $('#name').value })
      $('#name').defaultValue = r.name
      $('#saved').textContent = 'Saved · ' + r.name
      say(local ? 'Committed to SQLite' : 'Saved on this browser')
    } catch (e) {
      $('#saved').textContent = e.message
    } finally {
      $('#save').disabled = false
    }
  }
}

load().catch((err) => say(err.message))
