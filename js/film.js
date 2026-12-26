// Hikâye. Tek senaryo, sırayla beklenen adımlar; D'yi değiştirir, cizim.js D'ye bakıp çizer.
import { kur, yaziHazir } from './cizim.js'
import { ac } from './kasa.js'
import * as ses from './ses.js'

const ILK = .34, SON = 19 + ILK // yol buradan başlar: her yılın halkası kendi yılının sonunda kapanır, on dokuzuncusu yolun ucunda
const SAG = .67 // harita, pasta ve büyük Dünya sahnenin sağında durur, yazı solunda
const BAS = {
  egim: 90, uzak: 4.76, hedef: 0, don: 0, mx: .5, my: .5, // harita kamerası: 90° tepeden, 0° yandan; haritanın ortası sahnenin neresinde
  yuk: 0, dolgu: 0, pasta: 0, plak: 0, karart: 0, // kat kalınlığı, dolu tepe, tepeden pastaya, tabak, karanlık
  egri: 0, egriGor: 0, say: -9, ag: 0, gok: 1, // çizilen yıl sayısı ve parlaklığı, çizgileri sayan ışık, enlem-boylam ağı, yıldızlar
  acik: 1, serit: 1.3, ilk: ILK, ileri: 0, kolBas: 0, kolUc: 0, patla: 0, carpma: 0, // yol: 1 düz, 0 sarılıp halka olmuş; eni; nereden başladığı; önündeki kesik kısım; katılan ikinci yol; tokuşmanın üstünden geçen saniye ve saati
  gez: 0, on: 0, sil: 0, sis: 1, acilan: 0, // kameranın yoldaki yeri, Dünya ortanın ne kadar sağında, fotoğrafların dağılması, son fotoğrafı örten harfler ve silinen payı
  kx: 0, ky: .05, kr: 4.4, kgor: 1, boylam: -120, enlem: -25, anadolu: 0, dalga: 0, kivilcim: 0, // büyük Dünya, inen yolcu
  adaIn: 0, adaBoylam: -120, adaEnlem: -25, // kapaktaki takımada: ne kadarı su altında, nerede
  tur: ILK, kucuk: 0, aci: 0, zirve: 0, havada: 0, ex: 0, ey: 0, // küçük Dünya: tamamlanan tur, büyüklük, dönmeye başladığı açı, yoldan tepeye, süzülme, kayma
  mum: 0, kutlu: 0, yildiz: 0, burc: 0, gokY: .60, gokGor: 1, // mumlar, dumandan doğan yıldızlar, onları birleştiren çizgi, göğün yeri ve parlaklığı
}
// Yol: tam sayılar halkaların tepesi, buçuklar aradaki çukur. foto: [ad, yolun neresinde, yüksekliği, boyu, ne kadar erken toparlanır], rakam: [halkası, rakam, yana kayması]
// durak: [yer, ek genişlik, taban, genlik]; duz: [iki halkanın arasında uzayan düz yolun yeri, ek genişliği]; kol: Ay'ın yolu [Dünya'ya kapıldığı yer, kalbin çentiği, Dünya'nın ne kadar gerisinden göründüğü, kendi yolunun boyu]; sarmal: [bitip kalbin başladığı yer, kaç tur, tokuştukları yer]
const F1 = [['f1', .60, .06, .56], ['f2', 6.5, .12, .56], ['f3', 9.5, .12, .56], ['f4', 12.5, .12, .56], ['f5', 16.5, .12, .56], ['f6', 21.06, .06, .54, .50]]
const F2 = [['f7', 20, -.12, .54], ['f12', 21.5, .12, .42], ['f9', 23, -.12, .56], ['f11', 24.5, .12, .42], ['f8', 26, -.12, .60]]
const YOL = {
  taban: [.36, .135, .145], yarim: .5, foto: F1, rakam: [[6, '6'], [9, '9'], [12, '12'], [16, '16'], [19, '19', -.03]], kol: [18.35, 18.79, 1.6, 3], sarmal: [18.70, 4.5, 18.777],
  durak: [[.5, 1.5, -.02, .10], ...[6, 9, 12, 16].flatMap(n => [[n - .5, .3, -.03, 0], [n, 0, .035, .15], [n + .5, 1.5, -.02, .13]]), [18.5, 2.6, .05, .24], [19, 0, .035, .17]], duz: [17.5, 6],
}
const YENI = { taban: [.40, .12, 0], yarim: .95, foto: F2, rakam: [], kol: [0, 1, 0, 0], sarmal: [0, 0, 0], duz: [0, 0], durak: F2.map(([, t, y]) => [t, 1.05, -.75 * y, .12]) } // 20. tur

