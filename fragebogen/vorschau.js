// Vorschau-Schicht, laeuft nach dem Original-Skript (fragebogen/umfrage.js) und nutzt dessen Funktionen.
// Fragen, Wortlaut, Filter, Fuehrung und Pruefung bleiben die des Originals. Hier kommen nur dazu:
// Hinweisband in vier Sprachen, Abschluss ohne Verlosung und Teilen, lokale Zusammenfassung, «Neu beginnen».
(function () {
  "use strict";
  const TX = {
    de: { band: "Vorschau für die Lehrperson · Antworten werden nicht gespeichert", ende: "Vorschau: Es wurde nichts gesendet und nichts gespeichert.", titel: "Deine Antworten in dieser Vorschau", nur: "Sie bleiben nur in diesem Browserfenster und verlassen die Seite nicht.", neu: "Neu beginnen", leer: "keine Antwort", gewinn: "In der Vorschau gibt es keine Verlosung.", ausschluss: "Vorschau: An dieser Stelle endete die Umfrage für Personen ausserhalb der Zielgruppe. Es wurde nichts gesendet." },
    fr: { band: "Aperçu pour l’enseignant·e · Les réponses ne sont pas enregistrées", ende: "Aperçu : rien n’a été envoyé ni enregistré.", titel: "Tes réponses dans cet aperçu", nur: "Elles restent uniquement dans cette fenêtre du navigateur et ne quittent pas la page.", neu: "Recommencer", leer: "pas de réponse", gewinn: "Pas de tirage au sort dans cet aperçu.", ausschluss: "Aperçu : ici, l’enquête se terminait pour les personnes hors du groupe cible. Rien n’a été envoyé." },
    it: { band: "Anteprima per il/la docente · Le risposte non vengono salvate", ende: "Anteprima: non è stato inviato né salvato nulla.", titel: "Le tue risposte in questa anteprima", nur: "Restano solo in questa finestra del browser e non lasciano la pagina.", neu: "Ricomincia", leer: "nessuna risposta", gewinn: "In questa anteprima non c’è alcuna estrazione.", ausschluss: "Anteprima: qui il sondaggio terminava per le persone al di fuori del gruppo target. Non è stato inviato nulla." },
    en: { band: "Preview for the lecturer · Answers are not saved", ende: "Preview: nothing was sent and nothing was saved.", titel: "Your answers in this preview", nur: "They stay in this browser window only and never leave the page.", neu: "Start over", leer: "no answer", gewinn: "There is no prize draw in this preview.", ausschluss: "Preview: this is where the survey ended for people outside the target group. Nothing was sent." }
  };
  const tx = k => (TX[SPRACHE] || TX.de)[k];

  function band() {
    const el = document.getElementById("vorschau-band-text"); if (el) el.textContent = tx("band");
    const b = document.getElementById("vorschau-band"); if (b) b.lang = SPRACHE || "de";
  }
  const _spracheAnwenden = spracheAnwenden;
  spracheAnwenden = function () { _spracheAnwenden(); band(); };

  // Lesbarer Text aus den HTML-Titeln des Originals (die eingetippte Namen bereits maskieren).
  const alsText = html => { const d = document.createElement("div"); d.innerHTML = html; return d.textContent; };
  function option(s, o) {
    let x = o;
    if (s.id === "t2") x = o === "App meiner Hausbank" ? (A.t1_hausbank || t("deiner Hausbank")) : o === "andere" ? (A.t1_andere || t("andere")) : o;
    else x = t(o);
    if (s.texte && s.texte[o] && A[s.texte[o].key]) x += ": " + A[s.texte[o].key];
    return x;
  }
  function wert(s, v) {
    if (v === undefined || v === "" || (Array.isArray(v) && !v.length)) return null;
    if (s.art === "skala") {
      if (v === "0") return t(s.weissnicht);
      if (s.stufen) return t(s.stufen[Number(v) - 1]);
      return v + " / 5" + (v === "1" ? " · " + t(s.skala.links) : v === "5" ? " · " + t(s.skala.rechts) : "");
    }
    if (s.art === "mehrfach") return v.map(o => option(s, o)).join(", ");
    if (s.art === "einfach") return option(s, v);
    if (s.art === "auswahl") return t(v);
    return String(v);
  }
  function zusammenfassung(abgebrochen) {
    const dl = document.createElement("dl"); dl.className = "vorschau-liste";
    const zeile = (frage, antwort) => {
      const dt = document.createElement("dt"); dt.textContent = frage;
      const dd = document.createElement("dd"); dd.textContent = antwort === null ? tx("leer") : antwort; if (antwort === null) dd.className = "leer";
      dl.append(dt, dd);
    };
    for (const s of liste()) {
      if (s.art === "info" || s.art === "ende") continue;
      const titel = alsText(typeof s.titel === "function" ? s.titel() : t(s.titel)) + (s.frage ? " " + t(s.frage) : "");
      if (s.art === "matrix") {
        const worte = s.skala.worte;
        const teile = MERK_ORDER.map(n => { const v = A[s.prefix + (n + 1)]; return t(s.zeilen[n]) + ": " + (v === undefined ? tx("leer") : v === "0" ? t(s.weissnicht) : (worte ? v + " " + t(worte[Number(v) - 1]) : v + " / 5")); });
        zeile(titel, teile.join("\n"));
      } else {
        let a = wert(s, A[s.id]);
        if (s.kaestchen && A[s.kaestchen.key] === "ja") a = t(s.kaestchen.label);
        zeile(titel, a);
      }
      if (abgebrochen && s.id === A.abbruch) break;
    }
    return dl;
  }
  function neuBeginnen() {
    sichern = function () {};  // Das Original sichert beim Verlassen; nach dem Loeschen soll nichts zurueckkommen.
    try { for (let k = sessionStorage.length - 1; k >= 0; k--) { const n = sessionStorage.key(k); if (n && n.startsWith("fb_")) sessionStorage.removeItem(n); } } catch (e) {}
    location.replace(location.pathname + (SPRACHE && SPRACHE !== "de" ? "?lang=" + SPRACHE : ""));
  }
  function karte(ziel, abgebrochen) {
    if (!ziel || ziel.querySelector(".vorschau-karte")) return;
    const k = document.createElement("div"); k.className = "karte vorschau-karte";
    const hinweis = document.createElement("p"); hinweis.className = "vorschau-status"; hinweis.textContent = abgebrochen ? tx("ausschluss") : tx("ende");
    const knopf = document.createElement("button"); knopf.type = "button"; knopf.className = "knopf"; knopf.id = "vorschau-neu"; knopf.textContent = tx("neu");
    knopf.addEventListener("click", neuBeginnen);
    const det = document.createElement("details"); det.open = true;
    const sum = document.createElement("summary"); sum.textContent = tx("titel");
    const nur = document.createElement("p"); nur.className = "hinweis klein"; nur.textContent = tx("nur");
    det.append(sum, nur, zusammenfassung(abgebrochen));
    if (abgebrochen) k.append(hinweis);  // nach dem Senden steht derselbe Hinweis schon ueber «Danke»
    k.append(knopf, det);
    ziel.appendChild(k);
  }

  // Abschluss nach «Antworten senden»: post() hat lokal geantwortet (leerer Endpunkt). Verlosung, Teilen und Kennung entfallen,
  // weil sie auf die echte, geschlossene Umfrage verweisen.
  const _zeigeGesendet = zeigeGesendet;
  zeigeGesendet = function () {
    _zeigeGesendet();
    const st = document.getElementById("sendestatus"); if (st) { st.className = "status vorschau-status"; st.textContent = tx("ende"); }
    document.querySelectorAll("#nachher .gewinn-karte, #nachher .teilen-karte, #nachher .kennung-box, #scirc-code").forEach(e => { e.style.display = "none"; });
    karte(document.getElementById("nachher"), false);
  };
  // Ausschluss im Screening: Text des Originals bleibt, Teilen entfaellt, dazu Zusammenfassung und «Neu beginnen».
  const _renderEnde = renderEnde;
  renderEnde = function (abgebrochen) {
    _renderEnde(abgebrochen);
    if (!abgebrochen) return;
    document.querySelectorAll(".abbruch-teilen").forEach(e => { e.style.display = "none"; });
    karte(document.querySelector(".ende"), true);
  };

  band();
  // Neuladen nach dem Ende: das Original hat den Endschirm schon gezeichnet, bevor diese Schicht geladen war.
  if (A.abbruch) renderEnde(true);
  else if (A._gesendet) { renderEnde(false); zeigeGesendet(); }

  // Vorschau: Hinweis in der Gewinnkarte des Startschirms, ohne das Original zu aendern.
  function gewinnHinweis() {
    document.querySelectorAll(".gewinn").forEach(g => {
      let h = g.querySelector(".vorschau-gewinn");
      if (!h) { h = document.createElement("p"); h.className = "vorschau-gewinn"; g.appendChild(h); }
      if (h.textContent !== tx("gewinn")) h.textContent = tx("gewinn");
    });
  }
  new MutationObserver(gewinnHinweis).observe(document.documentElement, { childList: true, subtree: true });
})();
