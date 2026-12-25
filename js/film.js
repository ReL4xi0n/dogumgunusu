// Hikâye. Tek senaryo, sırayla beklenen adımlar; D'yi değiştirir, cizim.js D'ye bakıp çizer.
import { kur, yaziHazir } from './cizim.js'
import { ac } from './kasa.js'
import * as ses from './ses.js'

const SAG = .67 // harita, pasta ve büyük Dünya sahnenin sağında durur, yazı solunda
const BAS = {
  egim: 90, uzak: 4.76, hedef: 0, don: 0, mx: .5, my: .5, // harita kamerası: 90° tepeden, 0° yandan; haritanın ortası sahnenin neresinde
  yuk: 0, dolgu: 0, pasta: 0, plak: 0, karart: 0, // kat kalınlığı, dolu tepe, tepeden pastaya, tabak, karanlık
  egri: 0, egriGor: 0, say: -9, ag: 0, gok: 1, // çizilen yıl sayısı ve parlaklığı, çizgileri sayan ışık, enlem-boylam ağı, yıldızlar
  acik: 1, serit: 1.3, ilk: 0, ileri: 0, kolBas: 0, kolUc: 0, // yol: 1 düz, 0 sarılıp halka olmuş; eni; ilk yılı; önündeki kesik kısım; katılan ikinci yol
  gez: 0, on: 0, sil: 0, sis: 1, // kameranın yoldaki yeri, Dünya ortanın ne kadar sağında, fotoğrafların dağılması, son fotoğrafın bozuk kenarı
  kx: 0, ky: .05, kr: 4.4, kgor: 1, boylam: -120, enlem: -25, anadolu: 0, dalga: 0, kivilcim: 0, // büyük Dünya, inen yolcu
  adaIn: 0, adaBoylam: -120, adaEnlem: -25, // kapaktaki takımada: ne kadarı su altında, nerede
  tur: 0, kucuk: 0, zirve: 0, havada: 0, ex: 0, ey: 0, // küçük Dünya: tamamlanan tur, büyüklük, yoldan tepeye, süzülme, kayma
  mum: 0, kutlu: 0, yildiz: 0, burc: 0, gokY: .60, gokGor: 1, // mumlar, dumandan doğan yıldızlar, onları birleştiren çizgi, göğün yeri ve parlaklığı
}
// Yol: [fotoğraf, yolun neresinde (yaş), üstte 1 altta -1, boyu], [rakamın yeri, rakam]; durak: [yaş, ek genişlik, taban, genlik]
const durak = f => f.map(([, t, yon]) => [t, 1.05, -.09 * yon, .12]) // fotoğrafın yanında yıl genişler, yol ona yer açar
const F1 = [['f1', .5, 1, .56], ['f2', 6, -1, .56], ['f3', 9.5, 1, .56], ['f4', 12, -1, .56], ['f5', 16.5, 1, .56], ['f6', 19, -1, .56]]
const F2 = [['f8', 20, -1, .54], ['f12', 21.5, 1, .42], ['f9', 23, -1, .56], ['f11', 24.5, 1, .42], ['f7', 26, -1, .60]]
const YOL = {
  taban: [.36, .135, .145], foto: F1, rakam: [[8.45, '9'], [11.45, '12'], [15.46, '16'], [18.5, '19']], kol: [17.3, 18.93, .52, .09],
  durak: [...durak(F1), [8.45, .30, -.05, .03], [11.45, .35, -.03, .02], [15.46, .55, -.05, .03], [17.5, 1.25, -.04, .06], [18.35, 1.25, 0, .04]],
}
const YENI = { taban: [.40, .12, 0], foto: F2, rakam: [], kol: [0, 1, 0, 0], durak: durak(F2) } // 20. tur

const D = {}, $ = s => document.querySelector(s)
const link = new URLSearchParams('k=' + location.hash.slice(1)) // #anahtar  (kontrol için: #anahtar&t=12)
const sar = link.has('t'), sakin = matchMedia('(prefers-reduced-motion: reduce)').matches
let cizer, yazi, kisi, saat = 0, durdu = true, onceki = 0, kayip = 0
const isler = new Set(), isinma = []