const D = {}, $ = s => document.querySelector(s)
const link = new URLSearchParams('k=' + location.hash.slice(1)) // #anahtar  (kontrol için: #anahtar&t=12)
const sar = link.has('t'), sakin = matchMedia('(prefers-reduced-motion: reduce)').matches
let cizer, yazi, kisi, izin, saat = 0, durdu = true, onceki = 0, kayip = 0
const isler = new Set(), isinma = []

// ---- saat ----
const yumusak = x => x * x * (3 - 2 * x), dogru = x => x, hizlan = x => x * x, yavasla = x => 1 - (1 - x) ** 2.4
const oranli = (a, b) => x => { const r = b / a; return (r ** yumusak(x) - 1) / (r - 1) } // büyüklük her an aynı oranda değişir
const kisitla = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), gecis = (a, b, x) => yumusak(kisitla((x - a) / (b - a)))
function adim(dt) { saat += dt; for (const is of [...isler]) is(dt); if (saat - (kayit.at(-1)?.saat ?? 0) > .049) notAl() }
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
  const K = sarilan === null ? D : kare(sarilan)
  cizer.ciz(K, K.saat ?? saat)
  $('#yol').style.transform = `translateX(${$('#sahne').clientWidth * K.mx - cizer.kayma()}px)`
  const tit = !sakin && K.patla > 0 && K.patla < .5 ? 2.5 * Math.exp(-9 * K.patla) : 0 // tokuşunca ekran belli belirsiz titrer
  $('#tuval').style.translate = `${tit * Math.sin(K.patla * 140)}px ${tit * Math.cos(K.patla * 113)}px`
}

