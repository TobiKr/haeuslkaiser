# Der Häuslkaiser: A Gschäft is a Gschäft

Eine rundenbasierte Wirtschaftssimulation für den Browser. Du baust und führst öffentliche Häusln in den 23 Wiener Bezirken, vom grünen Eisenpissoir bis zum Jugendstil-Palais, und legst dich dabei mit drei Konkurrenten an. Wer am Ende die meisten Kaiserpunkte hat, darf sich Häuslkaiser nennen.

Derber Wiener Schmäh inklusive. Alles ist Satire: Das Spiel hat nichts mit der Stadt Wien oder der MA 48 zu tun, und die Konkurrenten sind frei erfunden.

## Spielen

`index.html` im Browser öffnen, mehr braucht es nicht. Die Ordner `img/` und `fonts/` müssen daneben liegen. Das Spiel lädt nichts von fremden Servern. Der Spielstand bleibt im Browser gespeichert.

## Was drin ist

- 23 Bezirke von schräg oben, mit Bauplätzen an bekannten Orten (der erste Ort jedes Bezirks ist die Bestlage)
- vier Häusl-Typen, fünf Putzdienste, elf Ausbauten, sechs Gemeinheiten gegen die Konkurrenz
- Innenansicht jedes Häusls mit einzelnen Kabinen, sauber oder zum Speiben
- die MA 48 kündigt Schwerpunktkontrollen an, verteilt Strafen und Goldene Häuslschlüssel und kommt auf Bestellung zur Grundreinigung
- Jahreszeiten, Ereignisse, Ränge vom Häuslputzer bis zum k. u. k. Hofscheißer

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `index.html` | das fertige Spiel, aus `src/` zusammengebaut |
| `src/core.js` | Spiellogik ohne Oberfläche |
| `src/ui.js`, `src/style.css`, `src/shell.html` | Oberfläche |
| `img/` | Bilder und Figuren |
| `fonts/` | Schriften |
| `_headers` | Cache- und Sicherheitsangaben für Cloudflare Pages |
| `build.js` | baut `index.html` aus den Teilen in `src/` |
| `test/sim.js` | lässt die Computergegner gegeneinander spielen |
| `test/*.test.js` | Klicktests mit Playwright, Bildschirmfotos landen in `test/out/` |
| `tools/` | Skripte, mit denen die Bilder zugeschnitten und freigestellt wurden |

Die Skripte in `tools/` erwarten die Rohbilder in einem Ordner `scenario/`, der nicht im Repository liegt.

## Hosten

Das Repository ist eine fertige statische Seite. Bei Cloudflare Pages: kein Framework, kein Build-Befehl, Ausgabeordner ist das Wurzelverzeichnis.

## Entwickeln

```
node build.js            # index.html neu bauen
node test/sim.js 6 40 1  # 6 Partien, 40 Wochen, Schwierigkeit normal
node test/innen.test.js  # braucht Playwright
```

Es gibt keine Abhängigkeiten außer Node.js, für die Klicktests zusätzlich Playwright.

## Herkunft

- Idee und Regie: TobiKr
- Code und Texte: mit Claude (Anthropic) geschrieben
- Bilder und Figuren: mit Scenario erzeugt (Modell Seedream), danach zugeschnitten und freigestellt
- Schriften: Grenze Gotisch, Barlow, Patrick Hand und Permanent Marker, liegen mit ihren eigenen Lizenzen im Ordner `fonts/`

Das Spiel ist frei von älteren Klo-Wirtschaftssimulationen inspiriert, enthält aber weder deren Code noch deren Grafiken, Texte oder Namen.

## Lizenz

Keine kommerzielle Nutzung, sonst ist fast alles erlaubt. Einzelheiten stehen in [LICENSE.md](LICENSE.md).
