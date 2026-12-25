// Fotoğraflar ve kişisel yazılar tek şifreli dosyada durur. Anahtar linkin # kısmındadır, sunucuya hiç gitmez.
const aes = anahtar => crypto.subtle.importKey('raw', Uint8Array.from(atob(anahtar), c => c.charCodeAt(0)), 'AES-GCM', false, ['encrypt', 'decrypt'])

export function anahtarUret() {
  for (;;) {
    const a = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace('=', '')
    if (!/[+/]/.test(a)) return a // yalnız harf ve rakam: mesajlaşma uygulamaları linki kesmesin
  }
}

// Biçim: 12 bayt IV + AES-GCM(4 bayt json boyu + json + dosyalar uç uca)
export async function kilitle(bilgi, dosyalar, anahtar) {
  const dizin = {}
  let boy = 0
  for (const ad in dosyalar) { dizin[ad] = [boy, dosyalar[ad].length]; boy += dosyalar[ad].length }
  const json = new TextEncoder().encode(JSON.stringify({ bilgi, dizin }))
  const acik = new Uint8Array(4 + json.length + boy)
  new DataView(acik.buffer).setUint32(0, json.length)
  acik.set(json, 4)
  for (const ad in dosyalar) acik.set(dosyalar[ad], 4 + json.length + dizin[ad][0])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const kapali = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(anahtar), acik)
  const paket = new Uint8Array(12 + kapali.byteLength)
  paket.set(iv); paket.set(new Uint8Array(kapali), 12)
  return paket
}

export async function ac(bayt, anahtar) {
  const acik = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(bayt, 0, 12) }, await aes(anahtar), new Uint8Array(bayt, 12))
  const son = 4 + new DataView(acik).getUint32(0)
  const { bilgi, dizin } = JSON.parse(new TextDecoder().decode(new Uint8Array(acik, 4, son - 4)))
  const dosya = {}
  for (const ad in dizin) dosya[ad] = new Blob([new Uint8Array(acik, son + dizin[ad][0], dizin[ad][1])], { type: 'image/jpeg' })
  return { bilgi, dosya }
}
