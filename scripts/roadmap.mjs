import { readFileSync, writeFileSync } from 'node:fs'

// Verification is recorded by the reviewer at the detailed entry, never inferred from a test run.
const file = new URL('../docs/ROADMAP.md', import.meta.url)
const original = readFileSync(file, 'utf8')
const entries = new Map()
function register(id, batch, checked) {
  if (entries.has(id)) throw new Error(`Duplicate detail for ${id}`)
  entries.set(id, { batch, checked: Boolean(checked) })
}

for (const [, done, id, batch] of original.matchAll(/(✅ )?([BEI]\d+|5\.1[ab]) · Batch (\d+)/g)) {
  register(id, batch, done)
}
for (const [, id, done, batch] of original.matchAll(/^### (5\.\d+) .+\n\n\*\*(✅ )?Batch (\d+)\*\*$/gm)) {
  register(id, batch, done)
}

let next
let count = 0
const rows = original.replace(/^\| (?:✅ )?\*\*(\d+)\*\* \| ([^|]+) \| (.+) \|$/gm, (_, batch, scope, steps) => {
  count++
  let complete = true
  const items = steps.split(' → ').map(step => {
    const id = step.replace(/^✅ /, '')
    const item = entries.get(id)
    if (item?.batch !== batch) throw new Error(`Check the detail and batch assignment for ${id} in Batch ${batch}`)
    entries.delete(id)
    if (item.checked) return '✅ ' + id
    complete = false
    next ??= `Batch ${batch}, starting with ${id} (${scope}).`
    return id
  })
  return `| ${complete ? '✅ ' : ''}**${batch}** | ${scope} | ${items.join(' → ')} |`
})
if (!count || entries.size || !rows.includes('**Next** — ')) {
  throw new Error(`Check roadmap structure. Unassigned items: ${[...entries.keys()].join(', ')}`)
}
const result = rows.replace(/^\*\*Next\*\* — .*$/m, () => '**Next** — ' + (next ?? 'All batches verified.'))
if (result !== original) writeFileSync(file, result)
console.log(next ?? 'All batches verified.')