// ---- saat ----
const yumusak = x => x * x * (3 - 2 * x), dogru = x => x, hizlan = x => x * x, yavasla = x => 1 - (1 - x) ** 2.4
const oranli = (a, b) => x => { const r = b / a; return (r ** yumusak(x) - 1) / (r - 1) } // büyüklük her an aynı oranda değişir
const kisitla = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), gecis = (a, b, x) => yumusak(kisitla((x - a) / (b - a)))
function adim(dt) { saat += dt; for (const is of [...isler]) is(dt) }
function surekli(is) { isler.add(is); return () => isler.delete(is) }
function git(hedef, sn, egri = yumusak) {
  const t0 = saat, ilk = {}
  for (const k in hedef) ilk[k] = D[k]
  return new Promise(bitti => {
    const dur = surekli(() => {
      const x = Math.min(1, (saat - t0) / sn), y = egri(x)
      for (const k in hedef) D[k] = ilk[k] + (hedef[k] - ilk[k]) * y
      if (x === 1) { dur(); bitti() }
    })
  })
}
const bekle = sn => git({}, sn)

// ---- sahne ----
const dik = matchMedia('(orientation:portrait) and (max-width:600px)') // telefon dik: sahneyi CSS 90° çevirmiş demektir
const yeri = e => { if (dik.matches) return [e.clientY, innerWidth - e.clientX]; const k = $('#sahne').getBoundingClientRect(); return [e.clientX - k.left, e.clientY - k.top] }
const yari = () => $('#sahne').clientWidth / 2 / cizer.birim() // sahnenin yarı eni, ekran birimiyle
const goster = (s, v = true) => $(s).classList.toggle('yok', !v)
function goruntule() {
  cizer.ciz(D, saat)
  $('#yol').style.transform = `translateX(${$('#sahne').clientWidth * D.mx - cizer.kayma()}px)`
}

// ---- yazılar ----
async function yaz(metin = '', buyuk = false) {
  const p = $('#anlat')
  if (p.textContent) { p.classList.add('git'); await bekle(.35) }
  p.replaceChildren(...metin.split(/ |(\n)/).filter(Boolean).flatMap((k, i) => { if (k === '\n') return document.createElement('br'); const s = document.createElement('span'); s.textContent = k; s.style.setProperty('--i', i); return [s, ' '] }))
  p.classList.toggle('buyuk', buyuk); p.classList.remove('git')
}
function ipucu(metin, sinif = '') { $('#ipucu').textContent = metin; $('#ipucu').className = 'dipnot ' + (metin ? sinif : 'yok') }
function basilsin(metin, sinif = '') { // film düğmeye basılmasını bekler
  const d = $('#dugme'); d.textContent = metin; d.className = sinif
  return new Promise(tamam => { if (sar && metin !== 'Baştan izle') return tamam(); d.onclick = tamam }).then(() => goster('#dugme', false))
}
function etiketle(liste) { // [yazı, [x, y]] çiftleri, haritanın üstünde
  $('#etiketler').replaceChildren(...liste.map(([metin, [x, y]]) => {
    const s = document.createElement('span'); s.className = 'dipnot etiket'; s.textContent = metin; s.style.cssText = `left:${x}px;top:${y}px`; return s
  }))
  goster('#etiketler')
}

// ---- yol ----
// yazilar: [metin, yolun neresinde, yükseklik, sınıf, yana kayma, hangi yaşta görünsün]; olaylar: [yaş, iş]
function yolKur(yol, yazilar, olaylar) { // her karede: kamera Dünya'yı izler, fotoğraf ve rakam yaklaşınca belirir
  const X = t => cizer.yolX(t, yol)[0]
  D.yol = yol
  const yan = yazilar.map(([metin, t, y, sinif = 'serif', dx = 0, yas]) => {
    const s = document.createElement('span'), x = X(t) + dx
    s.textContent = metin; s.className = sinif + ' yok'; s.style.left = `calc(var(--u)*${x})`; s.style.top = `calc(var(--u)*${-y})`
    return [s, x, yas]
  })
  $('#yol').replaceChildren(...yan.map(y => y[0])); goster('#yol')
  for (const y of yan) y[1] += y[0].offsetWidth / cizer.birim() * (y[0].classList.contains('sol') ? 1 : .5) // sağ ucu: yazı ekrana bütünüyle girince belirir
  const foto = yol.foto.map(([ad, t, yon, boy]) => [ad, X(t), yon * .12, boy])
  let sira = 0
  return surekli(() => {
    const x = X(D.tur); D.gez = x - D.on; D.egri = D.tur
    D.fotolar = D.sil < 1 ? foto.map(([ad, fx, y, boy]) => {
      const u = fx - x, e = u > 0 ? -1.1 + 1.68 * gecis(1.25, .12, u) : .58 - 1.68 * gecis(-.75, -1.55, u) // yaklaşınca toparlanır, geride kalınca dağılır
      return [ad, fx - D.gez, y, boy, (e - (ad === D.silinen ? .42 * D.sis : 0)) * (1 - D.sil) - 1.1 * D.sil]
    }) : []
    D.rakamlar = yol.rakam.flatMap(([t, r]) => { const rx = X(t); return [...r].map((h, i) => [rx + (i - (r.length - 1) / 2) * .215, .265, +h, .5 - .5 * gecis(.95, .15, rx - x) * (1 - D.sil), .43, .375 + .42 * r / 19]) })
    const sag = yari() + D.gez - .06
    for (const [s, sx, yas] of yan) s.classList.toggle('yok', yas ? D.tur < yas : sx > sag)
    while (olaylar[sira] && D.tur >= olaylar[sira][0]) olaylar[sira++][1]()
  })
}
function yolAl(son, hiz) { // yol eşit hızla akar, fotoğrafın yanında yavaşlar, sonunda durur
  const X = t => cizer.yolX(t, D.yol), sonX = X(son)[0], t0 = saat
  return new Promise(bitti => {
    const dur = surekli(dt => {
      const [x, , , , yakin] = X(D.tur), v = Math.min((hiz - .25 * yakin) * gecis(-.1, 1.4, saat - t0), (sonX - x) * 1.6 + .015)
      D.tur = Math.min(son, D.tur + dt * v * .001 / (X(D.tur + .001)[0] - x))
      if (D.tur === son) { dur(); bitti() }
    })
  })
}

