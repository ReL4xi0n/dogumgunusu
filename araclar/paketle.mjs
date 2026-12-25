// icerik/film.json + orada adı geçen fotoğraflar -> paket.bin   (çalıştır: node araclar/paketle.mjs)
import { readFile, writeFile } from 'node:fs/promises'
import { anahtarUret, kilitle } from '../js/kasa.js'

const kok = new URL('../', import.meta.url), icerik = new URL('icerik/', kok), anahtarYeri = new URL('anahtar.txt', icerik)
// 'wx': var olan anahtarın üstüne asla yazılmaz, yoksa paylaşılmış link ölür
await writeFile(anahtarYeri, anahtarUret(), { flag: 'wx' }).catch(e => { if (e.code !== 'EEXIST') throw e })
const anahtar = (await readFile(anahtarYeri, 'utf8')).trim()
const bilgi = JSON.parse(await readFile(new URL('film.json', icerik), 'utf8')), dosyalar = {}
for (const ad of bilgi.foto) for (const son of ['.jpg', '-R.jpg']) dosyalar[ad + son] = await readFile(new URL(ad + son, icerik)) // R: fotoğrafın neresi gerçek kalır
dosyalar['kutlu.webp'] = await readFile(new URL('kutlu.webp', icerik)) // "İyi ki doğdun" yazısının kabartma haritası
const paket = await kilitle(bilgi, dosyalar, anahtar)
await writeFile(new URL('paket.bin', kok), paket)
console.log(`paket.bin: ${bilgi.foto.length} fotoğraf, ${Math.round(paket.length / 1024)} KB. Link sonu icerik/anahtar.txt içinde.`)
