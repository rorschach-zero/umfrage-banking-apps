// Automatisch erzeugt aus /index.html (sha256 2aa997a3e1cbabe55f5214224af0879d283d1977e4a4818f1417f53c801821af) durch fragebogen/bauen.py.
// Nicht von Hand bearbeiten. Unterschiede zum Original: nur die drei Zeilen mit «VORSCHAU».
/* ---------- Konfiguration ---------- */
const ENDPUNKT = ""; // VORSCHAU: kein Empfaenger, nichts verlaesst die Seite
const BOTSCHAFTEN_AKTIV = false;   // Botschaftentest gestrichen nach Pruefung m2 (29.10.): A und B werden vorher erklaert, C nicht, kein fairer Vergleich
const DAUER_TEXT = "6 bis 8 Minuten"; // Pretest 29.10.2026: 3:40, 4:22, 6:00, 8:00
const VERSION = "3.35";                   // Stand des Fragebogens, wird mitgespeichert. 3.34 (05.11.2026): Kennung kann das Kürzel der teilenden Gruppenperson tragen (WA-ES-…). 3.35 (05.11.2026): Startmessung (geoeffnet/begonnen, Blatt «Starts»). Fragen und Antworten unverändert
const KONTAKT = "umfrage@hydeout.ch";    // Kontakt der Studierendengruppe fuer Rueckfragen
// Sprachen: die Seite zeigt Deutsch, Franzoesisch, Italienisch oder Englisch (Woerterbuch in sprachen.js, Schluessel ist der
// deutsche Wortlaut). Gespeichert werden immer die deutschen Antwortwerte; die gewaehlte Sprache steht in der Spalte «sprache».
const FLAGGEN = {
 de:'<svg viewBox="0 0 5 3" aria-hidden="true" preserveAspectRatio="none"><rect width="5" height="3" fill="#FFCE00"/><rect width="5" height="2" fill="#DD0000"/><rect width="5" height="1" fill="#000"/></svg>',
 fr:'<svg viewBox="0 0 3 2" aria-hidden="true" preserveAspectRatio="none"><rect width="3" height="2" fill="#ED2939"/><rect width="2" height="2" fill="#fff"/><rect width="1" height="2" fill="#002654"/></svg>',
 it:'<svg viewBox="0 0 3 2" aria-hidden="true" preserveAspectRatio="none"><rect width="3" height="2" fill="#CE2B37"/><rect width="2" height="2" fill="#fff"/><rect width="1" height="2" fill="#009246"/></svg>',
 en:'<svg viewBox="0 0 60 30" aria-hidden="true" preserveAspectRatio="none"><clipPath id="fl-uk"><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z"/></clipPath><rect width="60" height="30" fill="#012169"/><path d="M0,0L60,30M60,0L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0L60,30M60,0L0,30" clip-path="url(#fl-uk)" stroke="#C8102E" stroke-width="4"/><path d="M30,0v30M0,15h60" stroke="#fff" stroke-width="10"/><path d="M30,0v30M0,15h60" stroke="#C8102E" stroke-width="6"/></svg>'
};
const SPRACHEN_LISTE = {de:"Deutsch", fr:"Français", it:"Italiano", en:"English"};
let SPRACHE = (new URLSearchParams(location.search).get("lang") || "").toLowerCase(); if (!Object.hasOwn(SPRACHEN_LISTE, SPRACHE)) SPRACHE = "";
const t = s => { if (typeof s !== "string" || !SPRACHE || SPRACHE === "de") return s; const w = (typeof SPRACHEN !== "undefined" && SPRACHEN[SPRACHE]) ? SPRACHEN[SPRACHE][s] : undefined; return w === undefined ? s : w; };
const tf = (s, app) => t(s).replace("{app}", () => app);
const tbLink = () => (!SPRACHE || SPRACHE === "de") ? "teilnahmebedingungen.html" : "teilnahmebedingungen_" + SPRACHE + ".html";
const teilLink = () => "https://umfrage.hydeout.ch/?id=TEIL-" + ((SPRACHE && SPRACHE !== "de") ? "&lang=" + SPRACHE : "");
const dsLink = () => (!SPRACHE || SPRACHE === "de") ? "datenschutz.html" : "datenschutz_" + SPRACHE + ".html";
// Fusszeile traegt die Kennung auf jeder Seite, damit auch jemand, der vor dem Ende aufhoert, seine Verlaufszeile loeschen lassen kann.
function spracheAnwenden() { document.documentElement.lang = (SPRACHE || "de") + (SPRACHE === "de" || !SPRACHE ? "-CH" : ""); document.title = t("Umfrage Kundendienst von Banking-Apps"); const kz = document.getElementById("kopfzeile"); if (kz) kz.textContent = t("Praxisarbeit HFW"); const f = document.querySelector("footer"); if (f) f.textContent = t("Praxisarbeit HFW von Studierenden der KV Business School Zürich, Klasse 601/H25-B · ohne Namen und Kontodaten · Daten nur für diese Arbeit") + " · " + t("Deine Kennung") + " " + A.id; }

const APPS_FEST = ["Yuh","Neon","Zak","Revolut"];
function mischen(a) { const b = a.slice(); for (let k = b.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [b[k], b[j]] = [b[j], b[k]]; } return b; }
let APPS = ["App meiner Hausbank"].concat(mischen(APPS_FEST), ["andere"]); // Hausbank zuoberst (Pretest: fast alle suchen sie zuerst), die vier Neobanken gemischt // Reihenfolge je Teilnahme zufaellig, wird als «reihenfolge» gespeichert
const MERKMALE = [
  "Ich erhalte rasch eine Antwort von einem Menschen",
  "Mein Anliegen wird beim ersten Kontakt gelöst",
  "Ich kann mich direkt mit einem Menschen austauschen",
  "Erreichbar am Abend",
  "Erreichbar am Wochenende",
  "Erreichbar per Telefon",
  "Die Mitarbeitenden sind in der Schweiz",
  "Antwort in der Sprache, die ich bevorzuge",
  "Ich erfahre, wie es mit meinem Anliegen weitergeht",
  "Ich kann ein Problem selbst in der App lösen, ohne jemanden zu kontaktieren"
];
let MERK_ORDER = mischen([...Array(MERKMALE.length).keys()]); // Zeilen der Matrizen je Teilnahme gemischt, in allen Matrizen gleich; Schluessel bleiben an der Originalzeile
const KANTONE = ["Aargau","Appenzell Ausserrhoden","Appenzell Innerrhoden","Basel-Landschaft","Basel-Stadt","Bern","Freiburg","Genf","Glarus","Graubünden","Jura","Luzern","Neuenburg","Nidwalden","Obwalden","Schaffhausen","Schwyz","Solothurn","St. Gallen","Tessin","Thurgau","Uri","Waadt","Wallis","Zug","Zürich"];
const BOTSCHAFTEN = {A:"Bei Yuh antwortet dir eine Person in der Schweiz.", B:"Bei Yuh erreichst du den Kundendienst auch per Telefon.", C:"Bei Yuh hilft dir der Kundendienst in vier Sprachen."};
const S5 = (a,b)=>({stufen:5, links:a, rechts:b});

