// Tests für die Auswertung des Selbsttests (tagwerk/selbsttest.js). Ohne Abhängigkeiten, mit dem Test-Runner von Node:
//   node --test tests/selbsttest.test.js   (oder einfach: node --test)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const ST = require("../tagwerk/selbsttest.js");
const { ITEMS, scoreTest, berichtTexte, stufe, offeneFragen } = ST;

const alle = w => Object.fromEntries(ITEMS.map(it => [it.id, w]));
const nah = (ist, soll, msg) => assert.ok(Math.abs(ist - soll) < 1e-9, (msg || "") + " erwartet " + soll + ", war " + ist);
// Antworten so setzen, dass jedes Autismus-Item den adjustierten Wert adj hat; D-Items bekommen roh dRoh
function adjAlle(adj, dRoh = 1, sonder = {}) {
  const a = {};
  ITEMS.forEach(it => { a[it.id] = it.domain === "D" ? dRoh : it.rev ? 5 - adj : adj; });
  return Object.assign(a, sonder);
}
const roh = (adj, id) => (ITEMS.find(it => it.id === id).rev ? 5 - adj : adj);

test("Daten: 50 Items in fester Reihenfolge, Kontrollsumme stimmt", () => {
  assert.equal(ITEMS.length, 50);
  ITEMS.forEach((it, i) => assert.equal(it.id, i + 1));
  const zaehl = (d, rev) => ITEMS.filter(it => it.domain === d && (rev === undefined || it.rev === rev)).length;
  assert.deepEqual([zaehl("K"), zaehl("K", true)], [12, 4]);
  assert.deepEqual([zaehl("R"), zaehl("R", true)], [10, 3]);
  assert.deepEqual([zaehl("S"), zaehl("S", true)], [8, 2]);
  assert.deepEqual([zaehl("M"), zaehl("M", true)], [8, 1]);
  assert.deepEqual([zaehl("E"), zaehl("E", true)], [6, 1]);
  assert.equal(zaehl("D"), 6);
  assert.equal(ITEMS.filter(it => it.domain !== "D" && it.rev).length, 11);
  // Jedes umgepolte Item hat einen festen verneinten Anzeigetext
  ITEMS.filter(it => it.rev).forEach(it => assert.ok(it.neg && it.neg !== it.text, it.code + " ohne neg"));
});

test("Alle Antworten = 1", () => {
  const r = scoreTest(alle(1));
  nah(r.bereiche.K.mittel, 2.0, "K"); nah(r.bereiche.R.mittel, 1.9, "R"); nah(r.bereiche.S.mittel, 1.75, "S");
  nah(r.bereiche.M.mittel, 1.375, "M"); nah(r.bereiche.E.mittel, 1.5, "E"); nah(r.gesamt, 1.75, "Gesamt");
  assert.deepEqual([r.bereiche.K.summe, r.bereiche.R.summe, r.bereiche.S.summe, r.bereiche.M.summe, r.bereiche.E.summe, r.summe], [24, 19, 14, 11, 9, 77]);
  assert.equal(r.stufe, "kaum");
  ["K", "R", "S", "M", "E"].forEach(b => assert.equal(r.bereiche[b].stufe, "kaum", b));
  assert.equal(r.kindheitStuetzt, false);
  assert.equal(r.maskingHinweis, false);
  assert.deepEqual(r.flags, { adhs: false, sozialeAngst: false, introversion: false, vertraute: false, spaeterBeginn: false });
  assert.equal(r.empfehlung, 5);
  assert.equal(r.adhsZusatz, false);
  const t = berichtTexte(r);
  assert.equal(t.stufeText, "Kaum Hinweise");
  assert.match(t.empfehlung, /^Aus Testsicht keine Abklärung nötig\./);
  assert.equal(t.empfehlungZusatz, "");
  assert.equal(t.dagegen.filter(x => x.startsWith("Kaum Auffälligkeiten im Bereich")).length, 5);
  assert.ok(t.dagegen.includes("Wenig Hinweise auf Merkmale in der Kindheit. Bei Autismus sind sie typischerweise von früh an vorhanden."));
  assert.equal(t.alternativen.length, 0);
});