// ---- sahneler ----
const TUR_NOTASI = [53, 55, 57, 58, 60, 62, 64, 65, 67, 69, 70, 72, 74, 76, 77, 79, 81, 82, 84] // fa majör, yılda bir basamak
const cal = (liste, siddet, sure = 3) => { for (const [an, ...notalar] of liste) for (const n of notalar) ses.nota(n, { an, siddet, sure }) } // [saniye, notalar...]

async function dunyaya() { // kamera takımadalardan yükselir, Dünya bütün görünür, Anadolu'ya iner
  ses.ped([41, 48, 57, 60], 9, .28); cal([[2.5, 65], [4, 69], [5.3, 72], [6.9, 67]], .3, 4)
  if (sakin) { goster('#tuval', false); await bekle(.8); Object.assign(D, { kr: .43, mx: SAG, ky: 0, boylam: -20 }); goster('#tuval'); git({ boylam: 35, enlem: 30 }, 6) } else {
    git({ kr: .43 }, 4.6, oranli(D.kr, .43)); git({ mx: SAG, ky: 0 }, 4.6)
    bekle(.7).then(() => git({ boylam: 35, enlem: 30 }, 6.7))
  }
  await bekle(2.8); yaz(yazi.tarih)
  await bekle(2.4); yaz(yazi.donus)
  await bekle(3)
  ses.ped([38, 50, 57, 65], 8, .3); cal([[.7, 69], [1.9, 74], [3, 72]], .3, 4)
  git({ kr: 1.7, enlem: 39 }, 3.6); git({ anadolu: 1 }, 3.6, hizlan)
  await bekle(1.6); yaz(yazi.yolcu)
  await bekle(1.2); ses.efekt('kivilcim', { an: 1.1 }) // sesi .4 sn sonra yere değer, çizimi 1.5. saniyede
  await git({ kivilcim: 1 }, 1.5, dogru)
  cal([[0, 65, 77]], .45, 4)
  await git({ dalga: 1 }, 2.4, dogru)
}

