// Umzug in die neue App: zeigt wartende Aufträge, lässt sie einzeln verwerfen und kopiert den Browserspeicher ohne Schlüssel in die
// Zwischenablage. Die Seite sendet nichts. Lernkartei und Meal Prep liegen auf derselben Adresse und sind deshalb dabei.
(function () {
  "use strict";
  const $ = id => document.getElementById(id), SCHLANGE = "wv-haken-schlange", KALLOKAL = "wv-kal-lokal", KURZ = ["spiegel", "abgleich", "post"];
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lies = k => { try { return JSON.parse(lsGet(k)); } catch (e) { return null; } };
  const liste = k => { const l = lies(k); return Array.isArray(l) ? l.filter(x => x && typeof x === "object") : []; };
  const schreib = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  // Nur diese Namen verlassen die alte App, alles andere (Schlüssel, Sendeprotokoll, Geräteprotokoll) bleibt hier
  const NAMEN = ["wv-haken", SCHLANGE, "wv-kal-modus", KALLOKAL, "wv-td-letzt", "wv-info-weg", "wv-mail-weg", "wv-abb-gezeigt", "wv-abb-weg", "wv-frist-lokal", "wv-ek-letzt", "wv-ek-lokal", "wv-ek-migriert", "wv-auto",
    "wv-lesestand", "wv-abteil", "wv-tempo", "wv-stimme", "wv-wiedergabe", "wv-raetsel", "wv-schach", "wv-sudoku"];
  const erlaubt = k => NAMEN.includes(k) || /^sani-lernkartei-v1(-[a-z-]+)?$/.test(k) || /^mp-[a-z-]+$/.test(k);
  const termin = o => ({ a: "termin", was: o.was, k: o.k, s: o.s, e: o.e, h: "termin-" + o.k + "-" + o.ts, t: String(o.t).slice(0, 120), ts: o.ts });
  // Alles, was noch nicht abgeschickt ist: die Schlange und Kalenderänderungen, die noch auf ihre Rückgängig-Frist warten
  const wartend = () => liste(SCHLANGE).filter(x => !KURZ.includes(x.a)).concat(liste(KALLOKAL).filter(o => !o.gesendet).map(termin));
  function text(x) {
    const t = String(x.t || x.n || "").trim(), z = (w, s) => w + (s ? ": " + s : ""), mail = { loeschen: "löschen", archiv: "archivieren", todo: "als To-do", abbestellen: "abbestellen", ausblenden: "ausblenden" };
    const korb = { neu: "neu", erledigt: "im Wagen", offen: "wieder offen", loeschen: "löschen", leeren: "Wagen leeren", bereich: "Bereich ändern" };
    if (x.a === "erledigt" || x.a === "info") return z("Erledigt", t);
    if (x.a === "offen") return z("Wieder offen", t);
    if (x.a === "frist") return z("Frist " + (x.d || ""), t);
    if (x.a === "termin") return z("Termin " + (x.was === "loeschen" ? "löschen" : "verschieben auf " + String(x.s || "").replace("T", " ")), t);
    if (x.a === "mail" || x.a === "eingang") return z("Mail " + (mail[x.was] || x.was || ""), t);
    if (x.a === "einkauf") return z("Einkauf, " + (korb[x.was] || x.was || ""), t);
    return z(String(x.a), t);
  }
  // Nicht jeder Auftrag hat eine eigene Kennung h, deshalb zählt der ganze Auftrag
  const kennung = x => JSON.stringify(x);
  // Verwerfen nimmt auch die Vormerkung zurück, sonst sähe die neue App etwas als erledigt, das nie passiert
  function verwerfen(x) {
    const l = liste(SCHLANGE), i = l.findIndex(y => kennung(y) === kennung(x));
    if (i >= 0) { l.splice(i, 1); schreib(SCHLANGE, l); }
    if (liste(SCHLANGE).some(y => y.h && y.h === x.h && y.a === x.a)) return;
    const weg = (name, k) => { const l = lies(name); if (l && typeof l === "object" && k in l) { delete l[k]; schreib(name, l); } };
    if (x.a === "erledigt") weg("wv-haken", x.h);
    else if (x.a === "offen") { const l = lies("wv-haken") || {}; l[x.h] = { ts: x.ts }; schreib("wv-haken", l); }
    else if (x.a === "frist") weg("wv-frist-lokal", x.h);
    else if (x.a === "mail" || x.a === "eingang") weg("wv-mail-weg", x.id);
    else if (x.a === "einkauf") {
      // Warten zum selben Artikel noch andere Änderungen, gilt die letzte davon
      const v = liste(SCHLANGE).filter(y => y.a === "einkauf" && y.id && y.id === x.id).pop();
      weg("wv-ek-lokal", x.id);
      if (v) { const lok = lies("wv-ek-lokal") || {}; lok[v.id] = { was: v.was, n: v.n || "", b: v.b || "", ts: v.ts }; schreib("wv-ek-lokal", lok); }
    }
    else if (x.a === "info") { const k = Object.keys(lies("wv-info-weg") || {}).find(y => y.slice(0, 600) === x.t); if (k) weg("wv-info-weg", k); }
    else if (x.a === "termin") schreib(KALLOKAL, liste(KALLOKAL).filter(o => o.ts !== x.ts || o.k !== x.k));
  }
  let frage = "";
  function zeichne() {
    const l = wartend();
    $("lage").textContent = l.length ? (l.length === 1 ? "Ein Auftrag wartet" : l.length + " Aufträge warten") + " noch auf den Versand. Was sich inzwischen erledigt hat, kannst du verwerfen, der Rest geht mit." : "Es warten keine Aufträge.";
    $("liste").textContent = "";
    l.forEach(x => {
      const li = document.createElement("li"), s = document.createElement("span"), k = document.createElement("small"), b = document.createElement("button"), id = kennung(x);
      s.textContent = text(x); k.textContent = new Date(Number(x.ts)).toLocaleString("de-AT", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }); s.append(k);
      b.textContent = frage === id ? "Wirklich?" : "Verwerfen"; b.className = frage === id ? "ja" : "";
      b.onclick = () => { if (frage !== id) frage = id; else { frage = ""; try { verwerfen(x); } catch (e) { $("status").textContent = "Das Verwerfen ließ sich nicht speichern."; } } zeichne(); };
      li.append(s, b); $("liste").append(li);
    });
  }
  function kopie() {
    const ls = {};
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (erlaubt(k)) ls[k] = lsGet(k); }
    ls[SCHLANGE] = JSON.stringify(wartend());
    if (KALLOKAL in ls) ls[KALLOKAL] = JSON.stringify(liste(KALLOKAL).map(o => Object.assign({}, o, { gesendet: true })));
    return "Umzug Wieser Ventures\n" + JSON.stringify({ art: "umzug", v: 1, am: Date.now(), ls });
  }
  $("kopieren").onclick = async () => {
    const t = kopie(), feld = $("text");
    try { await navigator.clipboard.writeText(t); feld.hidden = true; $("status").textContent = "Kopiert. Jetzt die neue App öffnen und dort einfügen."; }
    catch (e) { feld.hidden = false; feld.value = t; feld.focus(); feld.select(); $("status").textContent = "Das Kopieren ging nicht von selbst. Der Text ist markiert, bitte von Hand kopieren."; }
  };
  window.addEventListener("storage", zeichne);
  zeichne();
})();
