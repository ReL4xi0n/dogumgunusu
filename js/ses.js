// Filmin bütün sesi: kodda üretilen keçeli piyano, altlık akorlar, beş efekt ve üfleme ölçümü.

// [midi, vuruş]: ilk 19 nota (6 + 6 + 7) mumları yakar, son 6'sı mumlar sönünce ezgiyi tamamlar
export const EZGI = [
  [60, .75], [60, .25], [62, 1], [60, 1], [65, 1], [64, 2],
  [60, .75], [60, .25], [62, 1], [60, 1], [67, 1], [65, 2],
  [60, .75], [60, .25], [72, 1], [69, 1], [65, 1], [64, 1], [62, 1],
  [70, .75], [70, .25], [69, 1], [65, 1], [67, 1], [65, 3],
];

const TAU = 2 * Math.PI, SR = 24000; // kayıtlarda 8 kHz üstü yok: yarım hız, yarım bellek
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const oran = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const enCok = (soz, ms) => Promise.race([soz, new Promise(r => setTimeout(r, ms))]);
const oturum = tip => { if (navigator.audioSession) navigator.audioSession.type = tip; };
const bosKayit = (kanal, n, sr = SR) => new AudioBuffer({ numberOfChannels: kanal, length: n, sampleRate: sr });
let ac, giris, ana, dalga, bekleyen, gizli = false, sonSes = 1;

// ---- Kurulum ----
export async function sesKur() {
  try {
    gizli = false;
    oturum('playback'); // iPhone'un sessiz tuşu filmi susturmasın
    const baglam = ac ?? new AudioContext(), acilis = baglam.resume(); // dokunuşun içinde, her await'ten önce
    if (!ac) {
      baglan(baglam);
      ac.onstatechange = durumDegisti;
      addEventListener('pointerup', uyandir);
    }
    await enCok(acilis, 600); // iOS'ta hiç cevaplanmayabilir, film beklemesin
  } catch { /* ses yoksa film sessiz sürer */ }
}

// OfflineAudioContext de verilebilir: ses böyle dosyaya yazılıp ölçüldü
export function baglan(baglam) {
  const sinir = new DynamicsCompressorNode(baglam, { threshold: -16, knee: 6, ratio: 20, attack: .001, release: .25 });
  const dizi = f => Array.from({ length: 14 }, (_, k) => k && f(k * k) / k ** 1.3);
  dalga = new PeriodicWave(baglam, { real: dizi(Math.cos), imag: dizi(Math.sin) });
  giris = new GainNode(baglam);
  ana = new GainNode(baglam);
  giris.connect(sinir).connect(new GainNode(baglam, { gain: 1.6 })).connect(ana).connect(baglam.destination); // telefon hoparlörü: en yüksek an -1.5 dB
  giris.connect(new ConvolverNode(baglam, { buffer: salon(baglam.sampleRate), disableNormalization: true })).connect(sinir);
  bekleyen = [];
  ac = baglam;
}

function salon(sr) { // sönen gürültü: yumuşak başlar, tizler önce ölür, 150 Hz altı bulandırmaz
  const n = Math.round(sr * 2.8), yanki = bosKayit(2, n, sr);
  for (const y of [yanki.getChannelData(0), yanki.getChannelData(1)]) {
    for (let i = 0, a = 0, b = 0; i < n; i++) {
      const t = i / sr;
      a += (.4 * Math.exp(-t * 1.5) + .05) * (Math.random() * 2 - 1 - a);
      b += .02 * (a - b);
      y[i] = (a - b) * .007 * Math.min(1, t / .04) * Math.exp(-t * 2.4) * (1 - i / n);
    }
  }
  return yanki;
}

const uyandir = () => { if (ac.state !== 'running' && !gizli) ac.resume().catch(() => {}); };

function durumDegisti() {
  uyandir();
  // Ses kesikken (arama, geç açılış) biriken sesler dönünce üst üste patlamasın
  if (ac.state === 'running') for (const [kaynak, son] of bekleyen.splice(0)) if (performance.now() > son) kaynak.stop();
}

