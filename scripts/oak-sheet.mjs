// Makes public/wood/oak-sheet.webp from a scan of a real sheet of oak veneer, 183 x 183 cm: node scripts/oak-sheet.mjs <scan.jpg>
// The scan is "Oak Veneer 01" by Poly Haven, CC0: https://polyhaven.com/a/oak_veneer_01 (4K, diffuse). Toned to the oak of the hero.
import sharp from 'sharp'

await sharp(process.argv[2]).resize(2048, 2048).linear([1.12, 1.07, 0.93], [0, 0, 0]).webp({ quality: 60, effort: 6 }).toFile('public/wood/oak-sheet.webp')