// ---- geri sarma ----
// Film oynarken saniyede yirmi kare not edilir, duran sahnenin yalnız ilk saniyesi. Film bitince o kareler parmakla geri ve ileri sarılır
const kayit = []
let sarilan = null, iz = 0, degisti = 0 // bakılan eski kare; duran sahneyi tanımak için
function notAl() {
  const yeni = [...Object.values(D), ...D.alev, ...D.duman].reduce((a, v, i) => typeof v === 'number' ? a + v * (i + 1) : a, 0)
  if (yeni !== iz) { iz = yeni; degisti = saat }
  if (saat - degisti < 1.2) kayit.push({ ...D, alev: D.alev.slice(), duman: D.duman.slice(), saat, yazilar: ['#yol', '#etiketler', '#anlat'].map(s => [$(s), $(s).className, [...$(s).children].map(c => [c, c.className])]) })
}
const ara = (a, b, u) => a === b || typeof a === 'string' ? a : typeof a === 'number' ? a + (b - a) * u : a.length === b.length ? a.map((v, i) => ara(v, b[i], u)) : a
function kare(k) { // iki notun arası; o arada sahne değişmişse yakın olanı
  const a = kayit[Math.floor(k)], b = kayit[Math.ceil(k)], u = k % 1
  return a.yol !== b.yol || a.carpma !== b.carpma ? (u < .5 ? a : b) : Object.fromEntries(Object.keys(a).map(ad => [ad, ad === 'yazilar' ? 0 : ara(a[ad], b[ad], u)]))
}
async function geriSarilsin(dugme) { // düğmeye basılana dek parmak filmi sürükler, bırakınca film kayarak durur. Sondayken ilk kaydırılan yön geridir
  const s = $('#sahne'), son = kayit.length - 1
  let k = son, hedef = son, hiz = 0, tutan = null, yon = 0
  const bas = e => { tutan = yeri(e)[0]; hedef = k; if (k === son) yon = 0 }
  const sur = e => {
    if (tutan === null) return
    const x = yeri(e)[0], d = (x - tutan) / cizer.birim()
    if (!yon && Math.abs(d) < .02) return
    yon ||= Math.sign(d); tutan = x; hedef = kisitla(hedef - d * yon * 130, 0, son) // bir ekran boyu 6,5 saniye
  }
  const birak = () => { if (tutan !== null) hedef = kisitla(k + hiz / 2, 0, son); tutan = null }
  const tus = e => { hedef = kisitla(hedef + ({ ArrowLeft: -40, ArrowRight: 40 }[e.key] ?? 0), 0, son) }
  const olay = f => { for (const [ad, is] of [['pointerdown', bas], ['pointermove', sur], ['pointerup', birak], ['pointercancel', birak]]) s[f](ad, is); window[f]('keydown', tus) }
  olay('addEventListener'); cizer.silinmesin()
  const dur = surekli(dt => {
    const once = k
    k += (hedef - k) * (1 - Math.exp(-dt * (tutan === null ? 2 : 25))); if (Math.abs(hedef - k) < .3) k = hedef
    if (dt) hiz += ((k - once) / dt - hiz) * .35
    if (k === once) return
    sarilan = k === son ? null : k; goster('#dugme', k === son)
    for (const [kutu, sinif, ic] of kayit[Math.round(k)].yazilar) {
      if (kutu.children.length !== ic.length || kutu.firstChild !== ic[0]?.[0]) kutu.replaceChildren(...ic.map(c => c[0]))
      for (const [e, ad] of [[kutu, sinif], ...ic]) if (e.className !== ad) e.className = ad
    }
  })
  await dugme
  dur(); olay('removeEventListener'); sarilan = null
}