export const sesDur = () => { gizli = true; ac?.suspend().catch(() => {}); };

export async function sesSur() {
  gizli = false;
  await enCok(ac?.suspend(), 300).catch(() => {}); // kilitten sonra 'running' görünüp ölü kalabiliyor: önce durdur
  if (!gizli) ac?.resume().catch(() => {});
}

// ---- Çalma ----
export function kis(hedef, sure, bas = ana?.gain.value) {
  if (!ac) return;
  const t = ac.currentTime;
  sonSes = hedef;
  ana.gain.cancelScheduledValues(t);
  ana.gain.setValueAtTime(bas, t);
  ana.gain.linearRampToValueAtTime(hedef, t + Math.max(sure, .02));
}

function baslat(kaynak, cikis, an, sure) {
  kaynak.start(ac.currentTime + an);
  kaynak.stop(ac.currentTime + an + sure);
  kaynak.onended = () => cikis.disconnect();
  if (ac.state !== 'running') bekleyen.push([kaynak, performance.now() + (an + sure / 3) * 1000]);
}

function cal(ad, an, guc, sure, kesim, sapma) {
  const kaynak = new AudioBufferSourceNode(ac, { buffer: kayit(ad), playbackRate: 1 + (Math.random() - .5) * sapma });
  const kazanc = new GainNode(ac, { gain: guc });
  kazanc.gain.setTargetAtTime(0, ac.currentTime + an + sure, .12); // susturucu keçe
  kaynak.connect(new BiquadFilterNode(ac, { frequency: kesim, Q: -3 })).connect(kazanc).connect(giris);
  baslat(kaynak, kazanc, an, sure + 1);
}

export function nota(midi, { an = 0, siddet = .6, sure = 2.5 } = {}) {
  if (ac) cal(midi, an, .3 * siddet ** 1.5, sure, 700 + 5000 * siddet ** 2, .002);
}

export function efekt(ad, { an = 0, siddet = .5 } = {}) {
  if (ac) cal(ad, an, .14 * siddet, Math.max(2, EFEKT[ad][0]), 9000, ad === 'kat' || ad === 'uf' ? .12 : 0); // öbürlerinin perdesi fa majörde kalmalı
}

export function ped(midiler, sure, siddet = .3) {
  if (!ac) return;
  const t = ac.currentTime, gecis = Math.min(2.5, sure / 3), guc = .11 * siddet / Math.sqrt(midiler.length);
  const suzgec = new BiquadFilterNode(ac, { frequency: 1100, Q: -6 }), kazanc = new GainNode(ac, { gain: 0 });
  kazanc.gain.setValueAtTime(0, t);
  kazanc.gain.linearRampToValueAtTime(guc, t + gecis);
  kazanc.gain.setValueAtTime(guc, t + sure - gecis);
  kazanc.gain.linearRampToValueAtTime(0, t + sure);
  suzgec.connect(kazanc).connect(giris);
  for (const yon of [-1, 1]) { // iki yana açılmış, birbirinden birkaç sent uzak iki ses: koro genişliği
    const yan = new StereoPannerNode(ac, { pan: yon * .6 });
    yan.connect(suzgec);
    for (const midi of midiler) {
      const ses = new OscillatorNode(ac, { periodicWave: dalga, frequency: hz(midi), detune: yon * (2 + midi % 3) });
      ses.connect(yan);
      baslat(ses, kazanc, 0, sure);
    }
  }
}

// ---- Kayıtlar: her nota ve efekt bir kez üretilir, sonra hep aynı kayıt çalınır ----
const kayitlar = {};
const kayit = ad => kayitlar[ad] ??= typeof ad === 'number' ? piyano(ad) : efektKaydi(...EFEKT[ad]);

export async function isit(adlar) { // çalarken üretmek kare düşürüyor, film yüklenirken önden üretir
  try {
    for (const ad of adlar) {
      kayit(ad);
      await new Promise(r => setTimeout(r));
    }
  } catch { /* AudioBuffer yoksa ses de yok */ }
}