/* ---------- Antworten ---------- */
function merk(k, v) { try { if (v === undefined) return sessionStorage.getItem("fb_" + k); sessionStorage.setItem("fb_" + k, v); } catch (e) { return null; } } // VORSCHAU: Schluessel mit fb_
function validSurveyId(value) {
  if(typeof value!=="string"||!/^[A-Za-z0-9_-]{1,24}$/.test(value)||value.endsWith("-"))return false;
  return !/^(HS|OR|Y)-/i.test(value)||/^(HS|OR|Y)-[A-Za-z0-9_]{1,12}-[A-Za-z0-9_]{1,8}$/.test(value);
}
function rejectSurveyLink() {
  const text={de:"Dieser Umfragelink ist ungültig. Bitte melde den Link an umfrage@hydeout.ch.",fr:"Ce lien est invalide. Merci de le signaler à umfrage@hydeout.ch.",it:"Questo link non è valido. Segnalalo a umfrage@hydeout.ch.",en:"This survey link is invalid. Please report it to umfrage@hydeout.ch."};
  document.body.innerHTML='<main><h1>'+text[SPRACHE||"de"]+'</h1></main>';
  throw Error("Ungültige Kennung; keine Teilnahme gestartet.");
}
// Group members who share the link (initials only, never respondents). Second slot after the channel: WA-ES-x7k2m9.
const SHARER_CODES=["SA","ES","MG","AM","LB"];
function sharerPrefix(value){const m=/^([A-Z]{2,5})-([A-Z]{2})-$/.exec(value);return !!m&&m[1]!=="HS"&&m[1]!=="OR"&&SHARER_CODES.includes(m[2]);}
const linkParams=new URLSearchParams(location.search);
let idAusAdresse=linkParams.get("id")||"";
if(linkParams.has("id")) {
  const prefix=(/^(?:[A-Z]{2,5}-|(?:HS|OR|Y)-[A-Za-z0-9_]{1,12}-)$/.test(idAusAdresse)&&idAusAdresse!=="HS-"&&idAusAdresse!=="OR-")||sharerPrefix(idAusAdresse);
  if(!(prefix&&idAusAdresse.length<=16)&&!validSurveyId(idAusAdresse))rejectSurveyLink();
}
// Channel paths forward ?p=<initials> from the team app; an unknown or missing code keeps the plain channel prefix.
{const p=linkParams.get("p")||"";if(/^[A-Z]{2,5}-$/.test(idAusAdresse)&&idAusAdresse!=="HS-"&&idAusAdresse!=="OR-"&&sharerPrefix(idAusAdresse+p+"-"))idAusAdresse+=p+"-";}
// Channel prefixes retain their full code and get a separate random suffix per session.
if (idAusAdresse.endsWith("-")) {
  let fruehere=null;try {const g=JSON.parse(merk("stand")||"null");if(g&&g.A&&validSurveyId(g.A.id)&&g.A.id.startsWith(idAusAdresse))fruehere=g.A.id;}catch(e){}
  idAusAdresse=fruehere||(idAusAdresse+Math.random().toString(36).slice(2,8));
}
const storedId=idAusAdresse||merk("id");
if(storedId&&!validSurveyId(storedId))rejectSurveyLink();
const A = { id: storedId || Math.random().toString(36).slice(2,10), variante: merk("variante") || ["A","B","C"][Math.floor(Math.random()*3)], geraet: /Mobi/.test(navigator.userAgent) ? "mobil" : "desktop", herkunft: (() => { try { const von = new URLSearchParams(location.search).get("von") || ""; if (/^[a-z0-9.-]{1,80}$/i.test(von)) return von.toLowerCase(); const h = document.referrer ? new URL(document.referrer).hostname.slice(0, 80) : ""; return h === location.hostname ? "" : h; } catch (e) { return ""; } })() };
merk("id", A.id); merk("variante", A.variante); A.reihenfolge = APPS.slice(1, 5).join("|"); A.merkmale_reihenfolge = MERK_ORDER.map(i => i + 1).join("|");
let start = Date.now();
// Neuladen mitten in der Umfrage (am Handy reicht ein Wischen nach unten) darf die Antworten nicht loeschen.
// Der Stand liegt nur im sessionStorage dieses Tabs: er verlaesst das Geraet nicht und ist mit dem Tab weg.
let wiederherstellen = null;
try { const g = JSON.parse(merk("stand") || "null"); if (g && g.v === VERSION && g.A && g.A.id === A.id) wiederherstellen = g; } catch (e) { wiederherstellen = null; }
if (wiederherstellen) {
  Object.assign(A, wiederherstellen.A);
  const istPerm = (liste, soll) => liste.length === soll.length && soll.every(x => liste.includes(x));
  if (A.reihenfolge && istPerm(A.reihenfolge.split("|"), APPS_FEST)) APPS = ["App meiner Hausbank"].concat(A.reihenfolge.split("|"), ["andere"]); else A.reihenfolge = APPS.slice(1, 5).join("|");
  if (A.merkmale_reihenfolge && istPerm(A.merkmale_reihenfolge.split("|").map(Number), [...Array(MERKMALE.length).keys()].map(n => n + 1))) MERK_ORDER = A.merkmale_reihenfolge.split("|").map(n => Number(n) - 1); else A.merkmale_reihenfolge = MERK_ORDER.map(i => i + 1).join("|");
  if (wiederherstellen.start) start = wiederherstellen.start;
  if (!SPRACHE && Object.hasOwn(SPRACHEN_LISTE, String(A.sprache))) SPRACHE = A.sprache;
}
if (!SPRACHE) SPRACHE = "de"; A.sprache = SPRACHE;
// Start measurement (3.35): "geoeffnet" when the page shows the survey with a valid id, "begonnen" on the start button.
// Once per id and tab session. Sends only id, event, language, device, version; the receiver adds time and channel.
// Fire-and-forget: sendBeacon, else fetch keepalive; every error is swallowed, the survey never waits for it.
function startEreignis(ereignis) {
  try {
    if (!ENDPUNKT || beendet() || merk("ereignis_" + ereignis) === A.id) return;
    merk("ereignis_" + ereignis, A.id);
    const body = JSON.stringify({typ:"start", id:A.id, ereignis:ereignis, sprache:SPRACHE, geraet:A.geraet, version:VERSION});
    if (navigator.sendBeacon && navigator.sendBeacon(ENDPUNKT, new Blob([body], {type:"text/plain"}))) return;
    fetch(ENDPUNKT, {method:"POST", headers:{"Content-Type":"text/plain"}, body:body, keepalive:true}).catch(() => {});
  } catch (e) {}
}
function sichern() { try { merk("stand", JSON.stringify({v: VERSION, A: A, i: i, start: start})); } catch (e) {} }
let verlaufGemeldet = -1;
// Wo steigen Leute aus? Beim Verlassen des Tabs geht die Nummer des aktuellen Schirms an den Empfaenger (Blatt «Verlauf»), ohne Antworten.
// Bei jedem Verlassen, sofern der Schirm ein anderer ist als bei der letzten Meldung (zurueck und wieder vor erzeugt neue Meldungen); nicht nach dem Senden, nicht beim Ausschluss, nicht nach Annahmeschluss. keepalive, damit der Aufruf das Schliessen ueberlebt. Abbruchstelle in der Auswertung ist die zeitlich letzte Zeile je Kennung (Feldprotokoll).
function verlauf() { try { if (!ENDPUNKT || A._gesendet || A.abbruch || i < 1 || i === verlaufGemeldet || beendet()) return; const s = liste()[i]; if (!s) return; verlaufGemeldet = i; fetch(ENDPUNKT, {method:"POST", headers:{"Content-Type":"text/plain"}, body: JSON.stringify({typ:"verlauf", id:A.id, version:VERSION, sprache:SPRACHE, geraet:A.geraet, herkunft:A.herkunft || "", schritt:s.id || s.prefix || "", nr:i, dauer_s: Math.round((Date.now()-start)/1000)}), keepalive:true}).catch(() => {}); } catch (e) {} }
window.addEventListener("beforeunload", sichern); window.addEventListener("pagehide", () => { sichern(); verlauf(); }); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { sichern(); verlauf(); } });
const hauptapp = () => A.t2 || (Array.isArray(A.t1) && A.t1.length === 1 ? A.t1[0] : "");
const nutztYuh = () => Array.isArray(A.t1) && (A.t1.includes("Yuh") || (A.t1.includes("andere") && /yuh/i.test(A.t1_andere || "")));
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
// Eingetippte Namen stehen spaeter in Fragetiteln, die als HTML gesetzt werden: darum hier maskiert.
const anzeige = o => o==="App meiner Hausbank" ? (A.t1_hausbank ? esc(A.t1_hausbank) : t("deiner Hausbank")) : (o==="andere" && A.t1_andere ? esc(A.t1_andere) : esc(o));
const hauptappName = () => anzeige(hauptapp());
const kenntYuh = () => nutztYuh() || A.t13a === "ja" || A.t6 === "Yuh" || A.t3c_app === "Yuh";   // Yuh-Nutzende kennen Yuh; t13a wird fuer sie nicht gezeigt und beim Senden auf «ja» gesetzt

