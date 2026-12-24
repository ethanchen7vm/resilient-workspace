const storageKey = 'pulseboard:sample-name'
const projects = ['Invoice AI Copilot', 'Lead Enrichment Pipeline', 'Support Ticket Triage']
export async function preview({ action, name, q }) {
  if (action === 'save') {
    if (!name?.trim()) throw Error('Enter a name')
    localStorage.setItem(storageKey, name.trim())
  }
  if (q === 'invoice') await new Promise((r) => setTimeout(r, 300))
  return {
    name: localStorage.getItem(storageKey) || 'PulseBoard Studio',
    projects: projects.filter((x) => x.toLowerCase().includes(q.toLowerCase())),
  }
}