// ---- yazılar ----
const ISARET = '.:;=+/*%$#', MAVI = [111, 180, 214]
const kutu = (ad, sinif, ...ic) => { const e = document.createElement(ad); e.className = sinif; e.append(...ic); return e }
function harfle(p, metin) { // göze harf harf, ekran okuyucuya düz yazı
  const goz = kutu('span', '', ...metin.split(/( |\n)/).filter(Boolean).map(k => k === '\n' ? kutu('br', '') : k === ' ' ? k : kutu('b', '', ...[...k].map(h => kutu('i', '', h)))))
  goz.setAttribute('aria-hidden', true); p.replaceChildren(kutu('span', 'okunan', metin), goz)
}
function coz(p) { // harfler, sahnelerin çizildiği işaretlerden soldan sağa çözülür
  const t0 = saat, renk = getComputedStyle(p).color.match(/[\d.]+/g)
  let harfler = [...p.querySelectorAll('i')].map((h, i) => [h, h.textContent, i]), once = -1
  p.classList.remove('yok')
  if (sakin) return
  const dur = surekli(() => { // renk ve saydamlık burada verilir: harf başına CSS geçişi her harfe ayrı katman açıp filmi yarı yarıya yavaşlatıyordu
    const n = Math.floor((saat - t0) / .028)
    if (n === once) return
    once = n
    harfler = harfler.filter(([h, harf, i]) => {
      const u = n - i, yeni = u < 15 ? ISARET[(i * 7 + (u >> 1) * 3) % 10] : harf
      if (u < 0) return true
      if (h.textContent !== yeni) h.textContent = yeni
      h.className = 'var'; h.style.color = u < 36 ? `rgba(${MAVI.map((m, k) => m + (renk[k] - m) * gecis(15, 36, u))},${(u + 1) / 10})` : ''
      return u < 36
    })
    if (!harfler.length) dur()
  })
}
async function degis(s, metin, sinif) { // eski yazı söner, yenisi çözülür; üst üste gelirse sonuncusu kalır
  const p = $(s), sira = p.sira = (p.sira ?? 0) + 1
  if (!p.classList.contains('yok')) { p.classList.add('yok'); await bekle(.4) }
  if (p.sira !== sira || !metin) return
  harfle(p, metin); p.className = sinif + ' yok'; p.offsetWidth; coz(p) // offsetWidth: sönük hâli bir kez çizilsin ki yumuşak belirsin
}
const yaz = (metin = '', sinif = '') => degis('#anlat', metin, 'soz ' + sinif)
const ipucu = (metin = '', sinif = '') => degis('#ipucu', metin, 'dipnot ' + sinif)
async function basilsin(metin, sinif = '') { // film düğmeye basılmasını bekler
  degis('#dugme', metin, sinif)
  await new Promise(tamam => { if (sar && metin !== 'Baştan izle') tamam(); $('#dugme').onclick = tamam })
  degis('#dugme')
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
  let yan = yazilar.map(([metin, t, y, sinif, dx, yas]) => {
    const s = kutu('span', sinif + ' yok'), x = X(t) + dx
    harfle(s, metin); s.style.left = `calc(var(--u)*${x})`; s.style.top = `calc(var(--u)*${-y})`
    return [s, x, yas]
  })
  $('#yol').replaceChildren(...yan.map(y => y[0])); goster('#yol')
  for (const y of yan) y[1] += y[0].offsetWidth / cizer.birim() * (y[0].classList.contains('sol') ? 1 : .5) // sağ ucu: yazı ekrana bütünüyle girince belirir
  const foto = yol.foto.map(([ad, t, y, boy, erken = 0]) => [ad, X(t), y, boy, erken])
  let sira = 0
  return surekli(() => {
    const x = X(D.tur); D.gez = x - D.on; D.egri = D.tur
    D.fotolar = D.sil < 1 ? foto.map(([ad, fx, y, boy, erken]) => {
      const u = fx - x - erken, e = u > 0 ? -1.1 + 1.68 * gecis(1.25, .12, u) * (ad === D.silinen ? gecis(.1, 1.6, D.patla) : 1) : .58 - 1.68 * gecis(-.75, -1.55, u) // yaklaşınca toparlanır, geride kalınca dağılır; ikisinin fotoğrafı tokuşmadan doğar
      return [ad, fx - D.gez, y, ad === D.silinen ? boy * (.66 + .34 * D.acilan) : boy, e * (1 - D.sil) - 1.1 * D.sil]
    }) : []
    D.rakamlar = yol.rakam.flatMap(([t, r, dx = 0]) => { const [rx, b, g] = cizer.yolX(t, yol); return [...r].map((h, i) => [rx + dx + (i - (r.length - 1) / 2) * .16, b + .2 * g, +h, .5 - .5 * gecis(.95, .2, rx - x) * (1 - D.sil), .32, .375 + .42 * r / 19]) })
    const sag = yari() + D.gez - .06
    yan = yan.filter(([s, sx, yas]) => (yas ? D.tur < yas : sx > sag) || coz(s))
    while (olaylar[sira] && D.tur >= olaylar[sira][0]) olaylar[sira++][1]()
  })
}
function yolAl(son, hiz) { // yol eşit hızla akar, fotoğrafın yanında yavaşlar, sonunda durur
  const X = t => cizer.yolX(t, D.yol), sonX = X(son)[0], t0 = saat
  return new Promise(bitti => {
    const dur = surekli(dt => {
      const [x, , , , yakin] = X(D.tur), [uc, , temas] = D.yol.sarmal, agir = 1 - .5 * gecis(uc - .04, uc, D.tur) * gecis(temas + .02, temas, D.tur) // kalpte yavaşlar, tokuşunca bir an donar
      const v = D.patla > 0 && D.patla < .09 ? 0 : Math.min((hiz - .25 * yakin) * agir * gecis(-.1, 1.4, saat - t0), (sonX - x) * 1.6 + .015)
      D.egri = D.tur = Math.min(son, D.tur + dt * v * .001 / (X(D.tur + .001)[0] - x))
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
  git({ kivilcim: 1.25 }, 1.875, dogru); await bekle(1.5) // başı yere değer, kuyruğu ışığın içinde söner
  cal([[0, 65, 77]], .45, 4)
  await git({ dalga: 1 }, 2.4, dogru)
}

async function yola() { // Dünya küçülür, yolun başına konar ve yürür: her dalga bir yıl
  yaz(); git({ anadolu: 0 }, 1.4)
  const kat = (t, notalar, sure) => [t, () => ses.ped(notalar, sure, .25)]
  const dur = yolKur(YOL, [
    ...F1.slice(0, 5).map(([ad, t]) => [yazi[ad], t, -.375, 'soz sol', ad === 'f5' ? -.34 : .34, t < 1 && .5]), // beşincinin yazısı solda durur, Ay gelmeden ekrandan çıkar
    ...yazi.ortak.map((metin, i) => [metin, 18, .30 - i * .10, 'soz ortak', .85, 18.35 + i * .075]), // Ay dolanırken her turda bir ortak yan
    [yazi.nokta, 21.06, .20, 'soz sol', .40, 19.1], [yazi.koordinat, 21.06, .02, 'dipnot sol', .40, 19.2], ['Parmağınla\novuştur', 21.06, -.18, 'dipnot sol sil', .40, SON],
    ...TUR_NOTASI.map((_, i) => i + 1).filter(n => !YOL.rakam.some(r => r[0] === n)).map(n => { const [, b, g] = cizer.yolX(n, YOL); return [`${n}`, n, b + .2 * g, 'dipnot', 0, n - .3] }), // her sayı kendi halkasının içinde
  ], [
    kat(0, [41, 53, 57, 60], 9), kat(4.6, [38, 50, 57, 62], 9), kat(8.5, [46, 53, 58, 62], 8), kat(11.1, [43, 55, 58, 62], 8.5), kat(15.3, [45, 52, 57, 60], 9),
    [17, () => git({ on: .30 }, 4)], kat(17.1, [46, 53, 58, 65], 8.5), [17.5, () => cal([[0, 74], [1.1, 77], [2.5, 72], [3.5, 74]], .24)], // uzun, düz bir yıl: Ay alttaki yolundan kendi ezgisiyle gelir
    [18.35, () => { git({ on: -.59 }, 6.5); cal([[0, 60, 81], [1.25, 62, 79], [2.15, 65, 77], [2.8, 67, 74]], .36); ses.efekt('sarmal', { siddet: 1 }) }], kat(18.45, [48, 55, 60, 64], 3.6), // iki ses iki uçtan gelip buluşur, her turda bir basamak
    [18.75, () => ses.kis(.08, .2)], // vuruştan önce ses çekilir
    [YOL.sarmal[2], () => { // tokuşurlar, do fa'ya çözülür. iPhone'da sayfa titretemez, orada yalnız sesi var
      D.carpma = saat; D.patla = .001; D.egri = D.tur = YOL.sarmal[2]; git({ patla: 3.4 }, 3.4, dogru); ses.kis(1, 0, 1); ses.efekt('tokus', { siddet: 1 }); sakin || navigator.vibrate?.([110, 50, 35])
      ses.ped([41, 48, 57, 60, 67], 6, .32); cal([[.6, 41, 65, 72]], .34, 4)
    }],
    [19, () => document.querySelectorAll('.ortak').forEach(o => o.classList.add('yok'))],
  ])
  const [t0, t1, en, boy] = YOL.kol, X = t => cizer.yolX(t, YOL)[0], [bx, by] = cizer.yolda(ILK, YOL)
  let n = 0
  const nota = surekli(() => { // her tepede yılın notası, geniş yılların dibinde bir oktav altı
    while (D.tur >= (n + 1) / 2) { n++; if (n % 2 === 0) ses.nota(TUR_NOTASI[n / 2 - 1], { siddet: .40 + n * .006, sure: 3 }); else if (cizer.yolX(n / 2, YOL)[4] > .5) ses.nota(TUR_NOTASI[(n - 1) / 2] - 12, { siddet: .26, sure: 3 }) }
    const uzak = Math.max(0, X(t0) - X(D.tur)) / en
    D.kolUc = D.tur < t0 ? kisitla(.35 - .35 * uzak * (en + (boy - en) * uzak ** .2) / boy) : kisitla(.35 + .65 * (D.tur - t0) / (t1 - t0)) // Ay geriden yetişir, sonra Dünya'nın hizasında ilerler
  })
  Object.assign(D, { on: -.20, sil: 1 }); bekle(1.9).then(() => git({ sil: 0 }, 1.6)) // ilk fotoğraf Dünya küçüldükten sonra belirir
  D.aci = (D.boylam - 40) * Math.PI / 180 + ILK * 3 * Math.PI + (saat + 2.6) * .5 // küçük Dünya, büyüğün bıraktığı açıdan yuvarlanmaya başlar
  git({ mx: .5, kx: bx - X(ILK) + D.on, ky: by, enlem: 20, boylam: D.boylam - 40 }, 2.6); git({ kr: .037 }, 2.6, oranli(D.kr, .037))
  bekle(1).then(() => git({ kucuk: .8 }, 1.1)); bekle(1.7).then(() => git({ kgor: 0 }, .9)) // küçülürken harfleri gerçeğe döner
  bekle(.9).then(() => git({ ag: 1, gok: .8, egriGor: 1 }, 2.4))
  await bekle(2.5); git({ on: .22 }, 9)
  await yolAl(SON, .55)
  ses.ped([41, 53, 60, 69], 11, .32); cal([[0, 65, 69]], .36)
  await silinsin(); await bekle(2.6)
  nota(); return dur
}

function silinsin() { // son fotoğrafı harfler örter; onda dokuzu parmakla ovuşturulunca açılır. Parmak durursa film kendisi ovuşturur
  const s = $('#sahne'), hucre = Array.from({ length: 400 }, (_, i) => [(i % 20 + .5) / 20, (Math.floor(i / 20) + .5) / 20]).filter(([u, v]) => Math.hypot(u - .5, v - .5) < .44), acik = new Set()
  let son = null, sonDokunus = saat, kendi = 0, basamak = 0
  const birak = () => { son = null }
  const ac = (u, v) => { cizer.sil(u, v); hucre.forEach(([a, b], i) => { if (Math.hypot(a - u, b - v) < .11) acik.add(i) }) }
  const sil = e => {
    const [x, y] = yeri(e), U = cizer.birim(), [, fx, fy, b] = D.fotolar.find(f => f[0] === D.silinen)
    const u = ((x - s.clientWidth * D.mx) / U - fx) / b + .5, v = ((s.clientHeight * (1 - D.my) - y) / U - fy) / b + .5
    if (!e.buttons) return // parmak yazı çıkmadan ekrana değmişse de sayılsın
    for (let k = 0; k < 1; k += .2) ac(u + ((son?.[0] ?? u) - u) * k, v + ((son?.[1] ?? v) - v) * k)
    son = [u, v]; sonDokunus = saat
  }
  const olay = f => { for (const [ad, is] of [['pointerdown', sil], ['pointermove', sil], ['pointerup', birak], ['pointercancel', birak]]) s[f](ad, is) }
  olay('addEventListener')
  return new Promise(tamam => {
    const dur = surekli(dt => {
      if (sar || saat - sonDokunus > 12) { kendi = Math.min(1, kendi + dt / 5); ac(.5 + .42 * Math.sin(kendi * 50), .94 - kendi * .88) }
      const oran = acik.size / hucre.length
      D.acilan += (oran - D.acilan) * (1 - Math.exp(-dt * 5))
      while (oran * 9 > basamak + 1) ses.nota([53, 57, 60, 62, 65, 69, 72, 74][basamak++], { siddet: .3 }) // açıldıkça yükselir
      if (oran < .9) return
      dur(); olay('removeEventListener'); const o = $('#yol .sil'); o.classList.add('yok'); bekle(1).then(() => o.replaceChildren()) // geri sarılırken bir daha istemesin
      cal([[0, 65, 69, 77], [.18, 72, 81]], .42, 4); git({ sis: 0, acilan: 1 }, 1.4).then(tamam)
    })
  })
}

async function profil(yolDur) { // yol sondan başa sarılır, 19 halka bir harita olur
  goster('#yol', false); D.kolBas = .6; git({ kolBas: 1 }, 1.6); git({ sil: 1 }, 1.5).then(() => { yolDur(); D.fotolar = [] })
  await bekle(1.1)
  TUR_NOTASI.forEach((n, i) => ses.nota(n, { an: .5 + (18 - i) * .235, siddet: .24, sure: 2 })) // yıllar geri sayar gibi
  git({ zirve: 1, havada: 1 }, 3.4); git({ mx: SAG }, 5)
  await git({ acik: 0 }, 5.2, dogru); D.rakamlar = []
  ses.kis(0, .9)
  etiketle([5, 10, 15].map(n => [n, cizer.egriDibi(n - 1)])); yaz(yazi.cizgi) // ana eğrilerin değeri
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
  goster('#etiketler', false); ipucu('Yukarı kaydır', 'yukari')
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
    if (g > .2) birikim += dt // hafif üfleyenin mumu da sert üfleyeninki gibi söner: hepsi bir nefeste
    while (birikim > .05 && canli.size) { birikim -= .05; const k = [...canli]; sondur(k[Math.floor(Math.random() * k.length)]) }
  })
  await basilsin('Hazırım')
  s.addEventListener('pointerdown', sil); s.addEventListener('pointermove', sil)
  yaz(yazi.ufle)
  if (!sar) {
    let bekliyor = true
    ses.kis(0, .3) // mikrofon açıkken film ses çalmaz: iPhone sesi bozuyor
    izin.then(v => v ? ses.mikrofon() : null).then(m => { if (!bekliyor) return m?.kapat(); if (!(mik = m)) parmakla() })
    const t0 = saat, dur = surekli(() => { if (!canli.size) dur(); else if (saat - t0 > 6) { dur(); ipucu('Daha yakından üfle ya da parmağınla söndür', 'belirgin') } })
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
  await git({ egriGor: 0 }, .9)
  // pasta karanlıkta kaldı: sahne yeniden yola döner, Dünya olduğu yerden ufka iner
  const s = $('#sahne'), [x, y] = cizer.dunyaYeri(), my = .12, y0 = cizer.yolda(19, YENI)[1]
  Object.assign(D, { dolgu: 0, mum: 0, pasta: 0, karart: 0, sil: 1, yuk: 0, egim: 90, hedef: 0, don: 0, uzak: 4.76, ag: 0, serit: 1.3, acik: 1, egri: 19, ilk: 19, tur: 19, zirve: 0, on: 0, kolBas: 1, kolUc: 1, my, ex: x, ey: y + (.5 - my) * s.clientHeight / cizer.birim() - y0 })
  const [tur, gun] = bugun(yazi.yirmi, new Date()) // gerçek takvim: link hangi gün açılırsa o günü gösterir
  yolKur(YENI, [[yazi.son.replace('20', tur), 19.5, .30, 'soz', 0, 19.01], [yazi.yol, 26.42, .33, 'soz sol', .10, 26.3], [kisi.imza ?? '', 26.42, .23, 'soz sol', .10, 26.35], [`${tur}. tur, ${gun}. gün`, 26.42, -.17, 'dipnot sol', .10, 26.4], ['<< kaydırıp geri sar', 26.42, -.245, 'dipnot sol', .10, 26.41]], [])
  git({ ex: 0, ey: 0, havada: 0, ileri: 2.4 }, 3); git({ egriGor: 1 }, 2)
  ses.kis(1, 0)
  let t = 0
  for (const [midi, v] of ses.EZGI.slice(19)) { ses.nota(midi, { an: t, siddet: .6, sure: 3.5 }); ses.nota(midi - 12, { an: t, siddet: .28, sure: 3 }); t += v * .62 }
  ses.ped([41, 53, 57, 60], 12, .34)
  yaz(kisi.ad ? `${yazi.kutlu}, ${kisi.ad}.` : `${yazi.kutlu}.`, 'buyuk'); git({ kutlu: 1 }, 2.6, yavasla)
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
  await geriSarilsin(basilsin('Baştan izle', 'sonda'))
  goster('#tuval', false); goster('#yol', false); await bekle(.9)
}

function bastan() {
  isler.clear(); Object.assign(D, BAS, { yol: YOL, alev: new Float32Array(19), duman: new Float32Array(19), rakamlar: [], fotolar: [], silinen: 'f6', gunes: [-.52, .42, .74], yon: [-1, 1] })
  D.kr = kapakBoyu()
}
const kapakBoyu = () => { const s = $('#sahne'), en = s.clientWidth; return 4.4 * Math.min(1, (dik.matches ? .66 : .74) * en / Math.min(en * .62, s.clientHeight) / 1.78) } // başlık sahnenin dörtte üçünü geçmez, dik telefonda uyarıya da yer kalır

async function film() {
  for (;;) {
    kayit.length = 0; for (const s of ['#yol', '#etiketler', '#dugme']) goster(s, false)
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
  const dokundu = new Promise(tamam => b.addEventListener('click', () => {
    ses.sesKur(); uyanik(); if (isinma.length || !yazi) b.firstChild.textContent = 'Yükleniyor'
    izin = ses.mikrofon().then(m => { m?.kapat(); return !!m }) // mumlar için; yalnız burada sorulur, verilmezse mumlar parmakla söner
    izin.then(() => addEventListener('pointerup', () => document.fullscreenElement || tamEkran())) // geç cevapta tam ekran ilk dokunuşa kalır
    tamam(Promise.race([izin.then(() => Promise.race([tamEkran(), bekle(1.2)])), bekle(20)])) // cevap gelmese de film başlar; tam ekran sözü bazı tarayıcıda hiç dönmez
  }, { once: true }))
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
      for (const [ad, foto, kal] of r) isinma.push(() => { cizer.foto(ad, foto, kal); cizer.ciz({ ...D, alev: new Float32Array(19).fill(1), duman: new Float32Array(19).fill(1), fotolar: [[ad, 0, 0, .66, .3]], rakamlar: [[0, 0, 1, 0, .4, .5]], yuk: .066, dolgu: 1, egri: 19, egriGor: 1, tur: 1, kolUc: 1, patla: .5, kucuk: 1, mum: 1, kutlu: 1, yildiz: 1, burc: 1 }, 0) })
    }
    yukle()
    await Promise.all([new Promise(tamam => isinma.push(tamam)), sar || ses.isit([...TUR_NOTASI, 41, 43, 45, 46, 48, 'kivilcim', 'kat', 'uf', 'sarmal', 'tokus'])])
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