test("Alle Antworten = 4", () => {
  const r = scoreTest(alle(4));
  nah(r.bereiche.K.mittel, 3.0, "K"); nah(r.bereiche.R.mittel, 3.1, "R"); nah(r.bereiche.S.mittel, 3.25, "S");
  nah(r.bereiche.M.mittel, 3.625, "M"); nah(r.bereiche.E.mittel, 3.5, "E"); nah(r.gesamt, 3.25, "Gesamt");
  assert.equal(r.stufe, "deutlich");
  ["K", "R", "S", "M", "E"].forEach(b => assert.equal(r.bereiche[b].stufe, "deutlich", b));
  assert.equal(r.kindheitStuetzt, true);
  assert.equal(r.maskingHinweis, false); // K >= 2.8
  assert.deepEqual(r.flags, { adhs: true, sozialeAngst: true, introversion: false, vertraute: true, spaeterBeginn: true });
  // Konsistenz: Die drei gemischt gepolten Paare (12,18), (2,43), (14,31) widersprechen sich mit Differenz 3.
  // Die gleich gepolten Paare (16,30) und (6,42) haben bei durchgehend 4 dieselben adjustierten Werte (Differenz 0).
  assert.deepEqual(r.konsistenz.paare.map(p => p.diff), [0, 0, 3, 3, 3]);
  assert.equal(r.konsistenz.widersprueche, 3);
  assert.equal(r.konsistenz.hinweis, true);
  assert.equal(r.empfehlung, 1);
  assert.equal(r.adhsZusatz, true);
  const t = berichtTexte(r);
  assert.equal(t.stufeText, "Deutliche Hinweise, Abklärung sinnvoll");
  assert.match(t.empfehlung, /^Abklärung sinnvoll\. Anlaufstelle: Spezialambulanz/);
  assert.equal(t.empfehlungZusatz, "Erwäge zusätzlich eine ADHS-Abklärung.");
  assert.ok(t.dagegen.includes("Antworten teils widersprüchlich, Ergebnis vorsichtig lesen."));
  assert.deepEqual(t.alternativen.map(a => a.titel), ["ADHS", "Soziale Angst", "Belastungen, Depression oder Lebensumstände"]);
  assert.equal(t.dafuer.filter(x => x.startsWith("Deutliche Ausprägung im Bereich")).length, 5);
});

test("Grenzwerte der Hinweisstufen", () => {
  assert.equal(stufe(2.2), "einige");
  assert.equal(stufe(2.8), "deutlich");
  assert.equal(stufe(2.19), "kaum");
  assert.equal(stufe(2.79), "einige");
  assert.equal(stufe(22 / 10), "einige");
  assert.equal(stufe(28 / 10), "deutlich");
  assert.equal(stufe(0.1 + 0.7 + 1.4), "einige"); // 2.1999999999999997 durch Rundungsrest, gemeint ist 2.2
});

test("Grenzwert im echten Bereichswert: R = 2.2 ist Einige Züge, R = 2.8 ist Deutliche Hinweise", () => {
  const R = ITEMS.filter(it => it.domain === "R");
  const mit = summe => { // R-Summe aus 10 Items: zuerst alle 2, dann so viele auf 3 erhöhen wie nötig
    const a = alle(2); let rest = summe - 20;
    R.forEach(it => { const adj = rest > 0 ? 3 : 2; if (rest > 0) rest--; a[it.id] = it.rev ? 5 - adj : adj; });
    return scoreTest(a).bereiche.R;
  };
  assert.equal(mit(22).stufe, "einige"); nah(mit(22).mittel, 2.2);
  assert.equal(mit(21).stufe, "kaum");
  assert.equal(mit(28).stufe, "deutlich"); nah(mit(28).mittel, 2.8);
  assert.equal(mit(27).stufe, "einige");
});

test("Antworten als Array funktionieren wie als Objekt", () => {
  const arr = ITEMS.map(it => (it.id % 4) + 1), obj = Object.fromEntries(ITEMS.map((it, i) => [it.id, arr[i]]));
  assert.deepEqual(scoreTest(arr), scoreTest(obj));
});

test("Offene oder ungültige Antworten werden nicht ausgewertet", () => {
  const a = alle(3); delete a[7]; a[20] = 5; a[33] = "x";
  assert.deepEqual(offeneFragen(a), [7, 20, 33]);
  assert.throws(() => scoreTest(a), /Noch 3 offen/);
  assert.equal(offeneFragen({}).length, 50);
  assert.equal(offeneFragen(alle(2)).length, 0);
});

test("Empfehlungen in der Reihenfolge der Prüfung", () => {
  // Fall 2: Gesamt >= 2.8, Kindheit < 2.5
  const ohneKindheit = adjAlle(4); ITEMS.filter(it => it.domain === "E").forEach(it => { ohneKindheit[it.id] = roh(1, it.id); });
  let r = scoreTest(ohneKindheit);
  assert.ok(r.gesamt >= 2.8 && !r.kindheitStuetzt); assert.equal(r.empfehlung, 2);
  assert.match(berichtTexte(r).empfehlung, /^Abklärung möglich\./);
  // Fall 3: Gesamt im mittleren Bereich, aber zwei Bereiche >= 2.8 -> Text wie Fall 1
  const zwei = adjAlle(2); ITEMS.filter(it => it.domain === "S" || it.domain === "M").forEach(it => { zwei[it.id] = roh(4, it.id); });
  r = scoreTest(zwei);
  assert.ok(r.gesamt >= 2.2 && r.gesamt < 2.8, "Gesamt " + r.gesamt); assert.deepEqual(r.deutlicheBereiche, ["S", "M"]);
  assert.equal(r.empfehlung, 3); assert.equal(berichtTexte(r).empfehlung, berichtTexte(scoreTest(alle(4))).empfehlung);
  // Fall 4: Gesamt im mittleren Bereich, höchstens ein Bereich >= 2.8
  const einer = adjAlle(2); ITEMS.filter(it => it.domain === "S").forEach(it => { einer[it.id] = roh(4, it.id); });
  ITEMS.filter(it => it.domain === "R").slice(0, 7).forEach(it => { einer[it.id] = roh(3, it.id); }); // R = 2.7, knapp unter deutlich
  r = scoreTest(einer);
  nah(r.bereiche.R.mittel, 2.7, "R"); assert.deepEqual(r.deutlicheBereiche, ["S"]);
  assert.ok(r.gesamt >= 2.2 && r.gesamt < 2.8, "Gesamt " + r.gesamt); assert.equal(r.empfehlung, 4);
  assert.match(berichtTexte(r).empfehlung, /^Einige Züge\./);
  // Fall 1 ohne ADHS-Zusatz
  r = scoreTest(adjAlle(4, 1));
  assert.equal(r.empfehlung, 1); assert.equal(berichtTexte(r).empfehlungZusatz, "");
});