function gurultu() { // beyaz gürültüyü iki frekans arasına sıkıştırır
  let a = 0, b = 0, c = 0;
  return (alt, ust) => {
    const k = 1 - Math.exp(-TAU * ust / SR);
    a += k * (Math.random() * 2 - 1 - a);
    b += k * (a - b);
    c += (1 - Math.exp(-TAU * alt / SR)) * (b - c);
    return b - c;
  };
}

function piyano(midi) {
  const n = SR * 6, ses = bosKayit(2, n), sol = ses.getChannelData(0), sag = ses.getChannelData(1);
  const f0 = hz(midi + .02 * Math.sin(midi * 7)), sertlik = 3.5e-4 * 2 ** ((midi - 60) / 11); // her tuş kendince azıcık akortsuz
  for (let k = 1; k < 40; k++) {
    // Keçe tizleri yutar, tahta pesleri; sınırlar perdeyle kaymaz, o yüzden pes notalar telefonda da duyulur
    const f = k * f0 * Math.sqrt(1 + sertlik * k * k), tini = 1 / (1 + (f / 550) ** 2.4) / (1 + (140 / f) ** 2);
    if (tini < .003) break;
    const guc = tini * (1 + .35 * Math.sin(5 * k + 3 * midi)), yan = (midi - 66) / 80 + .2 * Math.sin(2.4 * k + midi);
    const sonum = (.35 + 1.3 * (f / 1000) ** 1.3) * (1 + .25 * Math.sin(3 * k + 2 * midi));
    for (const [sent, pay, hizli] of [[-1.5, .6, 3], [1.5, .4, 1]]) { // iki tel: biri çabuk söner, öbürü uzar
      const w = TAU * f * 2 ** (sent / 1200) / SR, r = Math.exp(-sonum * hizli / SR), c = 2 * r * Math.cos(w), d = r * r;
      let y1 = guc * pay * Math.sin(k * k - w), y2 = guc * pay * Math.sin(k * k - 2 * w);
      for (let i = 0, son = Math.min(n, 7 * SR / (sonum * hizli)); i < son; i++) {
        const y = c * y1 - d * y2;
        y2 = y1; y1 = y;
        sol[i] += y * (1 - yan);
        sag[i] += y * (1 + yan);
      }
    }
  }
  let enerji = 0;
  for (let i = 0; i < SR * .4; i++) enerji += sol[i] ** 2 + sag[i] ** 2;
  const olcek = .25 * (1 + 60 / f0) / Math.sqrt(enerji / SR / .8), vurus = SR * .014 * (261 / f0) ** .3, tok = gurultu();
  for (let i = 0; i < n; i++) {
    const zarf = olcek * (.5 - .5 * Math.cos(Math.PI * Math.min(1, i / vurus))) * Math.min(1, (n - i) / SR / 1.5);
    const cekic = i < SR * .2 ? .5 * tok(120, 1200) * Math.min(1, i / 40) * Math.exp(-i / SR / .018) : 0;
    sol[i] = sol[i] * zarf + cekic;
    sag[i] = sag[i] * zarf + cekic;
  }
  return ses;
}

