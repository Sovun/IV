// Reads every photo under public/gallery and public/lead and writes src/lib/photos.json:
// { path: [width, height, average colour] } with the camera's rotation applied.
// Run it after adding photos: node scripts/photos.mjs
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const out = {}
for (const root of ['gallery', 'lead']) {
  const dir = path.join('public', root)
  for (const f of fs.readdirSync(dir, { recursive: true }).sort()) {
    if (!/\.(jpe?g|png|webp)$/i.test(f)) continue
    const { data, info } = await sharp(path.join(dir, f)).rotate().toBuffer({ resolveWithObject: true })
    const [r, g, b] = await sharp(data).resize(1, 1).removeAlpha().raw().toBuffer()
    out[`/${root}/${f.split(path.sep).join('/')}`] = [info.width, info.height, '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')]
  }
}
fs.writeFileSync('src/lib/photos.json', JSON.stringify(out, null, 0).replace(/\],/g, '],\n'))
console.log(Object.keys(out).length, 'photos')