/* ---------- Bildschirme ---------- */
const S = [
 {id:"start", art:"info", kicker:"Praxisarbeit HFW", titel:"Umfrage zu Banking-Apps", text:`Wie erlebst du den Kundendienst deiner Banking-App? Studierende der KV Business School Zürich wollen es wissen.`, html: () => `<div class="sprachen" role="group" aria-label="${t("Sprache")}">${Object.keys(SPRACHEN_LISTE).map(k => `<button type="button" class="sprache" data-lang="${k}" aria-pressed="${SPRACHE===k}" lang="${k}" aria-label="${SPRACHEN_LISTE[k]}"><span class="flagge">${FLAGGEN[k]}</span><span class="lname" aria-hidden="true">${SPRACHEN_LISTE[k]}</span><span class="lcode" aria-hidden="true">${k.toUpperCase()}</span></button>`).join("")}</div><div class="gewinn"><div class="ikon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12v10H4V12"/><path d="M2 7h20v5H2z"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg></div><div class="betrag">CHF 100.–</div><b>${t("Galaxus-Gutschein zu gewinnen")}</b><p class="sub">${t("Unter allen, die bis zum Schluss ausfüllen und eine Mailadresse hinterlassen.")}</p></div><p class="kurz"><b>${t(DAUER_TEXT)}</b> · ${t("ohne Namen und Kontodaten")}</p><div class="start-unten"><p class="hinweis">${t("Mit «Umfrage starten» stimmst du der Teilnahme zu.")} <a href="${dsLink()}" target="_blank" rel="noopener">${t("Datenschutz zur Umfrage")}</a> · <a href="${tbLink()}" target="_blank" rel="noopener">${t("Teilnahmebedingungen")}</a></p><details><summary>${t("Details zur Teilnahme")}</summary><p>${t("Unter allen vollständigen Antworten mit Mailadresse verlosen wir einen Galaxus-Gutschein im Wert von 100 Franken (16 bis 65 Jahre, Wohnsitz Schweiz).")}</p><p>${t("Gehörst du nicht zur Zielgruppe (Schweiz, 16 bis 65, Banking-App), endet die Umfrage nach bis zu drei Fragen; gespeichert werden dann nur diese Antworten.")} ${t("Hörst du vorher auf, merken wir uns nur die Stelle, keine Antworten.")} ${t("Die Rohdaten bleiben bei der Studierendengruppe, der Praxispartner wird am Ende genannt.")} ${t("Fragen mit Stern sind Pflicht.")}</p></details></div>`, knopf:"Umfrage starten"},
 {id:"s1", art:"einfach", pflicht:true, titel:"Wohnst du in der Schweiz?", optionen:["ja","nein"], ende: v => v==="nein"},
 {id:"s2", art:"einfach", pflicht:true, titel:"Wie alt bist du?", optionen:["unter 16","16 bis 29","30 bis 49","50 bis 65","über 65"], ende: v => v==="unter 16"||v==="über 65"},
 {id:"s3", art:"einfach", pflicht:true, titel:"Nutzt du zurzeit mindestens eine Banking-App auf dem Handy?", optionen:["ja","nein"], ende: v => v==="nein"},
 {id:"t0", art:"offen", pflicht:false, titel:"Welche Banking-Apps kennst du, auch wenn du sie nicht nutzt?", hinweis:"Schreib bis zu drei Namen, die dir als Erstes einfallen. Freiwillig."},
 {id:"t1", art:"mehrfach", pflicht:true, titel:"Welche dieser Banking-Apps nutzt du zurzeit?", hinweis:"Mehrfachauswahl möglich.", optionen:APPS, texte:{"App meiner Hausbank":{key:"t1_hausbank", label:"Welche Bank?"}, "andere":{key:"t1_andere", label:"Welche App?"}}},
 {id:"t2", art:"einfach", pflicht:true, titel:"Welche davon nutzt du am häufigsten?", optionen: () => A.t1, zeigen: () => Array.isArray(A.t1) && A.t1.length > 1},
 {id:"t2b", art:"einfach", pflicht:true, titel: () => tf("Welche Rolle spielt {app} für dich?", hauptappName()), optionen:["meine wichtigste Bankverbindung, der Lohn oder das Haupteinkommen kommt dort an","meine wichtigste Bankverbindung, aber das Haupteinkommen kommt woanders an","ein Zweitkonto für bestimmte Zwecke","ich habe kein regelmässiges Einkommen","keine Angabe"]},
 {id:"t3b", art:"einfach", pflicht:true, titel: () => tf("Als du zuletzt ein Problem mit {app} hattest: Was hast du zuerst getan?", hauptappName()), optionen:["Hilfe in der App oder bei den häufigen Fragen gesucht","Im Internet gesucht","Den Chatbot der App genutzt","Den Mitarbeitenden geschrieben, per Chat oder E-Mail","Angerufen","Bekannte gefragt","Zunächst nichts","Anderes","Ich hatte noch nie ein Problem","Weiss ich nicht mehr"]},
 {id:"t3c", art:"einfach", pflicht:true, titel:"Hast du in den letzten zwölf Monaten eine Banking-App wegen eines Problems, das nicht gelöst wurde, seltener oder gar nicht mehr genutzt?", hinweis:"Wenn das bei mehreren Apps vorkam: Denk an die letzte.", optionen:["ja","nein","weiss nicht"]},
 {id:"t3c2", art:"einfach", pflicht:true, titel:"Hattest du wegen dieses Problems den Kundendienst dieser App kontaktiert?", hinweis:"Kontakt heisst: geschrieben, gechattet, auch mit einem Chatbot, oder angerufen.", optionen:["ja","nein","weiss nicht"], zeigen: () => A.t3c==="ja"},
 {id:"t3c_app", art:"einfach", pflicht:true, titel:"Welche App war das?", optionen:APPS, texte:{"App meiner Hausbank":{key:"t3c_name", label:"Welche Bank?"}, "andere":{key:"t3c_name", label:"Welche App?"}}, zeigen: () => A.t3c==="ja"},
 {id:"t3", art:"matrix", pflicht:true, titel:"Wie wichtig ist dir jede dieser Eigenschaften, wenn du Hilfe bei einem Problem mit einer Banking-App brauchst?", hinweis:"Automatische Eingangsbestätigungen zählen nicht als Antwort.", zeilen:MERKMALE, weissnicht:"kann ich nicht sagen", skala:{...S5("unwichtig","sehr wichtig"), worte:["unwichtig","eher unwichtig","mittel","eher wichtig","sehr wichtig"]}, prefix:"t3_"},
 {id:"t4a", art:"einfach", pflicht:true, titel: () => tf("Hattest du schon einmal Kontakt mit dem Kundendienst von {app}?", hauptappName()), hinweis:"Kontakt heisst: Du hast dem Kundendienst geschrieben, mit ihm gechattet, auch mit einem Chatbot, oder angerufen.", optionen:["ja","nein"]},
 {id:"t4", art:"matrix", pflicht:true, titel: () => tf("Wie beurteilst du {app} bei den folgenden Punkten?", hauptappName()), hinweis:"Auch ohne eigenen Kontakt: Wie schätzt du es ein? Wenn du es nicht weisst, wähle «kann ich nicht beurteilen».", zeilen:MERKMALE, skala:S5("sehr schlecht","sehr gut"), prefix:"t4_", weissnicht:"kann ich nicht beurteilen"},
 {id:"t5", art:"einfach", pflicht:true, titel:"Denk jetzt an alle Banking-Apps, die du je genutzt hast. Hattest du in den letzten zwölf Monaten Kontakt mit einem Kundendienst?", hinweis:"Kontakt heisst: Du hast dem Kundendienst geschrieben, mit ihm gechattet, auch mit einem Chatbot, oder angerufen.", optionen:["ja","nein"]},
 {id:"t6", art:"einfach", pflicht:true, titel:"Bei welcher Banking-App hattest du in den letzten zwölf Monaten zuletzt Kontakt mit dem Kundendienst?", optionen:APPS, texte:{"App meiner Hausbank":{key:"t6_name", label:"Welche Bank?"}, "andere":{key:"t6_name", label:"Welche App?"}}, zeigen: () => A.t5==="ja"},
 {id:"t7", art:"einfach", pflicht:true, titel:"Über welchen Weg hast du dich bei diesem Anliegen zuerst an den Kundendienst gewandt?", optionen:["Chatbot in der App","Chat mit Mitarbeitenden in der App","E-Mail oder Kontaktformular","Telefon","soziale Medien","anderer Weg"], zeigen: () => A.t5==="ja"},
 {id:"t8", art:"einfach", pflicht:true, titel:"Worum ging es hauptsächlich?", optionen:["Karte","Anmeldung in der App","Zahlung","Kontoeröffnung oder Kontoschliessung","Geldanlagen","Dokumente","anderes"], zeigen: () => A.t5==="ja"},
 {id:"t9", art:"einfach", pflicht:true, titel:"Wie lange hast du gewartet, bis ein Mensch geantwortet hat?", hinweis:"Eine automatische Bestätigung zählt nicht.", optionen:["bis 5 Minuten","mehr als 5 bis 30 Minuten","mehr als 30 Minuten bis 2 Stunden","mehr als 2 Stunden bis 1 Tag","mehr als 1 Tag","bis heute keine Antwort","keine menschliche Antwort nötig","weiss ich nicht mehr"], zeigen: () => A.t5==="ja"},
 {id:"t10", art:"einfach", pflicht:true, titel:"War dein Anliegen nach dem ersten Austausch mit dem Kundendienst gelöst, ohne dass du erneut nachfragen musstest?", optionen:["ja","nein","weiss ich nicht mehr"], zeigen: () => A.t5==="ja" && A.t9 !== "bis heute keine Antwort"},
 {id:"t10b", art:"einfach", pflicht:true, titel:"Ist dein Anliegen heute gelöst?", optionen:["ja","nein"], zeigen: () => A.t5==="ja" && (A.t10==="nein" || A.t10==="weiss ich nicht mehr" || A.t9==="bis heute keine Antwort")},
 {id:"t11", art:"skala", pflicht:true, titel:"Wie zufrieden warst du mit diesem Kontakt insgesamt?", skala:S5("sehr unzufrieden","sehr zufrieden"), zeigen: () => A.t5==="ja"},
 {id:"t12", art:"offen", pflicht:false, titel:"Was ist dir bei diesem Kontakt besonders positiv oder negativ aufgefallen?", hinweis:"Ein Satz genügt. Freiwillig.", zeigen: () => A.t5==="ja"},
 {id:"t4c", art:"einfach", pflicht:true, titel:"Hattest du schon einmal Kontakt mit dem Kundendienst von Yuh?", hinweis:"Kontakt heisst: Du hast dem Kundendienst geschrieben, mit ihm gechattet, auch mit einem Chatbot, oder angerufen.", optionen:["ja","nein"], zeigen: () => nutztYuh() && hauptapp() !== "Yuh"},
 {id:"t4b", art:"matrix", pflicht:true, titel:"Wie beurteilst du Yuh bei den folgenden Punkten?", hinweis:"Auch ohne eigenen Kontakt: Wie schätzt du es ein? Wenn du es nicht weisst, wähle «kann ich nicht beurteilen».", zeilen:MERKMALE, skala:S5("sehr schlecht","sehr gut"), prefix:"t4b_", weissnicht:"kann ich nicht beurteilen", zeigen: () => nutztYuh() && hauptapp() !== "Yuh"},
 {id:"t13a", art:"einfach", pflicht:true, titel:"War dir Yuh vor dieser Umfrage zumindest dem Namen nach bekannt?", optionen:["ja","nein"], zeigen: () => !nutztYuh()},
 {id:"t13", art:"offen", pflicht:false, titel:"Was unterscheidet Yuh deiner Meinung nach von anderen Banking-Apps?", hinweis:"Schreib, was dir als Erstes einfällt. Freiwillig.", kaestchen:{key:"t13_kein", label:"Mir ist kein Unterschied bekannt"}, zeigen: () => kenntYuh()},
 {id:"t15", art:"skala", pflicht:true, titel:"Zwei Banking-Apps sind in allem gleich. Nur sitzen bei der einen die Mitarbeitenden des Kundendiensts in der Schweiz, bei der anderen im Ausland.", frage:"Ist der Standort Schweiz für dich ein Vorteil oder ein Nachteil?", stufen:["grosser Nachteil","eher Nachteil","weder noch","eher Vorteil","grosser Vorteil"], weissnicht:"kann ich nicht sagen"},
 {id:"t15b", art:"skala", pflicht:true, titel:"Zwei Banking-Apps bieten denselben Kundendienst per Chat und E-Mail. Eine bietet zusätzlich Telefonkontakt.", frage:"Ist das für dich ein Vorteil oder ein Nachteil?", stufen:["grosser Nachteil","eher Nachteil","weder noch","eher Vorteil","grosser Vorteil"], weissnicht:"kann ich nicht sagen"},
 {id:"t16p", art:"einfach", pflicht:true, titel:"Ein Problem lässt sich auf beiden Wegen gleich schnell lösen: Welchen Weg bevorzugst du?", optionen:["selbst in der App","mit Mitarbeitenden des Kundendiensts","beides gleich gern","kommt auf das Problem an","weiss nicht"]},
 {id:"t16q", art:"einfach", pflicht:true, titel:"Warum lieber selbst in der App?", optionen:["das geht schneller","ich will niemanden bemühen","schlechte Erfahrungen mit Kundendiensten","ich löse Dinge generell lieber selbst","anderes"], zeigen: () => A.t16p==="selbst in der App"},
 {id:"t16b", art:"einfach", pflicht:true, titel:"Unterscheidet sich Yuh deiner Meinung nach durch seinen Kundendienst von den anderen Banking-Apps, die du kennst?", optionen:["ja, zum Besseren","ja, zum Schlechteren","nein, kein Unterschied","kann ich nicht beurteilen"], zeigen: () => kenntYuh()},
 {id:"t14a", art:"einfach", pflicht:true, titel:"Wusstest du vor dieser Umfrage, dass der Kundendienst von Yuh von Mitarbeitenden in der Schweiz betreut wird?", optionen:["ja","nein","nicht sicher"], zeigen: () => kenntYuh()},
 {id:"t14b", art:"einfach", pflicht:true, titel:"Wusstest du vor dieser Umfrage, dass der Kundendienst von Yuh telefonisch erreichbar ist?", optionen:["ja","nein","nicht sicher"], zeigen: () => kenntYuh()},
 {id:"bot", art:"info", kicker:"Freiwillig", titel:"Noch zwei kurze Fragen", text:"Du kannst sie überspringen.", knopf:"Weiter", zeigen: () => BOTSCHAFTEN_AKTIV},
 {id:"t17", art:"skala", pflicht:false, botschaft:true, titel:"Lies diesen Satz.", frage:"Wie glaubwürdig findest du ihn?", skala:S5("gar nicht glaubwürdig","sehr glaubwürdig"), zeigen: () => BOTSCHAFTEN_AKTIV},
 {id:"t18", art:"skala", pflicht:false, botschaft:true, titel:"Derselbe Satz.", frage:"Wie stark weckt dieser Satz dein Interesse an der App?", skala:S5("gar nicht","sehr stark"), zeigen: () => BOTSCHAFTEN_AKTIV},
 {id:"t20", art:"auswahl", pflicht:true, titel:"In welchem Kanton wohnst du?", optionen:KANTONE},
 {id:"t21", art:"einfach", pflicht:false, titel:"In welcher Sprache nutzt du Banking-Apps?", hinweis:"Freiwillig.", optionen:["Deutsch","Französisch","Italienisch","Englisch","andere"]},
 {id:"ende", art:"ende"}
];