test("D-Flags und Plausibilitätsregeln", () => {
  const code = c => ITEMS.find(it => it.code === c).id;
  let r = scoreTest(adjAlle(1, 1, { [code("DA2")]: 3 }));
  assert.equal(r.flags.adhs, true);
  // Introversion nur bei K < 2.2
  r = scoreTest(adjAlle(1, 1, { [code("DI1")]: 4 }));
  assert.equal(r.flags.introversion, true);
  r = scoreTest(adjAlle(3, 1, { [code("DI1")]: 4 }));
  assert.equal(r.flags.introversion, false);
  // Masking-Hinweis: M >= 2.8 und K < 2.8
  const m = adjAlle(2); ITEMS.filter(it => it.domain === "M").forEach(it => { m[it.id] = roh(4, it.id); });
  r = scoreTest(m);
  assert.equal(r.maskingHinweis, true);
  assert.ok(berichtTexte(r).dafuer.some(x => x.startsWith("Hohe Masking-Werte")));
  // Kindheit stützt ab E = 2.5 (Summe 15 aus 6 Items)
  const e = adjAlle(2); ITEMS.filter(it => it.domain === "E").slice(0, 3).forEach(it => { e[it.id] = roh(3, it.id); });
  r = scoreTest(e);
  nah(r.bereiche.E.mittel, 2.5); assert.equal(r.kindheitStuetzt, true);
});

test("Konsistenzhinweis erst ab zwei widersprüchlichen Paaren", () => {
  const ein = adjAlle(2, 1, { 12: roh(4, 12) }); // nur Paar (12,18) mit Differenz 2
  let r = scoreTest(ein);
  assert.equal(r.konsistenz.widersprueche, 1); assert.equal(r.konsistenz.hinweis, false);
  r = scoreTest(adjAlle(2, 1, { 12: roh(4, 12), 16: roh(4, 16) }));
  assert.equal(r.konsistenz.widersprueche, 2); assert.equal(r.konsistenz.hinweis, true);
});

test("Gegenargumente: leere Liste bekommt einen festen Satz", () => {
  // Alles deutlich, Kindheit stützt, keine D-Flags, keine Widersprüche (gleich gepolte Antworten auf adjustiert 3)
  const r = scoreTest(adjAlle(3, 1));
  assert.equal(r.konsistenz.widersprueche, 0);
  assert.deepEqual(berichtTexte(r).dagegen, ["Aus deinen Antworten ergeben sich keine nennenswerten Gegenargumente."]);
});

test("Auffälligste Aussagen: höchstens 5, K und E zuerst, umgepolte Items verneint", () => {
  let r = scoreTest(adjAlle(4));
  assert.equal(r.auffaellig.length, 5);
  assert.deepEqual(r.auffaellig.map(a => a.code), ["K1", "E1", "K2", "K3", "K4"]);
  const k2 = r.auffaellig.find(a => a.code === "K2");
  assert.equal(k2.text, "Smalltalk mit Fremden fällt mir *nicht* leicht und macht mir keinen Spaß.");
  // Nur R- und S-Items auf 4: Reihenfolge nach id
  const a = adjAlle(2); [2, 3, 7, 8].forEach(id => { a[id] = roh(4, id); });
  r = scoreTest(a);
  assert.deepEqual(r.auffaellig.map(x => x.id), [2, 3, 7, 8]);
  // D-Items zählen nie dazu
  r = scoreTest(adjAlle(2, 4));
  assert.equal(r.auffaellig.length, 0);
});

test("Bericht: Hinweis auf keine Diagnose genau einmal", () => {
  [alle(1), alle(4), adjAlle(3, 1), adjAlle(2, 4)].forEach(a => {
    const t = berichtTexte(scoreTest(a));
    const alleTexte = [t.kopf, t.stufeText, ...t.dafuer, ...t.auffaellig.map(x => x.text), ...t.dagegen, ...t.alternativen.map(x => x.titel + " " + x.text), t.empfehlung, t.empfehlungZusatz, t.grenzen].join(" ");
    assert.equal((alleTexte.match(/keine Diagnose/g) || []).length, 1);
  });
});