async function yola() { // Dünya küçülür, yolun başına konar ve yürür: her dalga bir yıl
  yaz(); git({ anadolu: 0 }, 1.4)
  const kat = (t, notalar, sure) => [t, () => ses.ped(notalar, sure, .25)]
  const dur = yolKur(YOL, [
    ...F1.slice(0, 5).map(([ad, t]) => [yazi[ad], t, -.375, 'serif sol', .34, t < 1 && .04]),
    [yazi.ortak[0], 17.80, .36], [yazi.ortak[1], 18.17, .36], [yazi.ortak[2], 18.52, -.375],
    [yazi.nokta, 19, .30, 'serif sol', .40, 18.93], [yazi.koordinat, 19, .20, 'dipnot sol', .40, 18.97], ['Parmağınla sil', 19, -.16, 'dipnot sol sil', .40, 19],
    ...TUR_NOTASI.map((_, i) => i + 1).filter(n => ![4, 5, 6, 7, 8, 9, 11, 12, 15, 16, 19].includes(n)).map(n => { const [, b, g, h] = cizer.yolX(n, YOL); return [n, n, b + g + (h > .1 ? -.075 : .075), 'dipnot', 0, n - .8] }), // sayı ilmeğin içinde, ilmek yoksa tepenin üstünde
  ], [
    kat(0, [41, 53, 57, 60], 9), kat(4.6, [38, 50, 57, 62], 9), kat(8.5, [46, 53, 58, 62], 8), kat(11.1, [43, 55, 58, 62], 8.5), kat(15.3, [45, 52, 57, 60], 9),
    kat(17.1, [46, 53, 58, 65], 8), [18.1, () => git({ on: Math.min(0, yari() - 1.08) }, 6)], kat(18.35, [48, 55, 60, 64], 6),
  ])
  let n = 0
  const nota = surekli(() => { // her tepede yılın notası, geniş yılların dibinde bir oktav altı
    while (D.tur >= (n + 1) / 2) { n++; if (n % 2 === 0) ses.nota(TUR_NOTASI[n / 2 - 1], { siddet: .40 + n * .006, sure: 3 }); else if (cizer.yolX(n / 2, YOL)[4] > .5) ses.nota(TUR_NOTASI[(n - 1) / 2] - 12, { siddet: .26, sure: 3 }) }
    D.kolUc = D.tur < 17.42 ? 0 : kisitla((D.tur - 17.42) / 1.5)
  })
  Object.assign(D, { on: -.42, sil: 1 }); bekle(1.9).then(() => git({ sil: 0 }, 1.6)) // ilk fotoğraf Dünya küçüldükten sonra belirir
  git({ mx: .5, kx: D.on, ky: cizer.yolda(0, YOL)[1], enlem: 20 }, 2.6); git({ kr: .037 }, 2.6, oranli(D.kr, .037)).then(() => { D.kgor = 0 })
  bekle(2.3).then(() => git({ kucuk: .8 }, .35)); bekle(.9).then(() => git({ ag: 1, gok: .8, egriGor: 1 }, 2.4))
  await bekle(2.5); git({ on: .22 }, 9)
  await yolAl(19, .55)
  ses.ped([41, 53, 60, 69], 11, .32); cal([[0, 60, 81], [.8, 62, 79], [1.6, 65, 77], [2.4, 67, 74], [3.2, 69, 72], [4.4, 65, 69]], .36) // iki ses iki uçtan gelip buluşur
  await silinsin(); await bekle(2.6)
  nota(); return dur
}

function silinsin() { // son fotoğrafın harflere bozulmuş kenarı parmakla silinir; dokunulmazsa kendiliğinden düzelir
  const s = $('#sahne'), t0 = saat
  let son = null, alan = 0
  const birak = () => { son = null }
  const sil = e => {
    const [x, y] = yeri(e), U = cizer.birim(), [, fx, fy, b] = D.fotolar.find(f => f[0] === D.silinen)
    const u = ((x - s.clientWidth * D.mx) / U - fx) / b + .5, v = ((s.clientHeight * (1 - D.my) - y) / U - fy) / b + .5
    if (son) { const yol = Math.hypot(u - son[0], v - son[1]); alan += Math.min(yol, .3); for (let k = 0; k < 1; k += .25) cizer.sil(u + (son[0] - u) * k, v + (son[1] - v) * k) }
    son = [u, v]
  }
  const olay = f => { for (const [ad, is] of [['pointerdown', sil], ['pointermove', sil], ['pointerup', birak], ['pointercancel', birak]]) s[f](ad, is) }
  olay('addEventListener')
  return new Promise(tamam => {
    const dur = surekli(() => {
      if (!(sar || alan > 2.4 || saat - t0 > (alan ? 9 : 5))) return
      dur(); olay('removeEventListener'); $('#yol .sil').hidden = true; git({ sis: 0 }, 1.4).then(tamam)
    })
  })
}

