/* Selbsttest auf autistische Züge für die App Wieser Ventures (seit 02.12.2026, Gregors Wunsch; ersetzt den Reiter Einsätze).
   Inoffiziell, keine Diagnose. 50 Aussagen, Skala 1 bis 4, Auswertung komplett im Gerät und regelbasiert (scoreTest, berichtTexte).
   Gesundheitsdaten: Antworten stehen nur in localStorage "wv-selbsttest". Kein Server, keine Schlange, kein Protokoll, nichts ins Netz.
   Die Datei läuft im Browser (window.WVSelbsttest) und in Node für die Tests (module.exports, siehe tests/selbsttest.test.js). */
(function () {
  "use strict";

  // ---------- Daten ----------
  // Bereiche: K Soziale Kommunikation, R Routinen und Interessen, S Sensorik, M Masking, E Kindheit, D Abgrenzung (zählt nicht zum Score).
  // rev = umgepolt. neg = fester verneinter Anzeigetext für den Bericht (nur rev-Items der Bereiche K bis E), *…* wird hervorgehoben.
  const ITEMS = [
    { id: 1, code: "K1", domain: "K", rev: false, text: "Ich verstehe oft erst im Nachhinein, dass jemand etwas ironisch oder als Andeutung gemeint hat." },
    { id: 2, code: "R1", domain: "R", rev: false, text: "Unerwartete Planänderungen bringen mich deutlich aus dem Gleichgewicht." },
    { id: 3, code: "S1", domain: "S", rev: false, text: "Bestimmte Geräusche, die andere kaum bemerken, empfinde ich als kaum auszuhalten." },
    { id: 4, code: "M1", domain: "M", rev: false, text: "Ich habe mir für soziale Situationen Sätze, Gesten oder Abläufe zurechtgelegt." },
    { id: 5, code: "E1", domain: "E", rev: false, text: "Als Kind habe ich lieber allein oder nach eigenen Regeln gespielt als mit anderen." },
    { id: 6, code: "K2", domain: "K", rev: true, text: "Smalltalk mit Fremden fällt mir leicht und macht mir Spaß.",
      neg: "Smalltalk mit Fremden fällt mir *nicht* leicht und macht mir keinen Spaß." },
    { id: 7, code: "R2", domain: "R", rev: false, text: "Ich habe Interessen, mit denen ich mich ungewöhnlich intensiv und detailliert beschäftige." },
    { id: 8, code: "S2", domain: "S", rev: false, text: "Bestimmte Stoffe, Etiketten oder Nähte auf der Haut stören mich stark." },
    { id: 9, code: "DA1", domain: "D", sub: "ADHS", rev: false, text: "Ich verliere häufig Dinge oder vergesse Termine, auch wenn sie mir wichtig sind." },
    { id: 10, code: "K3", domain: "K", rev: false, text: "In Gruppengesprächen weiß ich oft nicht, wann ich an der Reihe bin." },
    { id: 11, code: "M2", domain: "M", rev: false, text: "Ich beobachte bewusst, wie andere sich verhalten, und übernehme das." },
    { id: 12, code: "R3", domain: "R", rev: true, text: "Ich mache Dinge gern jedes Mal ein bisschen anders.",
      neg: "Ich mache Dinge *nicht* gern jedes Mal anders, sondern lieber auf dieselbe Weise." },
    { id: 13, code: "K4", domain: "K", rev: false, text: "Ich nehme Aussagen wörtlicher, als andere sie meinen." },
    { id: 14, code: "S3", domain: "S", rev: true, text: "Volle, laute Orte wie Bars oder Konzerte machen mir auch über Stunden nichts aus.",
      neg: "Volle, laute Orte wie Bars oder Konzerte halte ich *nicht* lange aus." },
    { id: 15, code: "E2", domain: "E", rev: false, text: "Als Kind hatte ich ein sehr intensives Spezialinteresse (z. B. Dinosaurier, Fahrpläne, Fakten)." },
    { id: 16, code: "K5", domain: "K", rev: true, text: "Ich erkenne meist intuitiv, wie sich jemand fühlt, ohne dass er es sagt.",
      neg: "Ich erkenne *nicht* intuitiv, wie sich jemand fühlt, wenn er es nicht sagt." },
    { id: 17, code: "M3", domain: "M", rev: false, text: "Nach sozialen Aktivitäten bin ich erschöpft, auch wenn sie gut verlaufen sind." },
    { id: 18, code: "R4", domain: "R", rev: false, text: "Ich habe feste Abläufe (z. B. morgens, beim Essen, auf Wegen), von denen ich ungern abweiche." },
    { id: 19, code: "DSA1", domain: "D", sub: "SozialeAngst", rev: false, text: "Mein Unbehagen in Gesellschaft kommt vor allem von der Angst, negativ bewertet zu werden." },
    { id: 20, code: "S4", domain: "S", rev: false, text: "Grelles oder flackerndes Licht strengt mich schnell an." },
    { id: 21, code: "K6", domain: "K", rev: false, text: "Blickkontakt ist für mich unangenehm, anstrengend oder etwas, an das ich bewusst denken muss." },
    { id: 22, code: "R5", domain: "R", rev: false, text: "Mir fallen Details, Muster oder Zahlen auf, die andere übersehen." },
    { id: 23, code: "M4", domain: "M", rev: false, text: "In Gesellschaft fühle ich mich, als würde ich eine Rolle spielen, die nicht ganz ich bin." },
    { id: 24, code: "E3", domain: "E", rev: true, text: "Als Kind fand ich leicht Anschluss an Gleichaltrige.",
      neg: "Als Kind fand ich *nicht* leicht Anschluss an Gleichaltrige." },
    { id: 25, code: "S5", domain: "S", rev: false, text: "Bestimmte Lebensmittel esse ich wegen ihrer Konsistenz oder ihres Geruchs nicht." },
    { id: 26, code: "K7", domain: "K", rev: false, text: "Ungeschriebene soziale Regeln musste ich mir bewusst erarbeiten, statt sie einfach zu wissen." },
    { id: 27, code: "R6", domain: "R", rev: false, text: "Ich habe wiederkehrende Bewegungen oder Angewohnheiten, die mich beruhigen (z. B. wippen, mit Gegenständen spielen)." },
    { id: 28, code: "DI1", domain: "D", sub: "Introversion", rev: false, text: "Ich bin gern allein, verstehe soziale Situationen aber intuitiv, wenn ich drin bin." },
    { id: 29, code: "M5", domain: "M", rev: true, text: "Ich verhalte mich in Gesellschaft genauso wie allein, ohne darüber nachzudenken.",
      neg: "In Gesellschaft verhalte ich mich *nicht* so wie allein, sondern achte bewusst darauf." },
    { id: 30, code: "K8", domain: "K", rev: true, text: "Ich merke schnell, wenn sich jemand im Gespräch langweilt.",
      neg: "Ich merke *nicht* schnell, wenn sich jemand im Gespräch langweilt." },
    { id: 31, code: "S6", domain: "S", rev: false, text: "Wenn viele Reize gleichzeitig auf mich einwirken, brauche ich danach Rückzug." },
    { id: 32, code: "E4", domain: "E", rev: false, text: "Als Kind habe ich mich oft anders gefühlt als die anderen, ohne zu wissen, warum." },
    { id: 33, code: "R7", domain: "R", rev: true, text: "Wenn ich in etwas vertieft bin, kann ich problemlos unterbrechen und umschalten.",
      neg: "Wenn ich in etwas vertieft bin, kann ich *nicht* problemlos unterbrechen und umschalten." },
    { id: 34, code: "K9", domain: "K", rev: false, text: "Freundschaften zu pflegen kostet mich mehr Energie, als es bei anderen zu sein scheint." },
    { id: 35, code: "M6", domain: "M", rev: false, text: "Ich achte bewusst darauf, „normal“ zu wirken (Mimik, Tonfall, Blickkontakt)." },
    { id: 36, code: "DA2", domain: "D", sub: "ADHS", rev: false, text: "Ich werde schnell unruhig und brauche ständig neue Reize." },
    { id: 37, code: "S7", domain: "S", rev: true, text: "Unerwartete Berührungen (z. B. Schulterklopfen) sind für mich kein Problem.",
      neg: "Unerwartete Berührungen (z. B. Schulterklopfen) sind für mich *sehr wohl ein Problem*." },
    { id: 38, code: "R8", domain: "R", rev: false, text: "Ich arbeite mich in Themen ein, bis ich sie sehr vollständig verstanden habe, auch wenn das niemand verlangt." },
    { id: 39, code: "K10", domain: "K", rev: false, text: "Andere haben mir gesagt, ich wirke unhöflich, zu direkt oder desinteressiert, obwohl ich das nicht wollte." },
    { id: 40, code: "E5", domain: "E", rev: false, text: "Als Kind haben Geräusche, Kleidung oder Essen bei mir starke Reaktionen ausgelöst." },
    { id: 41, code: "M7", domain: "M", rev: false, text: "Nach Gesprächen gehe ich sie im Kopf noch einmal durch, um zu prüfen, ob ich mich richtig verhalten habe." },
    { id: 42, code: "K11", domain: "K", rev: true, text: "Bei Treffen ohne klaren Zweck (z. B. Partys) fühle ich mich wohl und weiß, wie ich mich verhalten soll.",
      neg: "Bei Treffen ohne klaren Zweck (z. B. Partys) fühle ich mich *nicht* wohl und weiß nicht recht, wie ich mich verhalten soll." },
    { id: 43, code: "R9", domain: "R", rev: true, text: "Neue, unbekannte Situationen (neuer Ort, neues Restaurant) reizen mich eher, als dass sie mich stressen.",
      neg: "Neue, unbekannte Situationen (neuer Ort, neues Restaurant) *stressen* mich eher, als dass sie mich reizen." },
    { id: 44, code: "S8", domain: "S", rev: false, text: "Körpersignale wie Hunger, Durst, Schmerz oder Kälte nehme ich spät oder ungewöhnlich stark wahr." },
    { id: 45, code: "DSA2", domain: "D", sub: "Vertraute", rev: false, text: "Mit Menschen, die ich gut kenne, fällt mir Kommunikation völlig leicht." },
    { id: 46, code: "M8", domain: "M", rev: false, text: "Ich unterdrücke Verhaltensweisen (z. B. Bewegungen, Themen), weil sie anderen seltsam vorkommen könnten." },
    { id: 47, code: "K12", domain: "K", rev: false, text: "Ich spreche manchmal lange über ein Thema, ohne zu merken, dass der andere das Interesse verloren hat." },
    { id: 48, code: "E6", domain: "E", rev: false, text: "Erwachsene (Eltern, Lehrer) haben mich als Kind als „eigen“, „altklug“ oder sehr empfindlich beschrieben." },
    { id: 49, code: "R10", domain: "R", rev: false, text: "Ich bestehe auf Dingen, die anderen kleinlich vorkommen, wenn etwas „nicht richtig“ gemacht wird." },
    { id: 50, code: "DDT", domain: "D", sub: "SpaeterBeginn", rev: false, text: "Meine Schwierigkeiten mit anderen Menschen haben erst in einer bestimmten Lebensphase oder nach belastenden Erlebnissen begonnen." }
  ];
  const BEREICHE = ["K", "R", "S", "M", "E"];
  const BEREICH_NAMEN = { K: "Soziale Kommunikation", R: "Routinen & Interessen", S: "Sensorik", M: "Masking", E: "Kindheit" };
  const SKALA = ["trifft gar nicht zu", "eher nicht", "eher", "trifft voll zu"];
  const PAARE = [[16, 30], [6, 42], [12, 18], [2, 43], [14, 31]];
  const STUFEN = { kaum: "Kaum Hinweise", einige: "Einige Züge", deutlich: "Deutliche Hinweise, Abklärung sinnvoll" };
  // Schwellen gelten für den ungerundeten Wert. EPS fängt nur Rundungsreste der Gleitkommarechnung ab (z. B. 2.1999999999 statt 2.2).
  const EPS = 1e-9;
  const ab = (wert, schwelle) => wert + EPS >= schwelle;

  // ---------- Auswertung (reine Funktionen, getestet) ----------
  const istAntwort = x => x === 1 || x === 2 || x === 3 || x === 4;
  function antwortVon(answers, id) {
    if (!answers) return undefined;
    const x = Number(Array.isArray(answers) ? answers[id - 1] : answers[id]);
    return istAntwort(x) ? x : undefined;
  }
  const offeneFragen = answers => ITEMS.filter(it => antwortVon(answers, it.id) === undefined).map(it => it.id);
  const adjustiert = (item, antwort) => item.rev ? 5 - antwort : antwort;
  function stufe(wert) { return ab(wert, 2.8) ? "deutlich" : ab(wert, 2.2) ? "einige" : "kaum"; }

  // answers: Objekt { id: 1..4 } (Schlüssel 1 bis 50) oder Array mit 50 Werten in Reihenfolge der ids.
  function scoreTest(answers) {
    const offen = offeneFragen(answers);
    if (offen.length) throw new Error("Noch " + offen.length + " offen");
    const roh = {}, adj = {};
    ITEMS.forEach(it => { roh[it.id] = antwortVon(answers, it.id); adj[it.id] = adjustiert(it, roh[it.id]); });
    const nachCode = {}; ITEMS.forEach(it => { nachCode[it.code] = roh[it.id]; });

    const bereiche = {};
    BEREICHE.forEach(b => {
      const its = ITEMS.filter(it => it.domain === b), summe = its.reduce((s, it) => s + adj[it.id], 0), mittel = summe / its.length;
      bereiche[b] = { name: BEREICH_NAMEN[b], summe, anzahl: its.length, mittel, stufe: stufe(mittel) };
    });
    const autismus = ITEMS.filter(it => it.domain !== "D");
    const summe = autismus.reduce((s, it) => s + adj[it.id], 0), gesamt = summe / autismus.length;
    const K = bereiche.K.mittel, M = bereiche.M.mittel, E = bereiche.E.mittel;

    const flags = {
      adhs: nachCode.DA1 >= 3 || nachCode.DA2 >= 3,
      sozialeAngst: nachCode.DSA1 >= 3,
      introversion: nachCode.DI1 >= 3 && !ab(K, 2.2),
      vertraute: nachCode.DSA2 >= 3,
      spaeterBeginn: nachCode.DDT >= 3
    };
    const kindheitStuetzt = ab(E, 2.5);
    const maskingHinweis = ab(M, 2.8) && !ab(K, 2.8);

    const paare = PAARE.map(([a, b]) => ({ a, b, diff: Math.abs(adj[a] - adj[b]), widerspruch: Math.abs(adj[a] - adj[b]) >= 2 }));
    const widersprueche = paare.filter(p => p.widerspruch).length;

    // Auffälligste Aussagen: adjustiert 4, K und E zuerst, sonst nach id; höchstens 5
    const auffaellig = autismus.filter(it => adj[it.id] === 4)
      .sort((x, y) => ((x.domain === "K" || x.domain === "E") ? 0 : 1) - ((y.domain === "K" || y.domain === "E") ? 0 : 1) || x.id - y.id)
      .slice(0, 5).map(it => ({ id: it.id, code: it.code, domain: it.domain, rev: it.rev, text: it.rev ? it.neg : it.text }));

    const deutlicheBereiche = BEREICHE.filter(b => ab(bereiche[b].mittel, 2.8));
    let empfehlung;
    if (ab(gesamt, 2.8) && kindheitStuetzt) empfehlung = 1;
    else if (ab(gesamt, 2.8)) empfehlung = 2;
    else if (ab(gesamt, 2.2) && deutlicheBereiche.length >= 2) empfehlung = 3;
    else if (ab(gesamt, 2.2)) empfehlung = 4;
    else empfehlung = 5;

    return {
      bereiche, summe, gesamt, stufe: stufe(gesamt), flags, kindheitStuetzt, maskingHinweis,
      konsistenz: { paare, widersprueche, hinweis: widersprueche >= 2 },
      auffaellig, deutlicheBereiche, empfehlung, adhsZusatz: flags.adhs
    };
  }

  // ---------- Texte des Berichts (rein, getestet) ----------
  const EMPFEHLUNG = {
    1: "Abklärung sinnvoll. Anlaufstelle: Spezialambulanz für Autismus im Erwachsenenalter oder Fachärztin/Facharzt für Psychiatrie mit Diagnostik-Schwerpunkt Autismus.",
    2: "Abklärung möglich. Kläre aber zuerst in einem psychotherapeutischen Erstgespräch, ob andere Ursachen besser passen.",
    4: "Einige Züge. Eine Abklärung lohnt sich vor allem, wenn du im Alltag darunter leidest (Erschöpfung, Konflikte, Überforderung).",
    5: "Aus Testsicht keine Abklärung nötig. Wenn du trotzdem Leidensdruck hast, sprich mit einer Fachperson."
  };
  EMPFEHLUNG[3] = EMPFEHLUNG[1];
  const KOPF_HINWEIS = "Das ist ein inoffizieller Selbsttest und keine Diagnose. Er zeigt nur, ob sich eine fachliche Abklärung lohnen könnte.";
  const GRENZEN = "Der Test ist nicht normiert und beruht auf Selbsteinschätzung. Masking kann die Werte senken, ADHS oder soziale Angst können sie erhöhen. " +
    "Für einen Vergleich kannst du validierte Tests wie den AQ oder den RAADS-R machen.";

  function berichtTexte(r) {
    const dafuer = [], dagegen = [], alternativen = [];
    BEREICHE.forEach(b => { if (ab(r.bereiche[b].mittel, 2.8)) dafuer.push("Deutliche Ausprägung im Bereich " + BEREICH_NAMEN[b] + "."); });
    if (r.kindheitStuetzt) dafuer.push("Die Merkmale reichen nach deiner Einschätzung bis in die Kindheit zurück. Das ist ein wichtiges Kriterium.");
    if (r.maskingHinweis) dafuer.push("Hohe Masking-Werte: Du passt dich womöglich stark an, dadurch können andere Werte niedriger ausfallen, als es deinem Erleben entspricht.");

    BEREICHE.forEach(b => { if (!ab(r.bereiche[b].mittel, 2.2)) dagegen.push("Kaum Auffälligkeiten im Bereich " + BEREICH_NAMEN[b] + "."); });
    if (!r.kindheitStuetzt) dagegen.push("Wenig Hinweise auf Merkmale in der Kindheit. Bei Autismus sind sie typischerweise von früh an vorhanden.");
    if (r.flags.spaeterBeginn) dagegen.push("Deine Schwierigkeiten haben nach deiner Angabe erst später begonnen. Das spricht eher gegen Autismus und eher für Belastungen, Depression oder Lebensumstände.");
    if (r.flags.sozialeAngst) dagegen.push("Dein Unbehagen in Gesellschaft hängt stark mit Angst vor Bewertung zusammen. Das passt auch zu sozialer Angst.");
    if (r.flags.introversion) dagegen.push("Du bist gern allein, verstehst soziale Situationen aber intuitiv. Das passt eher zu Introversion.");
    if (r.flags.vertraute) dagegen.push("Mit Vertrauten fällt dir Kommunikation leicht. Das ist ein schwaches Gegenargument, denn das ist auch bei Autismus oft so.");
    if (r.konsistenz.hinweis) dagegen.push("Antworten teils widersprüchlich, Ergebnis vorsichtig lesen.");
    if (!dagegen.length) dagegen.push("Aus deinen Antworten ergeben sich keine nennenswerten Gegenargumente.");

    // Nur Flags, die auf eine andere oder zusätzliche Erklärung zeigen. "Vertraute" ist keine eigene Erklärung, es steht nur bei den Gegenargumenten.
    if (r.flags.adhs) alternativen.push({ titel: "ADHS", text: "ADHS-Anteile möglich. ADHS tritt häufig zusammen mit Autismus auf und schließt ihn nicht aus." });
    if (r.flags.sozialeAngst) alternativen.push({ titel: "Soziale Angst", text: "Unbehagen in Gesellschaft, das vor allem aus der Sorge entsteht, negativ bewertet zu werden. Kann allein oder zusätzlich zu Autismus vorkommen." });
    if (r.flags.introversion) alternativen.push({ titel: "Introversion", text: "Ein Persönlichkeitszug, keine Störung: Man braucht Zeit für sich, versteht soziale Situationen aber intuitiv." });
    if (r.flags.spaeterBeginn) alternativen.push({ titel: "Belastungen, Depression oder Lebensumstände", text: "Beginnen soziale Schwierigkeiten erst später oder nach belastenden Erlebnissen, passen diese Ursachen oft besser. Ein psychotherapeutisches Erstgespräch kann das klären." });

    return {
      kopf: KOPF_HINWEIS, stufeText: STUFEN[r.stufe], dafuer, auffaellig: r.auffaellig, dagegen, alternativen,
      empfehlung: EMPFEHLUNG[r.empfehlung], empfehlungZusatz: r.adhsZusatz ? "Erwäge zusätzlich eine ADHS-Abklärung." : "", grenzen: GRENZEN
    };
  }

  // ---------- Oberfläche (nur im Browser) ----------
  const SPEICHER = "wv-selbsttest";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const betont = s => esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  const zahl = w => w.toLocaleString("de-AT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  function laden() {
    try { const s = JSON.parse(localStorage.getItem(SPEICHER) || "null"); if (s && typeof s === "object" && s.a && typeof s.a === "object") return s; } catch (e) {}
    return null;
  }
  function speichern(s) { try { localStorage.setItem(SPEICHER, JSON.stringify(s)); } catch (e) {} }
  function loeschen() { try { localStorage.removeItem(SPEICHER); } catch (e) {} }

  let box = null, stand = null, markiert = false;
  const anzahl = () => ITEMS.length - offeneFragen(stand ? stand.a : null).length;

  function start(el) {
    box = el;
    stand = laden();
    if (stand && stand.phase === "bericht" && offeneFragen(stand.a).length) stand.phase = "test";
    markiert = false;
    zeichne();
  }
  function status() {
    if (!stand) return "50 Aussagen, etwa 10 Minuten. Alles bleibt auf diesem Gerät.";
    if (stand.phase === "bericht") return "Ausgewertet. Die Antworten liegen nur auf diesem Gerät.";
    return anzahl() + " von 50 beantwortet";
  }
  function zeichne() {
    if (!box) return;
    if (!stand) box.innerHTML = introHtml();
    else if (stand.phase === "bericht") box.innerHTML = berichtHtml(scoreTest(stand.a));
    else { box.innerHTML = testHtml(); fortschritt(); }
    const s = document.getElementById("st-kurz"); if (s) s.textContent = status();
  }

  function introHtml() {
    return '<section class="karte st-karte" aria-labelledby="st-intro"><h2 id="st-intro">Inoffizieller Selbsttest</h2>' +
      "<p class=\"st-p\">Ein inoffizieller Selbsttest auf autistische Züge mit 50 Aussagen. Er ist keine Diagnose und zeigt nur, ob sich eine fachliche Abklärung lohnen könnte.</p>" +
      '<p class="st-p">Deine Antworten und das Ergebnis bleiben ausschließlich auf diesem Gerät. Nichts wird gesendet.</p>' +
      '<p class="privat">Antworte spontan, so wie du wirklich bist, nicht wie du in Gesellschaft wirkst.</p>' +
      '<button type="button" class="knopf st-los" data-st="start">Starten</button></section>';
  }

  function frageHtml(it, i) {
    const a = antwortVon(stand.a, it.id), offen = markiert && a === undefined;
    return '<fieldset class="st-frage' + (offen ? " offen" : "") + '" id="st-f' + it.id + '" data-id="' + it.id + '">' +
      '<legend><span class="st-nr">' + (i + 1) + "</span>" + esc(it.text) + "</legend>" +
      '<div class="st-skala">' + SKALA.map((t, k) => '<label><input type="radio" name="st-q' + it.id + '" value="' + (k + 1) + '"' + (a === k + 1 ? " checked" : "") +
        '><span><b>' + (k + 1) + "</b>" + esc(t) + "</span></label>").join("") + "</div>" +
      '<p class="st-offen-text"' + (offen ? "" : " hidden") + ">Noch offen</p></fieldset>";
  }
  function testHtml() {
    let h = '<div class="st-test"><div class="st-fort" id="st-fort"><div class="st-fort-zeile"><b id="st-fort-text"></b><span id="st-fort-offen"></span></div>' +
      '<div class="balken"><i id="st-fort-i"></i></div></div>';
    for (let teil = 0; teil < 5; teil++) {
      h += '<section class="karte st-karte" aria-labelledby="st-teil' + (teil + 1) + '"><h2 id="st-teil' + (teil + 1) + '">Teil ' + (teil + 1) + " von 5 <span>Aussagen " +
        (teil * 10 + 1) + "–" + (teil * 10 + 10) + "</span></h2>" + ITEMS.slice(teil * 10, teil * 10 + 10).map((it, k) => frageHtml(it, teil * 10 + k)).join("") + "</section>";
    }
    h += '<div class="st-ende"><p class="st-meldung" id="st-meldung" role="alert"></p><div class="reihe"><button type="button" class="knopf st-los" data-st="fertig">Fertig</button>' +
      '<button type="button" class="knopf leise" data-st="loeschen">Antworten löschen</button></div></div></div>';
    return h;
  }
  function fortschritt() {
    const n = anzahl(), offen = ITEMS.length - n, t = document.getElementById("st-fort-text"); if (!t) return;
    t.textContent = n + " von 50";
    document.getElementById("st-fort-i").style.width = (n / ITEMS.length * 100) + "%";
    const o = document.getElementById("st-fort-offen"), m = document.getElementById("st-meldung");
    const text = markiert && offen ? "Noch " + offen + " offen" : "";
    o.textContent = text; if (m) m.textContent = text;
    const s = document.getElementById("st-kurz"); if (s) s.textContent = status();
  }
  function fertig() {
    const offen = offeneFragen(stand.a);
    if (offen.length) {
      markiert = true;
      ITEMS.forEach(it => {
        const f = document.getElementById("st-f" + it.id); if (!f) return;
        const istOffen = offen.includes(it.id);
        f.classList.toggle("offen", istOffen); f.querySelector(".st-offen-text").hidden = !istOffen;
      });
      fortschritt();
      const erste = document.getElementById("st-f" + offen[0]);
      if (erste) {
        const ruhig = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
        erste.scrollIntoView({ block: "center", behavior: ruhig ? "auto" : "smooth" });
        const r = erste.querySelector("input"); if (r) try { r.focus({ preventScroll: true }); } catch (e) {}
      }
      return;
    }
    stand.phase = "bericht"; speichern(stand); markiert = false; zeichne(); window.scrollTo(0, 0);
  }

  function liste(punkte) { return '<ul class="st-liste">' + punkte.map(p => "<li>" + esc(p) + "</li>").join("") + "</ul>"; }
  function berichtHtml(r) {
    const t = berichtTexte(r);
    let h = '<section class="karte st-karte st-kopf" data-stufe="' + r.stufe + '" aria-labelledby="st-b1"><h2 id="st-b1">Ergebnis</h2>' +
      '<div class="gross"><b>' + zahl(r.gesamt) + '</b><span>von 4</span></div><p class="st-stufe">' + esc(t.stufeText) + "</p>" +
      '<p class="st-p">' + esc(t.kopf) + "</p></section>";
    h += '<section class="karte st-karte" aria-labelledby="st-b2"><h2 id="st-b2">Bereiche <span>Skala 1 bis 4</span></h2><div class="st-bereiche">' +
      BEREICHE.map(b => {
        const x = r.bereiche[b];
        return '<div class="st-bereich" data-stufe="' + x.stufe + '"><div class="st-bereich-kopf"><b>' + esc(x.name) + "</b><span>" + zahl(x.mittel) + "</span></div>" +
          '<div class="balken st-balken" aria-hidden="true"><i style="width:' + Math.max(2, (x.mittel - 1) / 3 * 100) + '%"></i></div><p class="st-bereich-stufe">' + esc(STUFEN[x.stufe]) + "</p></div>";
      }).join("") + "</div></section>";
    h += '<section class="karte st-karte" aria-labelledby="st-b3"><h2 id="st-b3">Was dafür spricht</h2>' +
      (t.dafuer.length ? liste(t.dafuer) : "") +
      (t.auffaellig.length ? '<p class="st-unter">Auffälligste Aussagen</p><ul class="st-liste st-zitate">' + t.auffaellig.map(a => "<li>„" + betont(a.text) + "“</li>").join("") + "</ul>" : "") +
      (!t.dafuer.length && !t.auffaellig.length ? '<p class="st-p">Aus deinen Antworten ergeben sich keine deutlichen Hinweise.</p>' : "") + "</section>";
    h += '<section class="karte st-karte" aria-labelledby="st-b4"><h2 id="st-b4">Was dagegen spricht</h2>' + liste(t.dagegen) + "</section>";
    h += '<section class="karte st-karte" aria-labelledby="st-b5"><h2 id="st-b5">Was stattdessen (oder zusätzlich) dahinterstecken könnte</h2>' +
      (t.alternativen.length ? '<ul class="st-liste">' + t.alternativen.map(a => "<li><b>" + esc(a.titel) + ":</b> " + esc(a.text) + "</li>").join("") + "</ul>"
        : '<p class="st-p">Aus deinen Antworten ergibt sich kein Hinweis auf eine andere Erklärung.</p>') + "</section>";
    h += '<section class="karte st-karte" aria-labelledby="st-b6"><h2 id="st-b6">Empfehlung</h2><p class="st-empf">' + esc(t.empfehlung) + "</p>" +
      (t.empfehlungZusatz ? '<p class="st-p">' + esc(t.empfehlungZusatz) + "</p>" : "") + "</section>";
    h += '<div class="reihe st-knoepfe"><button type="button" class="knopf st-los" data-st="neu">Test neu starten</button><button type="button" class="knopf leise" data-st="loeschen">Antworten löschen</button></div>';
    h += '<p class="st-grenzen"><b>Grenzen.</b> ' + esc(t.grenzen) + "</p>";
    return h;
  }

  function aktion(was) {
    if (was === "start") { stand = { v: 1, phase: "test", a: {} }; speichern(stand); markiert = false; zeichne(); window.scrollTo(0, 0); return; }
    if (was === "fertig") { fertig(); return; }
    if (was === "neu") {
      if (!confirm("Test neu starten? Deine bisherigen Antworten werden dabei gelöscht.")) return;
      loeschen(); stand = { v: 1, phase: "test", a: {} }; speichern(stand); markiert = false; zeichne(); window.scrollTo(0, 0); return;
    }
    if (was === "loeschen") {
      if (!confirm("Alle Antworten und das Ergebnis von diesem Gerät löschen?")) return;
      loeschen(); stand = null; markiert = false; zeichne(); window.scrollTo(0, 0);
    }
  }
  function antworten(ev) {
    const inp = ev.target; if (!inp || inp.type !== "radio" || !/^st-q\d+$/.test(inp.name)) return;
    const id = Number(inp.name.slice(4)), w = Number(inp.value);
    if (!stand || !istAntwort(w)) return;
    stand.a[id] = w; speichern(stand);
    const f = document.getElementById("st-f" + id);
    if (f && f.classList.contains("offen")) { f.classList.remove("offen"); f.querySelector(".st-offen-text").hidden = true; }
    fortschritt();
  }
  function binden(el) {
    el.addEventListener("click", ev => { const b = ev.target.closest("[data-st]"); if (b) aktion(b.dataset.st); });
    el.addEventListener("change", antworten);
  }

  const api = { ITEMS, BEREICHE, BEREICH_NAMEN, STUFEN, PAARE, scoreTest, berichtTexte, stufe, offeneFragen, adjustiert,
    start(el) { if (el && !el.dataset.stGebunden) { el.dataset.stGebunden = "1"; binden(el); } start(el); } };
  if (typeof module === "object" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.WVSelbsttest = api;
})();