const EFEKT = { // [saniye, (t, gürültü, kanal) => örnek, kanal sayısı]
  kat: [.4, (t, g) => [[150, .06, .8], [310, .045, .7], [560, .03, .45], [930, .018, .25]]
    .reduce((s, [f, omur, a]) => s + a * Math.sin(TAU * f * t) * Math.exp(-t / omur), 2 * g(100, 900) * Math.exp(-t / .012)) * Math.min(1, t / .002)],
  uf: [1.1, (t, g) => g(250, 500 + 2200 * Math.exp(-t / .18)) * (1 - Math.exp(-t / .03)) * Math.exp(-t / .22) * 2.4],
  // Yedi minik parıltı aşağı dökülür, 0,4. saniyede yumuşakça yere değer
  kivilcim: [.9, (t, g) => [108, 105, 103, 101, 98, 96, 93].reduce((s, m, i) => {
    const u = t - .4 * (i / 7) ** .8;
    return u < 0 ? s : s + .3 * Math.sin(TAU * hz(m) * u) * Math.min(1, u / .002) * Math.exp(-u / .03);
  }, t < .4 ? 0 : (g(80, 500) * 2 + .5 * Math.sin(TAU * 349 * (t - .4))) * Math.min(1, (t - .4) / .004) * Math.exp(-(t - .4) / .035))],
  // İki yol birbirine dolanırken pes bir uğultu dört buçuk tur döner, bir kulaktan öbürüne geçer, gittikçe açılır; yollar iki yana ayrılınca soluğunu tutar, tokuşmadan önce susar
  sarmal: [4, (t, g, kanal) => {
    const T = 3.27, x = Math.min(1, t / T), donus = TAU * 4.5 * (1 - Math.sqrt(1 - x)) + kanal * Math.PI, on = .3 + .7 * (.5 + .5 * Math.sin(donus)) ** 1.5, sin = m => Math.sin(TAU * hz(m) * t);
    const ton = [[36, .7], [48, 1], [55, .6], [60, .35], [64, .25 * x], [67, .25 * x]].reduce((s, [m, a]) => s + a * (sin(m) + sin(m + .05)), 0);
    return Math.min(1, t / 1.3) ** 2 * (.4 + .6 * x) * oran(4 - t, 0, 4 - T) ** 1.5 * on * (.1 * ton + 1.2 * g(200, 320 + 1300 * x * on));
  }, 2],
  // İki gezegen iki yumruk gibi tokuşur: kuru, kalın, oturaklı tek vuruş. Hışırtısı yok. Ancak o sönünce üstünde bir akor açılır, altın tozu gibi ince sesler dökülür
  tokus: [5, (t, g, kanal) => {
    const inen = (f0, f1, k, u = t) => Math.sin(TAU * (f1 * u + (f0 - f1) * k * (1 - Math.exp(-u / k)))), sin = (m, u) => Math.sin(TAU * hz(m) * u), v = Math.max(0, t - .22);
    const govde = Math.tanh(3 * inen(210, 78, .016) * Math.exp(-t / .10)) * Math.exp(-t / .13) + 1.1 * Math.tanh(2 * inen(480, 205, .010) * Math.exp(-t / .05)) * Math.exp(-t / .07), kemik = inen(900, 330, .004) * Math.exp(-t / .013) + .6 * (t < .006 ? 0 : inen(760, 300, .004, t - .006) * Math.exp(-(t - .006) / .012)); // yumruklar tam aynı anda değmez
    const pes = inen(70, 43, .05) * Math.exp(-t / .42); // telefon duyurmaz, kulaklık duyurur
    const akor = [[41, .7], [48, 1], [53, 1], [57, .7], [60, .6], [65, .4], [67, .3]].reduce((s, [m, a], i) => s + a * sin(m + (kanal - .5) * .06, v) * Math.exp(-v / (1.7 - i * .12)), 0) * (1 - Math.exp(-v / .12));
    const toz = [101, 96, 93, 91, 89, 84, 81, 77].reduce((s, m, i) => { const u = v - .25 - i * .17; return u < 0 ? s : s + (1 - .6 * ((i + kanal) % 2)) * sin(m, u) * Math.min(1, u / .008) * Math.exp(-u / .4); }, 0);
    return (Math.min(1, t / .0008) * (1.4 * govde + .75 * kemik + .5 * pes) + .22 * akor + .05 * toz) * Math.min(1, (5 - t) / .8);
  }, 2],
};

function efektKaydi(sn, f, kanal = 1) {
  const ses = bosKayit(kanal, SR * sn);
  for (let k = 0; k < kanal; k++) {
    const g = gurultu();
    ses.getChannelData(k).forEach((_, i, y) => { y[i] = f(i / SR, g, k); });
  }
  return ses;
}