/* ---------- Ablauf ---------- */
const sichtbar = s => !s.zeigen || s.zeigen();
const liste = () => S.filter(sichtbar);
let i = wiederherstellen && Number.isInteger(wiederherstellen.i) ? Math.max(0, Math.min(wiederherstellen.i, liste().length - 1)) : 0; let fokus = null;
const main = document.getElementById("main");
function render() {
  const L = liste(); const s = L[i]; if (!s) return;
  const fragen = L.filter(x => x.art !== "info" && x.art !== "ende").length;
  const pos = L.slice(0, i).filter(x => x.art !== "info" && x.art !== "ende").length;
  document.getElementById("balken").style.width = (pos / fragen * 100) + "%";
  document.getElementById("zaehler").textContent = (s.art==="info"||s.art==="ende") ? "" : `${t("Frage")} ${pos+1}` + (s.kicker ? ` · ${t(s.kicker)}` : "");
  const titel = typeof s.titel === "function" ? s.titel() : t(s.titel);
  let h = `<section class="schirm${s.id==="start" ? " start" : ""}">`;
  if (s.kicker && s.art==="ende") h += `<div class="kicker">${t(s.kicker)}</div>`;
  if (s.art === "ende") { h += endeHtml(); main.innerHTML = h + "</section>"; senden(); return; }
  h += s.art==="info" ? `<h1>${titel}</h1><p>${t(s.text)||""}</p>${typeof s.html==="function" ? s.html() : (s.html||"")}` : `<h2 id="frage-titel">${titel}${s.pflicht ? `&nbsp;<span class="stern" aria-hidden="true">*</span><span class="sr">(${t("Pflichtfrage")})</span>` : ""}</h2>`;
  if (s.hinweis) h += s.art==="mehrfach" ? `<p class="mehrfach-hinweis"><span class="mf-icon" aria-hidden="true"></span>${t(s.hinweis)}</p>` : `<p class="hinweis">${t(s.hinweis)}</p>`;
  if (s.botschaft) h += `<div class="botschaft">${BOTSCHAFTEN[A.variante]}</div>`;
  if (s.frage) h += `<p><strong>${t(s.frage)}</strong></p>`;
  if (s.art==="einfach" || s.art==="mehrfach") {
    const opts = typeof s.optionen==="function" ? s.optionen() : s.optionen;
    const multi = s.art==="mehrfach";
    h += `<div class="optionen" role="${multi?'group':'radiogroup'}" aria-labelledby="frage-titel">` + opts.map(o => {
      const an = multi ? (A[s.id]||[]).includes(o) : A[s.id]===o;
      const lab = s.id==="t2" ? anzeige(o) : esc(t(o)); // anzeige() ist bereits maskiert
      let x = `<button type="button" class="opt ${multi?'multi':''}" role="${multi?'checkbox':'radio'}" aria-checked="${an}" data-wert="${esc(o)}" aria-label="${lab}"><span class="punkt"></span><span>${lab}</span></button>`;
      if (s.texte && s.texte[o] && an) x += `<input class="text extra" data-key="${s.texte[o].key}" maxlength="80" placeholder="${esc(t(s.texte[o].label))}" value="${esc(A[s.texte[o].key]||"")}" aria-label="${esc(t(s.texte[o].label))}">`;
      return x; }).join("") + `</div>`;
    if (multi) { const n = (A[s.id]||[]).length; h += `<p class="mehrfach-zaehler" aria-live="polite">${n ? t("{n} ausgewählt, du kannst weitere wählen.").replace("{n}", n) : ""}</p>`; }
  }
  if (s.art==="skala") {
    const st = s.stufen || [1,2,3,4,5];
    h += `<div class="skala ${s.stufen ? "worte" : ""}" role="radiogroup" aria-labelledby="frage-titel">` + st.map((o,k) => `<button type="button" class="opt" role="radio" aria-checked="${A[s.id]===String(k+1)}" data-wert="${k+1}" aria-label="${s.stufen ? esc(t(o)) : (k+1) + " / 5, " + (k===0 ? esc(t(s.skala.links)) : k===4 ? esc(t(s.skala.rechts)) : "")}">${s.stufen ? esc(t(o)) : (k+1)}</button>`).join("") + `</div>`;
    if (s.skala) h += `<div class="skala-enden"><span>${esc(t(s.skala.links))}</span><span>${esc(t(s.skala.rechts))}</span></div>`;
    if (s.weissnicht) h += `<div class="optionen" style="margin-top:12px"><button type="button" class="opt" role="radio" aria-checked="${A[s.id]==="0"}" data-wert="0"><span class="punkt"></span><span>${esc(t(s.weissnicht))}</span></button></div>`;
  }
  if (s.art==="matrix") {
    const worte = s.skala.worte;
    if (worte) h += `<p class="legende">${worte.map((w,k) => `${k+1} ${esc(t(w))}`).join(" · ")}</p>`;
    h += `<div class="matrix">` + (s.zeilen.length === MERKMALE.length ? MERK_ORDER : [...Array(s.zeilen.length).keys()]).map(n => { const z = s.zeilen[n]; const key = s.prefix + (n+1); const zid = `zeile-${key}`; return `<div class="zeile"><div class="frage" id="${zid}">${esc(t(z))}</div><div class="skala" role="radiogroup" aria-labelledby="${zid}" data-key="${key}">` + [1,2,3,4,5].map(k => `<button type="button" class="opt" role="radio" aria-checked="${A[key]===String(k)}" data-wert="${k}" aria-label="${worte ? esc(t(worte[k-1])) : k + " / 5, " + (k===1 ? esc(t(s.skala.links)) : k===5 ? esc(t(s.skala.rechts)) : "")}">${k}</button>`).join("") + (s.weissnicht ? `<button type="button" class="opt" role="radio" data-wert="0" aria-checked="${A[key]==="0"}" style="grid-column: 1 / -1; justify-content:flex-start; font-weight:400"><span class="punkt"></span><span>${esc(t(s.weissnicht))}</span></button>` : "") + `</div><div class="skala-enden"><span>${esc(t(s.skala.links))}</span><span>${esc(t(s.skala.rechts))}</span></div></div>`; }).join("") + `</div>`;
  }
  if (s.art==="offen") {
    h += `<textarea class="text" id="offen" maxlength="1000" aria-labelledby="frage-titel" ${A[s.kaestchen?.key]==="ja" ? "disabled" : ""}>${esc(A[s.id]||"")}</textarea>`;
    if (s.kaestchen) h += `<div class="optionen" style="margin-top:12px"><button type="button" class="opt multi" role="checkbox" aria-checked="${A[s.kaestchen.key]==="ja"}" data-k="${s.kaestchen.key}"><span class="punkt"></span><span>${esc(t(s.kaestchen.label))}</span></button></div>`;
  }
  if (s.art==="auswahl") {
    h += `<select class="text" id="auswahl" aria-labelledby="frage-titel"><option value="">${t("Bitte wählen")}</option>` + s.optionen.map(o => `<option value="${esc(o)}" ${A[s.id]===o?'selected':''}>${esc(t(o))}</option>`).join("") + `</select>`;
  }
  h += `<div class="fehler" id="fehler" role="alert" tabindex="-1"></div><div class="nav">` + (i>0 && s.art!=="info" ? `<button type="button" class="knopf leise" id="zurueck">${t("Zurück")}</button>` : `<span></span>`) + `<span class="weiter-gruppe"><button type="button" class="knopf" id="weiter">${t(s.knopf || "Weiter")}</button><span class="taste" aria-hidden="true">Enter ↵</span></span></div></section>`;
  main.innerHTML = h; verdrahten(s); window.scrollTo({top:0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  if (fokus) { const f = main.querySelector(`.opt[data-wert="${CSS.escape(fokus)}"]`); if (f) f.focus(); fokus = null; }
}
function verdrahten(s) {
  main.querySelectorAll(".sprache[data-lang]").forEach(b => b.addEventListener("click", () => { SPRACHE = b.dataset.lang; A.sprache = SPRACHE; try { const u = new URL(location.href); u.searchParams.set("lang", SPRACHE); history.replaceState(null, "", u); } catch (e) {} spracheAnwenden(); sichern(); render(); }));
  main.querySelectorAll(".opt[data-wert]").forEach(b => b.addEventListener("click", () => {
    const key = b.dataset.key || b.closest("[data-key]")?.dataset.key || s.id; const w = b.dataset.wert;
    if (s.art==="mehrfach") { const arr = new Set(A[s.id]||[]); if (arr.has(w)) { arr.delete(w); if (s.texte && s.texte[w]) delete A[s.texte[w].key]; } else arr.add(w); A[s.id] = [...arr]; if (s.id==="t1" && A.t2 && !A.t1.includes(A.t2)) delete A.t2; }
    else { if (s.texte && A[key] !== w) for (const o in s.texte) delete A[s.texte[o].key]; A[key] = w; if (s.id==="t2") delete A._t2auto; }
    if (s.art==="mehrfach" || s.texte) { fokus = w; render(); } else { main.querySelectorAll(`.opt[data-wert]`).forEach(x => { const kx = x.dataset.key || x.closest("[data-key]")?.dataset.key || s.id; if (kx===key) x.setAttribute("aria-checked", x===b); }); }
  }));
  main.querySelectorAll(".opt[data-k]").forEach(b => b.addEventListener("click", () => { const an = A[b.dataset.k]!=="ja"; A[b.dataset.k] = an ? "ja" : ""; b.setAttribute("aria-checked", an); const ta = document.getElementById("offen"); if (ta) { if (an) { ta.value = ""; A[s.id] = ""; } ta.disabled = an; } }));
  main.querySelectorAll("[role=radiogroup]").forEach(g => g.addEventListener("keydown", e => { const vor = e.key==="ArrowRight" || e.key==="ArrowDown", zur = e.key==="ArrowLeft" || e.key==="ArrowUp"; if (!vor && !zur) return; const bs = [...g.querySelectorAll(".opt")]; const k = bs.indexOf(document.activeElement); if (k < 0) return; e.preventDefault(); const z = bs[(k + (vor ? 1 : bs.length - 1)) % bs.length]; z.focus(); z.click(); }));
  main.querySelectorAll("input.extra").forEach(inp => inp.addEventListener("input", () => A[inp.dataset.key] = inp.value.trim()));
  const offen = document.getElementById("offen"); if (offen) offen.addEventListener("input", () => A[s.id] = offen.value.trim());
  const ausw = document.getElementById("auswahl"); if (ausw) ausw.addEventListener("change", () => A[s.id] = ausw.value);
  document.getElementById("weiter").addEventListener("click", () => weiter(s));
  const z = document.getElementById("zurueck"); if (z) z.addEventListener("click", () => { i = Math.max(0, i-1); sichern(); render(); });
}
function fehlt(s) {
  if (!s.pflicht) return "";
  if (s.id==="t2" && !(A.t1||[]).includes(A.t2)) return t("Bitte wähle eine Antwort.");
  if (s.art==="einfach" || s.art==="skala" || s.art==="auswahl") { if (!A[s.id]) return t("Bitte wähle eine Antwort."); if (s.texte && s.texte[A[s.id]] && !A[s.texte[A[s.id]].key]) return t("Bitte gib den Namen an."); }
  if (s.art==="mehrfach") { if (!A[s.id] || !A[s.id].length) return t("Bitte wähle mindestens eine Antwort."); for (const o of A[s.id]) if (s.texte && s.texte[o] && !A[s.texte[o].key]) return t("Bitte gib den Namen an."); }
  if (s.art==="matrix") { for (let n=1; n<=s.zeilen.length; n++) if (!A[s.prefix+n]) return t("Bitte beantworte jede Zeile."); }
  return "";
}
// Aendert sich die Hauptapp (Zurueckgehen, anderer Haken in T1, andere Wahl in T2), gelten die Antworten zu T2b, T3b, T4a und T4
// nicht mehr: Sie bezogen sich auf den frueheren Anbieter und werden geloescht, die Person beantwortet sie neu.
function hauptappGewechselt() {
  const jetzt = hauptapp() ? hauptapp() + "|" + (hauptapp()==="App meiner Hausbank" ? (A.t1_hausbank||"") : hauptapp()==="andere" ? (A.t1_andere||"") : "") : undefined;
  if (jetzt === undefined || jetzt === A._hauptapp) return;
  if (A._hauptapp !== undefined) { ["t2b","t3b","t4a"].forEach(k => delete A[k]); for (let n=1; n<=MERKMALE.length; n++) delete A["t4_"+n]; }
  A._hauptapp = jetzt;
}
// Dasselbe fuer den letzten Kontakt: Wechselt der Anbieter in T6 (auch nur der eingetippte Name), gelten T7 bis T12 nicht mehr.
function kontaktGewechselt() {
  const jetzt = A.t6 === undefined ? undefined : A.t6 + "|" + (A.t6_name || "");
  if (jetzt === undefined || jetzt === A._kontakt) return;
  if (A._kontakt !== undefined) ["t7","t8","t9","t10","t10b","t11","t12"].forEach(k => delete A[k]);
  A._kontakt = jetzt;
}
function weiter(s) {
  const f = fehlt(s); const fe = document.getElementById("fehler"); if (f) { fe.textContent = f; fe.focus(); return; }
  if (s.ende && s.ende(A[s.id])) { A.abbruch = s.id; i = S.length - 1; renderEnde(true); return; }
  if (s.id==="t1") { if (A.t1.length===1) { A.t2 = A.t1[0]; A._t2auto = true; } else { if (A._t2auto) { delete A.t2; delete A._t2auto; } if (A.t2 && !A.t1.includes(A.t2)) delete A.t2; } }
  if (s.id==="t1" || s.id==="t2") hauptappGewechselt();
  if (s.id==="t6") kontaktGewechselt();
  if (s.id === "start") startEreignis("begonnen");
  i++; sichern(); render();
}
function endeHtml() { return `<div class="ende"><div id="vorher"><div class="kicker">${t("Fast geschafft")}</div><h2 id="frage-titel" style="margin-bottom:12px">${t("Bevor du deine Antworten sendest")}</h2><p>${t("Diese Umfrage entsteht mit dem Praxispartner Yuh. Yuh erhält nur ausgewertete Ergebnisse, keine einzelnen Antworten.")}</p><p class="hinweis">${t("Mit «Antworten senden» werden deine Antworten gespeichert. Ohne Senden werden keine Antworten gespeichert, nur die Stelle, an der du aufgehört hast.")}</p><div style="margin-top:16px"><button type="button" class="knopf" id="absenden">${t("Antworten senden")}</button></div><details><summary>${t("Was mit deinen Antworten passiert")}</summary><p>${t("Die Rohdaten bleiben bei der Studierendengruppe und werden nach der Notenpublikation gelöscht.")} <a href="${dsLink()}" target="_blank" rel="noopener">${t("Datenschutz zur Umfrage")}</a></p></details></div><p class="status" id="sendestatus" role="status"></p><div id="nachher" hidden><div class="gross">${t("Danke")}</div><div class="karte gewinn-karte"><div class="gk-kopf" aria-hidden="true"><span class="gk-betrag">CHF 100.–</span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12v10H4V12"/><path d="M2 7h20v5H2z"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg></div><b>${t("Gutschein gewinnen und Ergebnisse erhalten")}</b><label class="feld sr" for="mail">${t("Mailadresse")}</label><input class="text" id="mail" type="email" maxlength="120" placeholder="${t("deine@adresse.ch")}" aria-describedby="mailstatus"><div style="margin-top:10px"><button type="button" class="knopf" id="mailsenden">${t("Mitmachen")}</button></div><div class="fehler" id="mailstatus" role="alert"></div><details><summary>${t("Wie die Verlosung läuft")}</summary><p>${t("Hinterlasse eine Mailadresse. Damit nimmst du an der Verlosung des Galaxus-Gutscheins im Wert von 100 Franken teil und erhältst die Ergebnisse. Die Adresse wird getrennt von den Antworten gespeichert, nur mit dem Monat, und nach der Zustellung des Gutscheins und dem Versand der Ergebnisse gelöscht, spätestens nach der Notenpublikation.")} <a href="${tbLink()}" target="_blank" rel="noopener">${t("Teilnahmebedingungen")}</a></p></details></div><div class="karte teilen-karte"><b>${t("Hilf uns, mehr Antworten zu bekommen")}</b><p class="karte-text">${t("Teile die Umfrage mit drei Personen, die auch eine Banking-App nutzen.")}</p><div class="teilen"><a class="knopf" id="teilen-wa" href="#" rel="noopener" target="_blank">${t("Per WhatsApp teilen")}</a><div class="teilen-zweit"><button type="button" class="knopf leise" id="teilen-kopie">${t("Link kopieren")}</button><button type="button" class="knopf leise" id="teilen-nativ" hidden>${t("Teilen")}</button></div></div><p class="hinweis klein" id="teilstatus" role="status">${t("Freiwillig, ohne Einfluss auf deine Gewinnchance.")}</p></div><details class="kennung-box"><summary>${t("Deine Kennung")}</summary><p>${t("Deine Kennung, falls du deine Antworten später löschen lassen willst:")} <strong id="kennung" style="white-space:nowrap"></strong></p></details></div></div>`; }
function renderEnde(abgebrochen) {
  document.getElementById("balken").style.width = "100%"; document.getElementById("zaehler").textContent = "";
  main.innerHTML = abgebrochen ? `<section class="schirm"><div class="ende"><div class="gross">${t("Danke")}</div><p style="margin-top:16px">${t("Diese Umfrage richtet sich an Personen in der Schweiz zwischen 16 und 65, die eine Banking-App nutzen. Vielen Dank für dein Interesse.")}</p><div class="karte teilen-karte abbruch-teilen"><b>${t("Kennst du jemanden, für den die Umfrage passt?")}</b><div class="teilen"><a class="knopf" id="teilen-wa" href="https://wa.me/?text=${encodeURIComponent(t("Kurze Umfrage zum Kundendienst von Banking-Apps, ohne Namen und Kontodaten, 6 bis 8 Minuten, Praxisarbeit HFW. Zu gewinnen gibt es einen Galaxus-Gutschein im Wert von 100 Franken:") + " " + teilLink())}" rel="noopener" target="_blank">${t("Per WhatsApp teilen")}</a><div class="teilen-zweit"><button type="button" class="knopf leise" id="teilen-kopie">${t("Link kopieren")}</button></div></div></div><details class="abbruch-details"><summary>${t("Was gespeichert wird")}</summary><p class="hinweis">${t("Gespeichert werden nur deine Antworten bis hierher (Wohnort, Alter, App-Nutzung, soweit beantwortet), deine Kennung, die Version der Umfrage, die Sprache, die Stelle des Ausschlusses, ob Handy oder Computer, und der Eingangszeitpunkt. Keine weiteren Angaben. Die Umfrage ist Teil einer Praxisarbeit der HFW in Zusammenarbeit mit der Banking-App Yuh. Deine Kennung, falls du diese Angaben löschen lassen willst:")} <strong>${A.id}</strong>. ${t("Mehr dazu auf der Seite")} <a href="${dsLink()}" target="_blank" rel="noopener">${t("Datenschutz zur Umfrage")}</a>.</p></details><p class="hinweis" id="abbruchstatus" role="status"></p></div></section>` : `<section class="schirm">${endeHtml()}</section>`;
  if (abgebrochen) { const kp = document.getElementById("teilen-kopie"); if (kp) kp.addEventListener("click", async () => { try { await navigator.clipboard.writeText(teilLink()); kp.textContent = t("Link kopiert."); } catch (e) { kp.textContent = teilLink(); } });
    const bis = ["s1","s2","s3"]; const o = {id:A.id, version:VERSION, abbruch:A.abbruch, geraet:A.geraet, sprache:SPRACHE}; for (const k of bis) { o[k] = A[k]; if (k === A.abbruch) break; }
    (async () => { let r = await post(o); if (!r.ok && r.fehler !== "geschlossen") r = await post(o); const st = document.getElementById("abbruchstatus"); if (st) st.textContent = r.ok ? "" : (r.fehler === "geschlossen" ? t("Die Umfrage ist seit dem 1. Dezember 2026 beendet. Danke für dein Interesse.") : t("Die Angaben bis hierher konnten nicht übertragen werden. Das ist für dich ohne Folgen.")); })(); } else { const k = document.getElementById("absenden"); k.addEventListener("click", senden); k.focus(); }
}
// Der Empfaenger antwortet mit {ok:true} oder {ok:true, doppelt:true}; nur dann gilt die Antwort als gespeichert.
// Die Antwort ist lesbar (Google liefert Access-Control-Allow-Origin fuer diese Web-App); bleibt sie aus oder dauert
// sie laenger als 20 Sekunden, meldet die Seite einen Fehler und bietet «Noch einmal senden» an.
async function post(obj) {
  if (!ENDPUNKT) { console.log("Antwort (kein Endpunkt gesetzt)", obj); return {ok: true, beleg: "offline"}; }
  const ctrl = new AbortController(); const uhr = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(ENDPUNKT, {method:"POST", headers:{"Content-Type":"text/plain"}, body: JSON.stringify(obj), signal: ctrl.signal});
    const d = await r.json();
    return (d && typeof d === "object") ? d : {ok: false};
  } catch (e) { return {ok: false, netz: true}; } finally { clearTimeout(uhr); }
}
const ANNAHMESCHLUSS = Date.UTC(2026, 11, 1, 22, 59, 59); // 1. Dezember 2026, 23:59:59 in Zuerich (MEZ); der Empfaenger prueft dasselbe
const beendet = () => false; // VORSCHAU: Annahmeschluss gilt hier nicht
// Nur Antworten sichtbarer Fragen werden gesendet. Was durch Zurueckgehen oder einen geaenderten Filter
// unsichtbar wurde, bleibt weg. t2 wird aus der Hauptapp gesetzt, auch wenn T2 nicht gezeigt wurde.
function bereinigt() {
  const out = {id:A.id, version:VERSION, variante: BOTSCHAFTEN_AKTIV ? A.variante : "", geraet:A.geraet, herkunft:A.herkunft || "", dauer_s: Math.round((Date.now()-start)/1000), abbruch:"", reihenfolge:A.reihenfolge, merkmale_reihenfolge:A.merkmale_reihenfolge, sprache:SPRACHE};
  for (const s of liste()) {
    if (s.art==="info" || s.art==="ende") continue;
    if (s.art==="matrix") { s.zeilen.forEach((z,n) => { const k = s.prefix+(n+1); if (A[k] !== undefined) out[k] = A[k]; }); continue; }
    if (A[s.id] !== undefined) out[s.id] = A[s.id];
    if (s.texte) { const gew = Array.isArray(A[s.id]) ? A[s.id] : [A[s.id]]; for (const o of gew) if (s.texte[o] && A[s.texte[o].key]) out[s.texte[o].key] = A[s.texte[o].key]; }
    if (s.kaestchen && A[s.kaestchen.key]) out[s.kaestchen.key] = A[s.kaestchen.key];
  }
  out.t2 = hauptapp();
  if (nutztYuh()) { out.t13a = "ja"; if (A.t14a === undefined) {} }
  return out;
}
let mailVerdrahtet = false;
async function senden() {
  const st = document.getElementById("sendestatus"); if (!st) return;
  const k = document.getElementById("absenden"); if (k) k.disabled = true;
  st.className = "status"; st.textContent = t("Deine Antworten werden gespeichert …");
  const r = await post(bereinigt());
  if (!r.ok && r.fehler === "geschlossen") { st.className = "status"; st.textContent = t("Die Umfrage ist seit dem 1. Dezember 2026 beendet. Danke für dein Interesse."); if (k) k.hidden = true; return; }
  if (r.beleg) { A._beleg = r.beleg; sichern(); }
  const ok = r.ok;
  if (!ok) { st.innerHTML = `${t("Die Antworten konnten nicht übertragen werden. Bitte prüfe die Verbindung.")}<br><button type="button" class="knopf" id="nochmal" style="margin-top:12px">${t("Noch einmal senden")}</button>`; document.getElementById("nochmal").addEventListener("click", senden); return; }
  A._gesendet = true; sichern(); zeigeGesendet();
}
// Gesendeter Zustand: nach dem Senden und nach jedem Neuladen danach (Stand im sessionStorage).
function zeigeGesendet() {
  const st = document.getElementById("sendestatus"); const k = document.getElementById("absenden");
  if (st) { st.className = "status ok"; st.textContent = t("Deine Antworten sind gespeichert."); } if (k) k.hidden = true; const vb = document.getElementById("vorher"); if (vb) vb.hidden = true;
  document.getElementById("nachher").hidden = false; document.getElementById("kennung").textContent = A.id;
  // SurveyCircle (Kanal /y/scirc): Code zum Einloesen nur fuer Teilnehmende aus SurveyCircle, Wortlaut von SurveyCircle vorgegeben.
  if (String(A.id).startsWith("Y-scirc-") && !document.getElementById("scirc-code")) { const sc = document.createElement("div"); sc.className = "karte"; sc.id = "scirc-code"; sc.innerHTML = '<p>Löse den folgenden Survey Code unter <a href="https://www.surveycircle.com" target="_blank" rel="noopener">https://www.surveycircle.com</a> ein und erhalte durch SurveyCircle kostenlos Teilnehmer für deine Studie: <b>QSJS-GJQ9-CMR6-BQCS</b></p><p><a href="https://www.surveycircle.com/QSJS-GJQ9-CMR6-BQCS/" target="_blank" rel="noopener">Survey Code mit einem Klick einlösen</a></p>'; const nh = document.getElementById("nachher"); nh.insertBefore(sc, nh.children[1] || null); }
  if (A._mail) { ["mail", "mailsenden"].forEach(id => { const el = document.getElementById(id); if (el) el.hidden = true; }); const lb = document.querySelector('label[for="mail"]'); if (lb) lb.hidden = true; const ms = document.getElementById("mailstatus"); if (ms) { ms.className = "status ok"; ms.textContent = t("Adresse hinterlegt."); } }
  if (mailVerdrahtet) return; mailVerdrahtet = true;
  // Teilen: WhatsApp, Link kopieren, Systemdialog. Der geteilte Link traegt die Kennung TEIL- (Weiterleitung) und die Sprache.
  const teilText = t("Kurze Umfrage zum Kundendienst von Banking-Apps, ohne Namen und Kontodaten, 6 bis 8 Minuten, Praxisarbeit HFW. Zu gewinnen gibt es einen Galaxus-Gutschein im Wert von 100 Franken:") + " " + teilLink();
  const wa = document.getElementById("teilen-wa"); if (wa) wa.href = "https://wa.me/?text=" + encodeURIComponent(teilText);
  const kp = document.getElementById("teilen-kopie"); const ts = document.getElementById("teilstatus");
  if (kp) kp.addEventListener("click", async () => { try { await navigator.clipboard.writeText(teilLink()); ts.textContent = t("Link kopiert."); } catch (e) { ts.textContent = teilLink(); } });
  const nv = document.getElementById("teilen-nativ"); if (nv && navigator.share) { nv.hidden = false; nv.addEventListener("click", () => navigator.share({text: teilText}).catch(() => {})); }
  const b = document.getElementById("mailsenden"); const ms = document.getElementById("mailstatus");
  b.addEventListener("click", async () => { const m = document.getElementById("mail").value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) { ms.textContent = t("Bitte eine gültige Adresse."); document.getElementById("mail").focus(); return; } b.disabled = true; const r2 = await post({typ:"mail", mail:m, beleg: A._beleg || ""}); if (r2.ok) { A._mail = true; sichern(); } if (!r2.ok) { ms.textContent = r2.fehler === "schon angemeldet" ? t("Für diese Antwort ist schon eine Adresse hinterlegt.") : r2.fehler === "geschlossen" ? t("Die Umfrage ist seit dem 1. Dezember 2026 beendet. Danke für dein Interesse.") : t("Konnte nicht gespeichert werden, bitte noch einmal."); b.disabled = r2.fehler === "schon angemeldet" || r2.fehler === "geschlossen"; return; } ms.className = "fehler ok"; ms.textContent = r2.doppelt ? t("Diese Adresse ist schon dabei.") : t("Gespeichert, danke. Du bist bei der Verlosung dabei."); });
}
S[S.length-1].art = "ende"; 
S.find(x=>x.id==="ende").art = "ende";
// Ende-Bildschirm nutzt renderEnde statt render
const _render = render; render = function(){ const L = liste(); if (L[i] && L[i].art==="ende") { renderEnde(false); return; } _render(); };
// Nach einem Ausschluss im Screening bleibt es beim Ausschluss, auch nach Neuladen (der Empfaenger verwirft die doppelte Kennung).
spracheAnwenden();
if (!beendet()) setInterval(() => { if (beendet()) location.reload(); }, 60000);
// Tastatur wie Typeform: nur Bedienung, löst dieselben Klicks aus, Daten unverändert.
document.addEventListener("keydown", e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
  const ziel = e.target, tag = ziel && ziel.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (ziel && ziel.isContentEditable)) return;
  if (main.querySelector(".matrix")) { if (e.key === "Enter" && tag !== "BUTTON") { const w = document.getElementById("weiter"); if (w) { e.preventDefault(); w.click(); } } return; }
  const inOptionen = ziel && ziel.closest && ziel.closest(".optionen"), inSkala = ziel && ziel.closest && ziel.closest(".skala");
  if (/^[a-z]$/i.test(e.key) && inOptionen) {
    const opts = [...main.querySelectorAll(".optionen .opt")]; const n = e.key.toUpperCase().charCodeAt(0) - 65;
    if (opts[n]) { e.preventDefault(); opts[n].click(); opts[n].focus({preventScroll:true}); }
  } else if (/^[1-9]$/.test(e.key) && inSkala) {
    const st = [...main.querySelectorAll(".skala .opt")]; const n = Number(e.key) - 1;
    if (st[n]) { e.preventDefault(); st[n].click(); st[n].focus({preventScroll:true}); }
  } else if (e.key === "Enter" && !(ziel && ziel.closest && ziel.closest("button, a, summary, details, [role=button]"))) {
    const w = document.getElementById("weiter"); if (w && !w.disabled) { e.preventDefault(); w.click(); }
  }
});
if (beendet()) { main.innerHTML = `<section class="schirm"><div class="ende"><div class="gross">${t("Danke")}</div><p style="margin-top:16px">${t("Die Umfrage ist seit dem 1. Dezember 2026 beendet. Danke für dein Interesse.")}</p></div></section>`; }
else if (A.abbruch) { i = S.length - 1; renderEnde(true); } else if (A._gesendet) { i = liste().length - 1; renderEnde(false); zeigeGesendet(); } else { render(); startEreignis("geoeffnet"); }
