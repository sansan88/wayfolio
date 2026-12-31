#!/usr/bin/env node
// Zählt die Zeichen jedes Felds in resources/store/<sprache>/apple.md, trägt sie ein und meldet zu lange Texte.
const { readdirSync, readFileSync, writeFileSync, existsSync } = require('node:fs')
const { join } = require('node:path')

const root = join(__dirname, '../../resources/store')
let tooLong = false
for (const lang of readdirSync(root)) {
  const file = join(root, lang, 'apple.md')
  if (!existsSync(file)) continue
  const text = readFileSync(file, 'utf8').replace(/<!-- chars: \d+ \/ (\d+) -->(\s*```text\n)([\s\S]*?)\n```/g, (_, limit, open, body) => {
    const n = [...body].length
    if (n > +limit) tooLong = true
    console.log(`${lang}  ${String(n).padStart(4)} / ${limit}  ${n > +limit ? 'ZU LANG  ' : ''}${body.split('\n')[0].slice(0, 50)}`)
    return `<!-- chars: ${n} / ${limit} -->${open}${body}\n\`\`\``
  })
  writeFileSync(file, text)
}
process.exit(tooLong ? 1 : 0)