// ---- Üfleme ----
export async function mikrofon() {
  if (!ac) return null;
  let akis, kaynak, kapandi = false;
  const kapat = () => {
    if (kapandi) return; // ikinci çağrı, çalmaya başlamış ezgiyi yeniden kısmasın
    kapandi = true;
    akis?.getTracks().forEach(iz => iz.stop());
    kaynak?.disconnect();
    oturum('playback');
    uyandir();
    kis(sonSes, .4, 0); // hoparlör yolu değişirken çıtlamasın
  };
  try {
    oturum('play-and-record'); // iOS 'playback' oturumunda mikrofonu reddeder
    akis = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    uyandir();
    const goz = new AnalyserNode(ac, { fftSize: 8192, smoothingTimeConstant: 0 }), db = new Float32Array(goz.frequencyBinCount), dalga = new Float32Array(goz.fftSize);
    kaynak = ac.createMediaStreamSource(akis);
    kaynak.connect(goz); // hoparlöre asla bağlanmaz
    const olc = ufOlcer(ac.sampleRate / goz.fftSize);
    let son = performance.now(), bos = 0;
    const oku = () => {
      const simdi = performance.now(), dt = Math.min(.1, (simdi - son) / 1000);
      son = simdi;
      goz.getFloatFrequencyData(db); goz.getFloatTimeDomainData(dalga);
      bos = db.some(d => d > -200) ? 0 : bos + dt;
      const guc = olc(db, dt, dalga);
      return bos > 1.5 ? -1 : guc; // mikrofon açık görünüp yalnızca sıfır veriyor: film parmağa geçsin
    };
    return { oku, kapat };
  } catch {
    kapat();
    return null;
  }
}

// Üflemeyi sesin biçiminden tanır: her perdede pürüzlü, sürekli, vuruşsuz. Konuşma, şarkı ve müzik sivri tepelidir, alkış tek tek vuruştur.
// Ekrana üflenince mikrofona rüzgâr değmeyebilir, yalnız hışırtısı gelir: o da yeter
export function ufOlcer(hzKutu) {
  let bekleme = 0, gecen = 0, zemin = 0, a = 0, b = 0;
  return (db, dt, dalga) => {
    if (!gecen && (bekleme += dt) < .8 && !dalga.subarray(0, 64).some(v => v)) return 0; // mikrofon açılırken boş örnek gelir, oda onunla ölçülmez
    let guc = 0, duz = 0, tepe = 0, kare = 1e-12;
    for (let f = 100; f < 6400; f *= 2) { // oktav oktav; 100 Hz altını bazı telefonlar kesiyor
      let p = 0, l = 0, n = 0;
      for (let i = Math.ceil(f / hzKutu); i * hzKutu < 2 * f; i++, n++) {
        const d = Math.max(-120, db[i]);
        p += 10 ** (d / 10); l += d;
      }
      guc += p; duz += p * (l / n - 10 * Math.log10(p / n)); // gürültüde -2,5, tek tek seslerde -8'in altı
    }
    for (const v of dalga) { tepe = Math.max(tepe, Math.abs(v)); kare += v * v; }
    const seviye = 10 * Math.log10(guc), sivri = 20 * Math.log10(tepe / Math.sqrt(kare / dalga.length)), yumusat = s => 1 - Math.exp(-dt / s);
    gecen += dt;
    zemin = gecen < .25 ? seviye : Math.min(seviye, zemin + (a > .1 ? 1.5 : 6) * dt); // odanın en sessiz hâli
    if (gecen < .25) return 0;
    const esik = zemin < -44 ? Math.max(-66, zemin + 8) : -50; // daha yükseği oda değil, konuşma ya da nefestir
    const s = oran(duz / guc, -6, -4.5) * oran(-sivri, -17, -15) * oran(seviye, esik, esik + 7);
    a += (s - a) * yumusat(s > a ? .09 : .05); // art arda iki kez: tek bir çırpış ya da "p" geçemez
    b += (a - b) * yumusat(a > b ? .09 : .05);
    return oran(b, .3, .8);
  };
}
