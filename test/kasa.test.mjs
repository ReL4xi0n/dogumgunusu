import test from 'node:test'
import assert from 'node:assert/strict'
import { anahtarUret, kilitle, ac } from '../js/kasa.js'

const bilgi = { yazi: { a: 'ğüşıöç İ' } }
const dosyalar = { 'bir.jpg': new Uint8Array([1, 2, 3]), 'bos.jpg': new Uint8Array(), 'iki.jpg': new Uint8Array(5000).fill(7) }

test('kilitlenen paket aynı içerikle açılır', async () => {
  const k = anahtarUret(), p = await ac((await kilitle(bilgi, dosyalar, k)).buffer, k)
  assert.deepEqual(p.bilgi, bilgi)
  for (const ad in dosyalar) assert.deepEqual(new Uint8Array(await p.dosya[ad].arrayBuffer()), dosyalar[ad])
})
test('yanlış, eksik ya da boş anahtar ve bozuk paket reddedilir', async () => {
  const k = anahtarUret(), p = await kilitle(bilgi, dosyalar, k)
  for (const kotu of [anahtarUret(), k.slice(0, -1), k.slice(0, -2), k.slice(0, 22), '', '%%%']) await assert.rejects(ac(p.buffer, kotu), `kabul etti: ${kotu.length}`)
  const bozuk = p.slice(); bozuk[bozuk.length >> 1] ^= 1
  await assert.rejects(ac(bozuk.buffer, k))
  await assert.rejects(ac(new ArrayBuffer(5), k))
})
test('anahtar link sonunda kesilmeyecek harflerden oluşur', () => {
  const uretilen = Array.from({ length: 200 }, anahtarUret)
  for (const k of uretilen) assert.match(k, /^[A-Za-z0-9]{43}$/)
  assert.equal(new Set(uretilen).size, 200)
})