async function profil(yolDur) { // yol sondan başa sarılır, 19 halka bir harita olur
  goster('#yol', false); git({ kolBas: 1 }, 1.3, hizlan); git({ sil: 1 }, 1.5).then(() => { yolDur(); D.fotolar = [] })
  await bekle(1.1)
  TUR_NOTASI.forEach((n, i) => ses.nota(n, { an: .5 + (18 - i) * .235, siddet: .24, sure: 2 })) // yıllar geri sayar gibi
  git({ zirve: 1, havada: 1 }, 3.4); git({ mx: SAG }, 5)
  await git({ acik: 0 }, 5.2, dogru); D.rakamlar = []
  ses.kis(0, .9)
  etiketle([5, 10, 15].map(n => [n, cizer.egriDibi(n - 1)])); yaz(yazi.cizgi) // ana eğrilerin değeri
  $('#kenar').textContent = 'Eş yükselti aralığı: 1 yıl'; goster('#kenar')
  await git({ say: 21 }, 2.4, dogru)
  ses.kis(1, 0); ses.nota(60, { siddet: .35, sure: 4 }); yaz(yazi.soru); await bekle(3.9)
  yaz(yazi.profil); await bekle(1.1)
  await yatir()
  ipucu('')
  ses.ped([46, 53, 58, 62], 5, .34); await bekle(1.5)
  yaz(yazi.tepe); await bekle(.5)
  for (let i = 0; i < 19; i++) ses.efekt('kat', { an: .12 + i * .115, siddet: .3 + i * .015 })
  git({ plak: 1 }, 2); git({ don: .5, hedef: .70, uzak: 5.7 }, 3.2)
  await git({ pasta: 1 }, 2.9, dogru)
  ses.ped([41, 53, 60, 65], 6, .36); await bekle(.8)
}

function yatir() { // parmak haritayı doğrudan döndürür; dokunulmazsa film kendisi yatırır
  const s = $('#sahne'), t0 = saat
  let p = 0, istek = 0, son = null, eldi = false, basamak = 0
  goster('#etiketler', false); goster('#kenar', false); ipucu('Yukarı kaydır', 'yukari')
  const bas = e => { son = yeri(e)[1] }, birak = () => { son = null }
  const sur = e => { if (son === null) return; const y = yeri(e)[1]; istek = kisitla(istek + (son - y) / (s.clientHeight * .5)); son = y; eldi = true }
  const tus = e => { if (['ArrowUp', 'Enter', ' '].includes(e.key)) { istek = 1; eldi = true } }
  const olay = f => { for (const [ad, is] of [['pointerdown', bas], ['pointermove', sur], ['pointerup', birak], ['pointercancel', birak]]) s[f](ad, is); window[f]('keydown', tus) }
  olay('addEventListener')
  return new Promise(bitti => {
    const dur = surekli(dt => {
      const gecen = saat - t0
      if (gecen > 6 && !eldi) $('#ipucu').classList.add('belirgin')
      if (gecen > (son === null ? 12 : 25) || sar || istek > .82) istek = Math.min(1, istek + dt / 1.6)
      p += (istek - p) * (1 - Math.exp(-dt * 9))
      while (p * 9 > basamak + 1) ses.nota([53, 57, 60, 65, 69, 72, 77, 81][basamak++], { siddet: .3 }) // tepe yükseldikçe notalar da
      const y = yumusak(p), d = yumusak(kisitla(p * 1.5))
      Object.assign(D, { egim: 90 - 63 * y, yuk: .066 * y, dolgu: d, hedef: .60 * y, uzak: 4.76 + .15 * y, ag: 1 - y })
      if (p > .995) { dur(); olay('removeEventListener'); bitti() }
    })
  })
}

async function mumlar() {
  yaz(); git({ gok: .7, karart: .42 }, 3); git({ ex: -.38, ey: -.13 }, 2.2); await git({ mum: 1 }, 1) // Dünya mumlara yer açar
  let t = 0
  const vurus = .56
  ses.EZGI.slice(0, 19).forEach(([midi, v], i) => {
    ses.nota(midi, { an: t + .1, siddet: .55, sure: 2.4 })
    bekle(t + .1).then(async () => { const t0 = saat; const dur = surekli(() => { D.alev[i] = yavasla(kisitla((saat - t0) / .4)); if (saat - t0 > .4) dur() }) })
    t += v * vurus
  })
  // vals eşliği: ölçü başında bas, sonra iki hafif akor. Son ölçü (si bemol) çözülmez, ezgi mumlar sönünce tamamlanır
  ;[[41, 57, 60], [48, 58, 64], [43, 58, 64], [41, 57, 60], [45, 60, 65], [46, 58, 62]].forEach(([bas, ...akor], i) => {
    const o = .1 + (1 + i * 3) * vurus
    cal([[o, bas]], .34, 1.6); cal([[o + vurus, ...akor], [o + 2 * vurus, ...akor]], .2, .5)
  })
  await bekle(t + .5); yaz(yazi.dilek); await bekle(1.6)
}

