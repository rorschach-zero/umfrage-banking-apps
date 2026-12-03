// Vorschau-Siegel, laeuft vor dem Original-Skript (fragebogen/umfrage.js).
// Schicht 2 von 3: Schicht 1 ist der leere Endpunkt im erzeugten Skript, Schicht 3 die CSP mit connect-src 'none'.
(function () {
  "use strict";
  // Keine Kennungen aus Links: Kanal-, Gruppen- oder Institutionscodes (?id=, ?p=, ?von=) werden entfernt, nur ?lang bleibt.
  try {
    const u = new URL(location.href); let anders = false;
    for (const k of [...u.searchParams.keys()]) if (k !== "lang") { u.searchParams.delete(k); anders = true; }
    if (anders) history.replaceState(null, "", u);
  } catch (e) {}
  // Jede Netzwerk-API wird gesperrt und jeder Versuch gezaehlt (fuer die Tests sichtbar in window.__vorschauGesperrt).
  const gesperrt = [];
  Object.defineProperty(window, "__vorschauGesperrt", { value: gesperrt });
  const fest = (ziel, name, wert) => { try { Object.defineProperty(ziel, name, { value: wert, writable: false, configurable: false }); } catch (e) {} };
  fest(window, "fetch", function () { gesperrt.push("fetch"); return Promise.reject(new TypeError("Vorschau: kein Netzwerk")); });
  fest(Navigator.prototype, "sendBeacon", function () { gesperrt.push("sendBeacon"); return false; });
  if (window.XMLHttpRequest) fest(XMLHttpRequest.prototype, "send", function () { gesperrt.push("xhr"); throw new TypeError("Vorschau: kein Netzwerk"); });
  fest(window, "WebSocket", function () { gesperrt.push("websocket"); throw new TypeError("Vorschau: kein Netzwerk"); });
  fest(window, "EventSource", function () { gesperrt.push("eventsource"); throw new TypeError("Vorschau: kein Netzwerk"); });
})();
