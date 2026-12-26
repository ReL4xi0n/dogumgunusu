import test from 'node:test';
import assert from 'node:assert/strict';
import { EZGI, efekt, isit, kis, mikrofon, nota, ped, sesDur, sesKur, sesSur, ufOlcer } from '../js/ses.js';

// ---- Ezgi ----

const midi = ad => 12 * (+ad.at(-1) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[ad[0]] - (ad[1] === 'b');

test('ezgi bilinen şarkının 25 notasıdır ve fa majörde kalır', () => {
  const sarki = 'C4 C4 D4 C4 F4 E4  C4 C4 D4 C4 G4 F4  C4 C4 C5 A4 F4 E4 D4  Bb4 Bb4 A4 F4 G4 F4';
  assert.deepEqual(EZGI.map(([m]) => m), sarki.split(/ +/).map(midi));
  assert.equal(EZGI.length, 25);
  for (const [m] of EZGI) assert.ok([5, 7, 9, 10, 0, 2, 4].includes(m % 12), `${m} fa majörde değil`);
});

test('ilk 19 nota üç eşit cümledir, toplamı 18 vuruş', () => {
  const vurus = (a, b) => EZGI.slice(a, b).reduce((t, [, v]) => t + v, 0);
  assert.deepEqual([vurus(0, 6), vurus(6, 12), vurus(12, 19)], [6, 6, 6]);
});

// ---- Ses yokken ----

test('ses açılamazsa hiçbir çağrı hata vermez, mikrofon null döner', async () => {
  await sesKur();
  await isit([60, 'kat']);
  nota(60); ped([53, 57, 60], 4); efekt('uf'); kis(0, 1); sesDur(); sesSur();
  assert.equal(await mikrofon(), null);
});

test('isit, ses açılmadan her kaydı bir kez üretir ve arada sayfaya nefes aldırır', async () => {
  const uretilen = [];
  globalThis.AudioBuffer = class {
    constructor(secenek) { Object.assign(this, secenek); this.veri = Array.from({ length: secenek.numberOfChannels }, () => new Float32Array(secenek.length)); uretilen.push(this); }
    getChannelData(k) { return this.veri[k]; }
  };
  let arada = 0;
  setTimeout(() => arada = uretilen.length);
  await isit([53, 84, 'kivilcim', 'kat', 'uf', 'sarmal', 'tokus']);
  await isit(['kat', 53]);
  delete globalThis.AudioBuffer;
  assert.equal(uretilen.length, 7, 'hazır kayıt yeniden üretilmemeli');
  assert.equal(arada, 1, 'ilk kayıttan sonra sıra sayfaya geçmeli');
  for (const { veri: [y] } of uretilen) {
    const tepe = y.reduce((t, v) => Math.max(t, Math.abs(v)), 0);
    assert.ok(tepe > .1 && tepe < 3, `tepe ${tepe}`);
    assert.ok(Math.abs(y.reduce((t, v) => t + v, 0) / y.length) < tepe * .002, 'kayma (DC) olmamalı');
    assert.ok(Math.abs(y[0]) < tepe * .02 && Math.abs(y.at(-1)) < tepe * .02, 'başı ve sonu çıtlamamalı');
  }
});

// ---- Üfleme: sesler zamanda üretilir, AnalyserNode'un yaptığı gibi spektruma çevrilir ----

const TAU = 2 * Math.PI;
let SR = 48000, N = 8192;

const gurultu = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 31 - 1;
const alcak = f => { const k = 1 - Math.exp(-TAU * f / SR); let y = 0; return x => y += k * (x - y); };
const rezonans = (f, bant) => {
  const r = Math.exp(-Math.PI * bant / SR), c = 2 * r * Math.cos(TAU * f / SR);
  let a = 0, b = 0;
  return x => { const y = x * (1 - r) + c * a - r * r * b; b = a; a = y; return y; };
};
const kayit = (sn, f) => Float64Array.from({ length: sn * SR }, (_, i) => f(i / SR));
const rms = x => Math.sqrt(x.reduce((t, v) => t + v * v, 0) / x.length);
const seviye = (x, db) => { const k = 10 ** (db / 20) / rms(x); return x.map(v => Math.max(-1, Math.min(1, v * k))); };
const ekle = (...xs) => {
  const son = new Float64Array(xs.reduce((t, x) => t + x.length, 0));
  xs.reduce((yer, x) => { son.set(x, yer); return yer + x.length; }, 0);
  return son;
};
const oda = sn => { const g = gurultu(9), a = alcak(400); return seviye(kayit(sn, () => a(g())), -62); };

function ruzgar(sn, db = -20) { // mikrofona çarpan hava: alçak frekanslı, dalgalanan gürültü
  const g = gurultu(1), a = alcak(150), b = alcak(1200);
  return seviye(kayit(sn, t => b(a(g())) * (1 + .4 * Math.sin(TAU * 3.1 * t) * Math.sin(TAU * 1.3 * t + 1))), db);
}

function nefes(sn, db) { // ekrana üflenince mikrofona rüzgâr değmez, uzaktan hışırtısı gelir
  const g = gurultu(31), a = alcak(300), b = alcak(2500);
  return seviye(kayit(sn, t => { const y = g(); return b(y - a(y)) * Math.min(1, t / .15); }), db);
}

function konusma(sn, db = -26) { // bir kadın ve bir erkek aynı anda: ünlüler, aralarda s ve h
  const ünlü = [[730, 1090, 2440], [270, 2290, 3010], [570, 840, 2410], [300, 870, 2240], [530, 1840, 2480]];
  const kisi = (f0, hiz, tohum) => {
    const g = gurultu(tohum), ince = alcak(4000), tiz = alcak(3000);
    let faz = 0, hece = -1, ağız = [];
    return t => {
      const n = Math.floor(t * hiz), u = t * hiz - n;
      if (n !== hece) { hece = n; ağız = ünlü[(n * 7 + tohum) % 5].map((f, i) => rezonans(f, 80 + 40 * i)); }
      faz += f0 * (1 + .18 * Math.sin(TAU * .7 * t) + .08 * Math.sin(TAU * 2.3 * t)) / SR;
      const nefes = g(), telaffuz = Math.sin(Math.PI * Math.min(1, u / .75)) ** .7;
      if (faz >= 1) faz -= 1;
      const darbe = ince((faz < .6 ? Math.sin(Math.PI * faz / .6) ** 2 : 0) - .3 + .02 * nefes);
      const ünsüz = u > .75 ? .15 * (n % 2 ? nefes - tiz(nefes) : tiz(nefes) * .5) : 0;
      return telaffuz * ağız.reduce((s, r, i) => s + r(darbe) * 3 / (i + 1), 0) + ünsüz;
    };
  };
  const a = kisi(118, 4.6, 2), b = kisi(215, 5.3, 3);
  return seviye(kayit(sn, t => a(t) + b(t)), db);
}

function muzik(sn, db = -24) { // akor, bas ve davul
  const g = gurultu(4), tiz = alcak(5000), akor = [[53, 57, 60, 65], [58, 62, 65, 70], [60, 64, 67, 72], [53, 60, 65, 69]];
  return seviye(kayit(sn, t => {
    const n = Math.floor(t * 2), u = t - n / 2, z = g(), hz = m => 440 * 2 ** ((m - 69) / 12);
    let y = 0;
    for (const m of akor[n % 4]) for (let k = 1; k < 9; k++) y += Math.sin(TAU * hz(m) * k * t + m * k) / k * .25;
    for (let k = 1; k < 7; k++) y += Math.sin(TAU * hz(akor[n % 4][0] - 12) * k * t) / k * .6;
    y += Math.sin(TAU * (50 * t + 4 * (1 - Math.exp(-u / .03)))) * Math.exp(-u / .12) * 1.5;
    return y + (z - tiz(z)) * Math.exp(-(u % .25) / .03) + z * Math.exp(-((t + .25) % .5) / .06) * .7;
  }), db);
}

function koro(sn, db = -22) { // altı kişi "i" ve "u" ile şarkı söyler: enerji 500 Hz altında toplanır
  const nota = [60, 62, 60, 65, 64, 67], faz = new Float64Array(6);
  return seviye(kayit(sn, t => {
    let y = 0;
    for (let k = 0; k < 6; k++) {
      const m = nota[Math.floor(t * 2) % 6] - (k % 3 ? 0 : 12) + .3 * Math.sin(k * 9);
      const f = 440 * 2 ** ((m - 69) / 12) * (1 + .008 * Math.sin(TAU * (5 + .2 * k) * t + k));
      faz[k] += f / SR;
      for (let q = 1; q < 7; q++) y += Math.sin(TAU * q * faz[k] + k * q) / (1 + ((q * f - (k % 2 ? 280 : 320)) / 90) ** 2);
    }
    return y;
  }), db);
}

function alkis(sn, db = -20) { // dört kişi, her el çırpışın ardında odanın yankısı
  const kisi = [.21, .24, .27, .33].map((ara, i) => {
    const g = gurultu(20 + i), avuç = rezonans(900 + 350 * i, 900), duvar = alcak(1800);
    return t => { const u = (t + i * .07) % ara, z = g(); return avuç(z * Math.exp(-u / .005)) * 6 + duvar(z) * Math.exp(-u / .1) * .1; };
  });
  return seviye(kayit(sn, t => kisi.reduce((s, f) => s + f(t), 0)), db);
}

function spektrum(x, son) {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = (x[son - N + i] ?? 0) * (.42 - .5 * Math.cos(TAU * i / N) + .08 * Math.cos(2 * TAU * i / N));
  for (let i = 1, j = 0; i < N; i++) {
    let b = N >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }
  for (let m = 2; m <= N; m *= 2) for (let k = 0; k < m / 2; k++) {
    const c = Math.cos(TAU * k / m), s = -Math.sin(TAU * k / m);
    for (let i = k; i < N; i += m) {
      const j = i + m / 2, a = re[j] * c - im[j] * s, b = re[j] * s + im[j] * c;
      re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b;
    }
  }
  return Float32Array.from({ length: N / 2 }, (_, i) => 20 * Math.log10(Math.hypot(re[i], im[i]) / N));
}

// Ölçümleri [saniye, güç] çiftleri olarak döndürür
function dinle(x, fps = 60) {
  const olc = ufOlcer(SR / N);
  return Array.from({ length: Math.floor(x.length / SR * fps) }, (_, i) => {
    const son = Math.round((i + 1) / fps * SR);
    return [(i + 1) / fps, olc(spektrum(x, son), 1 / fps, Float32Array.from({ length: N }, (_, k) => x[son - N + k] ?? 0))];
  });
}
const arada = (okuma, a, b) => okuma.filter(([t]) => t > a && t <= b).map(([, g]) => g);

for (const [sr, n, fps] of [[48000, 8192, 60], [44100, 8192, 30], [48000, 4096, 60]]) {
  test(`rüzgâr 0,4 saniye içinde yarıyı geçer, sürdükçe kalır, kesilince iner (${sr} Hz, ${n}, ${fps} kare)`, () => {
    [SR, N] = [sr, n];
    const okuma = dinle(ekle(oda(1), ruzgar(2), oda(1)), fps);
    assert.equal(Math.max(...arada(okuma, 0, 1)), 0, 'üflenmeden önce sıfır olmalı');
    assert.ok(Math.max(...arada(okuma, 1, 1.4)) > .5, `0,4 sn'de ${Math.max(...arada(okuma, 1, 1.4))}`);
    assert.ok(Math.min(...arada(okuma, 1.4, 3)) > .5, `sürerken ${Math.min(...arada(okuma, 1.4, 3))}`);
    assert.ok(Math.max(...arada(okuma, 3.3, 4)) < .2, `kesilince ${Math.max(...arada(okuma, 3.3, 4))}`);
  });

  for (const [ad, ses] of Object.entries({ konusma, muzik, koro, alkis, sessizlik: sn => new Float64Array(sn * SR) }))
    test(`${ad} hep 0,2'nin altında kalır (${sr} Hz, ${n}, ${fps} kare)`, () => {
      [SR, N] = [sr, n];
      for (const x of [ses(4), ekle(oda(1), ses(3))]) { // öğrenirken de, sonradan başlayınca da
        const okuma = dinle(x, fps).map(([, g]) => g);
        assert.ok(okuma.every(g => g >= 0 && g < .2), `en çok ${Math.max(...okuma)}`);
      }
    });
}

test('ortam öğrenilirken zaten üfleniyorsa üfleme yine algılanır', () => {
  [SR, N] = [48000, 8192];
  const okuma = dinle(ruzgar(2));
  assert.equal(Math.max(...arada(okuma, 0, .24)), 0, 'öğrenirken sıfır olmalı');
  assert.ok(Math.min(...arada(okuma, .9, 2)) > .5, `sürerken ${Math.min(...arada(okuma, .9, 2))}`);
});

for (const [ad, ses] of Object.entries({ 'mikrofona hafifçe': ruzgar(2, -42), 'ekrana doğru, uzaktan': nefes(2, -48) }))
  test(`${ad} üfleyince de yarım saniyede algılanır`, () => {
    [SR, N] = [48000, 8192];
    const okuma = dinle(ekle(oda(1).map(v => v / 4), ses));
    assert.equal(Math.max(...arada(okuma, 0, 1)), 0);
    assert.ok(Math.min(...arada(okuma, 1.5, 3)) > .5, `sürerken ${Math.min(...arada(okuma, 1.5, 3))}`);
  });

for (const [ad, ses] of Object.entries({
  'mikrofon boşlukla açılsa da': () => ekle(new Float64Array(.3 * SR), ruzgar(3, -44)),
  'telefon mikrofonun sesini kendiliğinden yükseltse de': () => oda(5).map((v, i) => v / 4 * 10 ** (Math.min(25, 6 * i / SR) / 20)),
}))
  test(`${ad} odanın uğultusu mumları söndürmez`, () => {
    [SR, N] = [48000, 8192];
    const enCok = Math.max(...dinle(ses()).map(o => o[1]));
    assert.ok(enCok < .2, `en çok ${enCok}`);
  });

test('konuşmanın ve müziğin hemen ardından üfleyince algılanır', () => {
  [SR, N] = [48000, 8192];
  for (const ses of [konusma, muzik]) {
    const ilk = Math.max(...arada(dinle(ekle(ses(1), ruzgar(1))), 1, 1.4));
    assert.ok(ilk > .5, `${ses.name} ardından ${ilk}`);
  }
});

test('odanın öğrenilen uğultusu üfleme sayılmaz, üstüne üfleyince algılanır', () => {
  [SR, N] = [48000, 8192];
  const ugultu = ruzgar(4, -34), ustune = ekle(new Float64Array(2 * SR), ruzgar(2, -12));
  const okuma = dinle(ugultu.map((v, i) => v + ustune[i]));
  assert.ok(Math.max(...arada(okuma, 0, 2)) < .2, `uğultu ${Math.max(...arada(okuma, 0, 2))}`);
  assert.ok(Math.max(...arada(okuma, 2, 2.4)) > .5, `üstüne üfleyince ${Math.max(...arada(okuma, 2, 2.4))}`);
});

test('-Infinity kutular ölçümü bozmaz', () => {
  [SR, N] = [48000, 8192];
  const okuma = dinle(ekle(new Float64Array(SR), ruzgar(1)));
  assert.ok(okuma.every(([, g]) => Number.isFinite(g)));
  assert.ok(Math.max(...arada(okuma, 1, 1.4)) > .5);
});