async function ufle() {
  const canli = new Set(D.alev.keys()), s = $('#sahne')
  let mik = null, birikim = 0, sonUf = -1
  const parmakla = () => { mik?.kapat(); mik = null; ses.kis(1, .3); ipucu('Parmağını mumların üstünden geçir', 'belirgin') }
  const sondur = i => {
    if (!canli.delete(i)) return
    if (saat - sonUf > .25) { sonUf = saat; if (!mik) ses.efekt('uf', { siddet: .5 }) }
    const t0 = saat, dur = surekli(() => { const u = kisitla((saat - t0) / .35); D.alev[i] = (1 - u) * (.7 + .3 * Math.sin(40 * u)); D.duman[i] = Math.max(0, saat - t0 - .3); if (saat - t0 > 8) dur() })
  }
  const sil = e => { const [px, py] = yeri(e); cizer.alevler().forEach(([x, y], i) => { if (Math.hypot(px - x, (py - y) * .7) < 30) sondur(i) }) }
  const dinle = surekli(dt => {
    const g = sar ? 1 : mik ? mik.oku() : 0
    if (g < 0) parmakla()
    birikim = g > .2 ? birikim + g * dt : 0
    while (birikim > .10 && canli.size) { birikim -= .10; const k = [...canli]; sondur(k[Math.floor(Math.random() * k.length)]) }
  })
  await basilsin('Hazırım')
  s.addEventListener('pointerdown', sil); s.addEventListener('pointermove', sil)
  yaz(yazi.ufle)
  if (!sar) {
    let bekliyor = true
    ses.kis(0, .3); ipucu('Mikrofon sorarsa izin ver.') // mikrofon açıkken film ses çalmaz: iPhone sesi bozuyor
    ses.mikrofon().then(m => { if (!bekliyor) return m?.kapat(); if (!(mik = m)) return parmakla(); ipucu('') })
    const t0 = saat, dur = surekli(() => { if (!canli.size) dur(); else if (saat - t0 > 10) { dur(); ipucu('Parmağınla da söndürebilirsin', 'belirgin') } })
    kapatilacak = () => { bekliyor = false; canli.size ? parmakla() : mik?.kapat() }
  }
  await new Promise(tamam => { const dur = surekli(() => { if (!canli.size) { dur(); tamam() } }) })
  dinle(); s.removeEventListener('pointerdown', sil); s.removeEventListener('pointermove', sil)
  kapatilacak(); kapatilacak = () => {}
  ipucu('')
}
let kapatilacak = () => {} // açık mikrofonu kapatır

function bugun(yirmi, simdi) { // [kaçıncı turda, o turun kaçıncı günü]
  const son = new Date(yirmi), yil = son.getFullYear() // son doğum günü
  son.setFullYear(simdi.getFullYear()); if (son > simdi) son.setFullYear(simdi.getFullYear() - 1)
  return [20 + son.getFullYear() - yil, Math.floor((simdi - son) / 864e5) + 1]
}

