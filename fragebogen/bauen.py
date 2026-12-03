#!/usr/bin/env python3
"""Erzeugt den versiegelten Vorschauzugang /fragebogen/ aus dem Original /index.html.

Das Original bleibt die einzige Quelle: Markup, Stil, Wortlaut, Sprachen, Filter, Fuehrung und
Pruefung kommen unveraendert aus /index.html und /sprachen.js. Die Vorschau unterscheidet sich nur in
den unten aufgefuehrten Ersetzungen; jede muss genau einmal greifen, sonst bricht der Bau ab.

    python3 fragebogen/bauen.py            # schreibt fragebogen/index.html und fragebogen/umfrage.js
    python3 fragebogen/bauen.py --pruefen  # prueft, dass beide Dateien dem Original entsprechen (Exit 1 sonst)

Die echten Pfade (/, /a/ ... /y/..., /index.html) werden nicht angefasst.
"""
import hashlib
import pathlib
import re
import sys

WURZEL = pathlib.Path(__file__).resolve().parent.parent
ZIEL = WURZEL / "fragebogen"

CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
       "font-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'self'; object-src 'none'; "
       "frame-src 'none'; worker-src 'none'; manifest-src 'none'; media-src 'none'")

# Ersetzungen im Skript des Originals (alt -> neu). Das ist der ganze «Vorschau-Schalter».
SKRIPT_ERSETZUNGEN = [
    # 1. Kein Empfaenger: post() nimmt den Zweig «kein Endpunkt gesetzt» des Originals und antwortet lokal;
    #    startEreignis() und verlauf() kehren bei leerem Endpunkt sofort zurueck.
    (re.compile(r'^const ENDPUNKT = "https://script\.google\.com/[^"]+";', re.M),
     'const ENDPUNKT = ""; // VORSCHAU: kein Empfaenger, nichts verlaesst die Seite'),
    # 2. Eigener Speicherbereich im Tab (sessionStorage), damit Vorschau und echte Umfrage sich nie Stand oder Kennung teilen.
    (re.compile(r'^function merk\(k, v\) \{ try \{ if \(v === undefined\) return sessionStorage\.getItem\(k\); sessionStorage\.setItem\(k, v\); \} catch \(e\) \{ return null; \} \}$', re.M),
     'function merk(k, v) { try { if (v === undefined) return sessionStorage.getItem("fb_" + k); sessionStorage.setItem("fb_" + k, v); } catch (e) { return null; } } // VORSCHAU: Schluessel mit fb_'),
    # 3. Annahmeschluss gilt nur in der Vorschau nicht.
    (re.compile(r'^const beendet = \(\) => Date\.now\(\) > ANNAHMESCHLUSS;$', re.M),
     'const beendet = () => false; // VORSCHAU: Annahmeschluss gilt hier nicht'),
]

BAND = ('<div class="vorschau-band" id="vorschau-band" role="note"><span class="vorschau-punkt" aria-hidden="true"></span>'
        '<span id="vorschau-band-text">Vorschau für die Lehrperson · Antworten werden nicht gespeichert</span></div>\n')


def einmal(text, alt, neu, was):
    if isinstance(alt, re.Pattern):
        treffer = len(alt.findall(text))
        if treffer != 1:
            raise SystemExit(f"Bau abgebrochen: {was} greift {treffer}-mal statt einmal")
        return alt.sub(lambda _m: neu, text)
    treffer = text.count(alt)
    if treffer != 1:
        raise SystemExit(f"Bau abgebrochen: {was} greift {treffer}-mal statt einmal")
    return text.replace(alt, neu)


def bauen():
    quelle = (WURZEL / "index.html").read_text(encoding="utf-8")
    pruefsumme = hashlib.sha256(quelle.encode("utf-8")).hexdigest()
    m = re.search(r'(<script src="sprachen\.js\?v=[0-9a-f]+"></script>\n)<script>\n(.*)\n</script>\n</body>', quelle, re.S)
    if not m:
        raise SystemExit("Bau abgebrochen: Skript des Originals nicht gefunden")
    skript = m.group(2)
    for n, (alt, neu) in enumerate(SKRIPT_ERSETZUNGEN, 1):
        skript = einmal(skript, alt, neu, f"Skript-Ersetzung {n}")
    kopf = (f"// Automatisch erzeugt aus /index.html (sha256 {pruefsumme}) durch fragebogen/bauen.py.\n"
            "// Nicht von Hand bearbeiten. Unterschiede zum Original: nur die drei Zeilen mit «VORSCHAU».\n")
    umfrage_js = kopf + skript + "\n"

    # Zuerst das Skript ersetzen, solange die Positionen aus der Suche noch stimmen.
    html = quelle[:m.start()] + m.group(1) + (
        '<script src="fragebogen/vorschau_vorher.js"></script>\n'
        '<script src="fragebogen/umfrage.js"></script>\n'
        '<script src="fragebogen/vorschau.js"></script>\n</body>') + quelle[m.end():]
    html = einmal(html, '<meta charset="utf-8">\n',
                  '<meta charset="utf-8">\n'
                  f'<meta http-equiv="Content-Security-Policy" content="{CSP}">\n'
                  '<base href="../">\n'
                  '<meta name="referrer" content="no-referrer">\n', "Kopf")
    html = einmal(html, '<meta name="robots" content="noindex">', '<meta name="robots" content="noindex, nofollow">', "robots")
    html = einmal(html, '</style>\n</head>', '</style>\n<link rel="stylesheet" href="fragebogen/vorschau.css">\n</head>', "Stil")
    html = einmal(html, '<body>\n', '<body class="vorschau">\n' + BAND, "Band")
    html = einmal(html, '<!doctype html>\n', f'<!doctype html>\n<!-- Vorschau, erzeugt aus /index.html (sha256 {pruefsumme}) durch fragebogen/bauen.py -->\n', "Vermerk")
    return {"index.html": html, "umfrage.js": umfrage_js}


def main():
    dateien = bauen()
    if "--pruefen" in sys.argv:
        falsch = [n for n, inhalt in dateien.items() if not (ZIEL / n).exists() or (ZIEL / n).read_text(encoding="utf-8") != inhalt]
        if falsch:
            print("Vorschau veraltet oder veraendert:", ", ".join(falsch), "- python3 fragebogen/bauen.py ausfuehren")
            sys.exit(1)
        print("Vorschau entspricht dem Original (nur die erlaubten Ersetzungen).")
        return
    for n, inhalt in dateien.items():
        (ZIEL / n).write_text(inhalt, encoding="utf-8")
        print("geschrieben:", (ZIEL / n).relative_to(WURZEL))


if __name__ == "__main__":
    main()
