import { DatabaseSync } from 'node:sqlite'

/** Open one isolated local lab. Identities and events are synthetic. */
export function openService(path = ':memory:') {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;')
  const get = (sql, ...args) => db.prepare(sql).get(...args)
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  const write = (sql, ...args) => db.prepare(sql).run(...args)
  const fail = (message, status = 400) => {
    throw Object.assign(new Error(message), { status })
  }
  db.exec(
    "CREATE TABLE IF NOT EXISTS workspace(id INTEGER PRIMARY KEY, name TEXT NOT NULL);INSERT OR IGNORE INTO workspace VALUES(1,'PulseBoard Studio')",
  )
  const projects = ['Invoice AI Copilot', 'Lead Enrichment Pipeline', 'Support Ticket Triage']
  function run({ action = '', name, q = '' }) {
    if (action === 'save') {
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 55)
        fail('Use 1 to 55 characters')
      write('UPDATE workspace SET name=? WHERE id=1', name.trim())
    } else if (action !== '') fail('Unknown action')
    return {
      name: get('SELECT name FROM workspace WHERE id=1').name,
      projects: projects.filter((x) => x.toLowerCase().includes(String(q).toLowerCase())),
    }
  }
  return { run, close: () => db.close() }
}