async function kapanis() {
  yaz(); git({ yildiz: 1, gok: 1 }, 4.2, dogru); await git({ karart: 1, plak: 0 }, 1.2)
  await bekle(.9)
  // pasta karanlıkta kaldı: sahne yeniden yola döner, Dünya olduğu yerden ufka iner
  const s = $('#sahne'), [x, y] = cizer.dunyaYeri(), my = .12, y0 = cizer.yolda(19, YENI)[1]
  Object.assign(D, { dolgu: 0, mum: 0, pasta: 0, karart: 0, sil: 1, yuk: 0, egim: 90, hedef: 0, don: 0, uzak: 4.76, ag: 0, serit: 1.3, acik: 1, egri: 19, ilk: 19, tur: 19, zirve: 0, on: 0, kolUc: 0, my, ex: x, ey: y + (.5 - my) * s.clientHeight / cizer.birim() - y0 })
  const [tur, gun] = bugun(yazi.yirmi, new Date()) // gerçek takvim: link hangi gün açılırsa o günü gösterir
  yolKur(YENI, [[yazi.son.replace('20', tur), 19.5, .30, 'serif', 0, 19.01], [yazi.yol, 26.42, .33, 'serif sol', .10, 26.3], [kisi.imza ?? '', 26.42, .23, 'serif sol', .10, 26.35], [`${tur}. tur, ${gun}. gün`, 26.42, -.20, 'dipnot sol', .10, 26.4]], [])
  git({ ex: 0, ey: 0, havada: 0, ileri: 2.4 }, 3)
  ses.kis(1, 0)
  let t = 0
  for (const [midi, v] of ses.EZGI.slice(19)) { ses.nota(midi, { an: t, siddet: .6, sure: 3.5 }); ses.nota(midi - 12, { an: t, siddet: .28, sure: 3 }); t += v * .62 }
  ses.ped([41, 53, 57, 60], 12, .34)
  yaz(kisi.ad ? `${yazi.kutlu}, ${kisi.ad}.` : `${yazi.kutlu}.`, true); git({ kutlu: 1 }, 2.6, yavasla)
  await bekle(4)
  cal([[0, 84], [.55, 81], [1.1, 77], [1.65, 72], [2.2, 69]], .24)
  await git({ burc: 1 }, 2.8, dogru); etiketle([[yazi.burc.ad, cizer.burcAdi()]]) // 19 duman, onun burcunun 19 yıldızı
  await bekle(3)
  // kamera gökten yola iner, 20. tur başlar
  yaz(); git({ kutlu: 0 }, 1.6, hizlan); goster('#etiketler', false); git({ gokGor: 0, gokY: 1.05 }, 2.4); git({ my: .5, mx: .5, on: -.5, ag: 1, gok: .8 }, 3.2)
  t = 1.2
  for (const [midi, v] of ses.EZGI) { ses.nota(midi + 12, { an: t, siddet: .30, sure: 3 }); t += v * .78 }
  ;[[41, 53, 57, 60], [48, 55, 58, 64], [43, 55, 58, 62], [41, 53, 57, 60]].forEach((k, i) => bekle(1 + i * 5.2).then(() => ses.ped(k, 7.5, .26)))
  await bekle(1.4); git({ sil: 0 }, 1.6); git({ on: Math.min(.1, yari() - .82) }, 9) // dar ekranda sondaki yazı taşmasın
  await yolAl(26.42, .56)
  $('#dugme').style.left = `calc(50cqw + var(--u)*${D.on + .104})` // yazılarla aynı hizada
  await basilsin('Baştan izle', 'sonda')
  goster('#tuval', false); goster('#yol', false); await bekle(.9)
}

function bastan() {
  isler.clear(); Object.assign(D, BAS, { yol: YOL, alev: new Float32Array(19), duman: new Float32Array(19), rakamlar: [], fotolar: [], silinen: 'f6', gunes: [-.52, .42, .74], yon: [-1, 1] })
  D.kr = kapakBoyu()
}
const kapakBoyu = () => { const s = $('#sahne'), en = s.clientWidth; return 4.4 * Math.min(1, (dik.matches ? .66 : .74) * en / Math.min(en * .62, s.clientHeight) / 1.78) } // başlık sahnenin dörtte üçünü geçmez, dik telefonda uyarıya da yer kalır

async function film() {
  for (;;) {
    for (const s of ['#yol', '#etiketler', '#kenar', '#dugme']) goster(s, false)
    ipucu(''); yaz(); goster('#tuval'); cizer.silinmesin()
    await dunyaya(); await profil(await yola()); await mumlar(); await ufle(); await kapanis()
    bastan()
  }
}

// ---- açılış ----
function dongu(ms) {
  requestAnimationFrame(dongu)
  const dt = Math.min(.1, (ms - onceki) / 1000); onceki = ms
  if (!durdu) { adim(dt); isinma.shift()?.(); goruntule() }
  kayip = $('#tuval').getContext('webgl2').isContextLost() ? kayip + dt : 0
  if (kayip > 5) location.reload() // ekran kartı belleği silindi ve geri gelmedi: siyah ekran yerine kapak
}
async function inatla(f) { for (let i = 0; ; i++) try { return await f() } catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 600 << i)) } }
const resim = kaynak => { const r = new Image(); r.src = kaynak; return r.decode().then(() => r) }

async function basla() {
  bastan()
  const b = $('#basla'), tuval = $('#tuval')
  const dokundu = new Promise(tamam => b.addEventListener('click', () => { ses.sesKur(); uyanik(); if (isinma.length || !yazi) b.firstChild.textContent = 'Yükleniyor'; tamam(Promise.race([tamEkran(), bekle(1.2)])) }, { once: true })) // tam ekran sözü bazı tarayıcıda hiç dönmez
  const paket = inatla(() => fetch('paket.bin').then(r => { if (!r.ok) throw new Error('paket ' + r.status); return r.arrayBuffer() })).then(b => ac(b, link.get('k')).catch(() => { throw 'Bu film özel bir linkle açılır.' }))
  paket.catch(() => {}) // hatası aşağıda beklenirken yakalanır
  const icindekiler = async () => { // kapak görünürken: paket açılır, fotoğraflar kare kare ekran kartına taşınır
    const { bilgi, dosya } = await paket, harf = {}
    yazi = bilgi.yazi; kisi = bilgi
    for (const ad in yazi.harf) harf[ad] = (yazi.harf[ad] + (ad || !kisi.ad ? '' : kisi.ad + '·')).replaceAll(' ', '·').toLocaleUpperCase('tr')
    const kutlu = await resim(URL.createObjectURL(dosya['kutlu.webp']))
    const r = await Promise.all(bilgi.foto.map(async ad => [ad, ...await Promise.all(['.jpg', '-R.jpg'].map(s => resim(URL.createObjectURL(dosya[ad + s]))))]))
    yukle = () => {
      cizer.icerik(harf, yazi.burc, kutlu)
      // her parçanın ve her fotoğrafın ilk çizimi takılır; o takılma filmde değil burada olsun
      for (const [ad, foto, kal] of r) isinma.push(() => { cizer.foto(ad, foto, kal); cizer.ciz({ ...D, alev: new Float32Array(19).fill(1), duman: new Float32Array(19).fill(1), fotolar: [[ad, 0, 0, .66, .3]], rakamlar: [[0, 0, 1, 0, .4, .5]], yuk: .066, dolgu: 1, egri: 19, egriGor: 1, tur: 1, kolUc: 1, kucuk: 1, mum: 1, kutlu: 1, yildiz: 1, burc: 1 }, 0) })
    }
    yukle()
    await Promise.all([new Promise(tamam => isinma.push(tamam)), sar || ses.isit([...TUR_NOTASI, 41, 43, 45, 46, 48, 'kivilcim', 'kat', 'uf'])])
  }
  try {
    const [resimler] = await Promise.all([Promise.all(['dunya', 'rakam', 'ada'].map(a => inatla(() => resim(`veri/${a}.webp`)))), yaziHazir().catch(() => {})])
    const kurulum = () => { if (!(cizer = kur(tuval, ...resimler))) throw new Error('webgl2 yok'); D.kr = kapakBoyu(); goruntule() }
    try { kurulum() } catch (e) { console.error(e); throw 'Bu film daha yeni bir tarayıcı istiyor.' }
    tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); durdu = true })
    tuval.addEventListener('webglcontextrestored', () => { cizer = kur(tuval, ...resimler); yukle(); while (isinma.length) isinma.shift()(); durdu = false })
    const hazir = icindekiler()
    if (sar) { // kontrol: filmi t. saniyeye ileri sar ve orada dur
      document.body.classList.add('sar'); while (!yazi) await new Promise(r => setTimeout(r, 20)); await new Promise(r => setTimeout(r, 300)); while (isinma.length) isinma.shift()(); await hazir
      if (link.get('t') === 'kapak') { saat = 3; goruntule(); document.title = 'HAZIR'; return }
      $('#kapak').classList.add('yok'); film()
      for (let t = +link.get('t'), n = 0; saat < t; n++) { adim(1 / 30); for (let i = 0; i < 9; i++) await null; if (n % 10 === 0) goruntule() }
      goruntule(); goruntule(); document.title = 'HAZIR'; return
    }
    if (!sakin) { D.adaIn = .1; git({ adaIn: 0 }, 1.2, yavasla) } // adalar sudan yükselir
    const kapakta = surekli(() => { D.kr = kapakBoyu() })
    durdu = false; requestAnimationFrame(dongu)
    await Promise.all([dokundu, hazir])
    kapakta(); $('#kapak').classList.add('yok'); $('#kapak').inert = true
    film()
  } catch (e) {
    console.error(e); $('#kapak').classList.toggle('cizimsiz', !cizer); b.remove(); $('#ses').remove()
    $('#kime').textContent = typeof e === 'string' ? e : 'İnternet koptu galiba. Sayfayı yenile.'
  }
}
let yukle = () => {} // ekran kartı belleği silinirse fotoğrafları yeniden taşır
const uyanik = () => navigator.wakeLock?.request('screen').catch(() => {})
// Android: adres çubuğu gider, ekran kendiliğinden yan döner. iPhone'da ikisi de yok, orada sahneyi CSS çevirir
const tamEkran = () => Math.min(screen.width, screen.height) < 600 ? document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation.lock('landscape')).catch(() => {}) : null
document.addEventListener('visibilitychange', () => {
  if (!$('#kapak').inert) return
  durdu = document.hidden
  if (document.hidden) { kapatilacak(); ses.sesDur() } else { ses.sesSur(); uyanik() }
})
addEventListener('contextmenu', e => e.preventDefault())
addEventListener('resize', () => goster('#etiketler', false)) // yerleri eski ekrana göreydi
basla()
