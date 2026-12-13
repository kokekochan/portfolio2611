# Nachweise und Lizenzen

Stand: 13. Dezember 2026. Die Seite ist eine Konzeptarbeit. Die HW-Geräte, Leistungsdaten und das 3D-Haus sind eigene, fiktive Darstellungen.

## Video und Standbilder der früheren Fassung (Archiv)

| Datei | Quelle und Urheber/in | Lizenz | Bearbeitung |
|---|---|---|---|
| `media/nebel-*` und `media/nebel-poster.webp` | [Thick Fog Covering a Dense Forest](https://www.pexels.com/video/thick-fog-covering-a-dense-forest-4287973/) von **K** auf Pexels. [Direkte Quelldatei](https://videos.pexels.com/video-files/4287973/4287973-uhd_2560_1440_24fps.mp4), 2560 × 1440, 24 fps, 16,21 s. | [Pexels License](https://www.pexels.com/license/), kommerzielle Nutzung erlaubt, keine Pflicht zur Namensnennung | Ton entfernt, auf 1080p und 720p skaliert, VP9/WebM und H.264/MP4, WebP-Poster. Keine inhaltliche Montage. |

Die Nebelaufnahme stammt aus dem Jahr 2020 und ist auf Pexels nicht als KI-Inhalt gekennzeichnet. Vor der endgültigen Veröffentlichung bleibt eine vollständige Sichtprüfung auf Logos und Bildstörungen erforderlich.

**Installation:** Für Kapitel 05 ist noch kein Clip freigegeben. Die Recherche fand keine eindeutig passende, offen lizenzierte Wärmepumpen-Montage. Es werden keine fremden Clips unter falscher Bezeichnung verwendet.

Die Originaldateien liegen in `hochwald/_quellen/` und sind nicht Teil des Git-Repositorys. Die aktuelle Startseite nutzt kein Video.

## Datenquellen der Beispielrechnung

Die Rechnung kombiniert Quellen mit unterschiedlichen Bezugszeiträumen. Diese sind in der Tabelle „Rechenweg und Quellen“ ausgewiesen. Modellwerte sind dort ausdrücklich als solche gekennzeichnet.

| Thema | Quelle |
|---|---|
| Gaspreis, 12,23 ct/kWh | [BDEW Gaspreisanalyse, 28.10.2026](https://www.bdew.de/service/daten-und-grafiken/bdew-gaspreisanalyse/), EFH-Neukundentarif bei 20.000 kWh/Jahr |
| Heizöl, 9,4 ct/kWh beziehungsweise 0,94 EUR/l | [co2online / Heizspiegel 2026, 22.09.2026](https://www.co2online.de/energie-sparen/heizenergie-sparen/heizkosten-sparen/heizkosten-pro-m2-vergleich/), Abrechnungsjahr 2025 |
| Wärmepumpentarif, 26,2 ct/kWh | Dieselbe Heizspiegel-Quelle, Abrechnungsjahr 2025; kein allgemein verfügbarer Tarif |
| Umrechnung Heizöl, rund 10 kWh/l | [co2online, 23.10.2024](https://www.co2online.de/modernisieren-und-bauen/heizung/verbrauch-einer-oelheizung/) |
| Wärmebedarf der Gebäudetypen | [IWU Deutsche Wohngebäudetypologie](https://www.iwu.de/publikationen/fachinformationen/gebaeudetypologie), 10.02.2015. Beispielgebäude, keine gewichteten Bundesdurchschnitte |
| Jahresnutzungsgrad alter Öl- und Gasheizungen | [Finanztip, 25.02.2026](https://www.finanztip.de/presse/zoegern-beim-heizungstausch-kann-tausende-euro-kosten/), Spanne 70–80 % |
| JAZ-Einordnung | [Verbraucherzentrale, 14.04.2026](https://www.verbraucherzentrale.de/wissen/energie/heizen-und-warmwasser/waermepumpe-alles-was-sie-wissen-muessen-5439). Die Rechnung verwendet eine konservative Modell-JAZ von 3,0 |
| CO₂-Faktoren Gas und Heizöl | [Umweltbundesamt, Emissionsfaktoren v2.1](https://www.umweltbundesamt.de/themen/wirtschaft-konsum/wirtschaft-umwelt/umwelt-energiemanagement/emissionsfaktoren-zur-treibhausgasbilanzierung-von), 20.03.2026, direkte Emissionen |
| CO₂-Faktor Strommix 2025 | [Umweltbundesamt, März 2026](https://www.umweltbundesamt.de/publikationen/entwicklung-der-spezifischen-treibhausgas-0), direkter Wert, vorläufig |

Hinweise zur Berechnung:

- Gas: 0,202 kg CO₂/kWh, Heizwertbasis, gerundet.
- Heizöl: 0,266 kg CO₂/kWh, gerundet.
- Strom: 0,344 kg CO₂/kWh, direkter Wert für den deutschen Strommix 2025.
- Es werden keine CO₂-Kosten zusätzlich auf die Endkundenpreise aufgeschlagen.
- Warmwasser, feste Grundpreise, Heizkörperumbau und ein zweiter Stromzähler sind nicht eingerechnet.
- Die 20-Jahres-Kurve ist ein Szenario mit 2 % nominaler Energiepreisänderung pro Jahr, nicht eine Prognose.

## Fotografien

Die folgenden Fotografien stammen aus der Pexels-Bibliothek und stehen unter der [Pexels-Lizenz](https://www.pexels.com/license/). Sie sind für kommerzielle Nutzung frei; eine Namensnennung ist nicht vorgeschrieben, wird hier aber dokumentiert.

| Motiv | Quelle |
|---|---|
| Nebelwald | [Yeşim Dereci, Pexels 38118567](https://www.pexels.com/photo/foggy-mountain-forest-scenery-in-mist-38118567/) |
| Wohnhaus am Tag | [Artbovich, Pexels 7031600](https://www.pexels.com/photo/courtyard-of-modern-residential-house-in-summer-7031600/) |
| Wohnraum mit Waldblick | [Ron Lach, Pexels 9220877](https://www.pexels.com/photo/brown-padded-armchairs-beside-the-glass-window-9220877/) |
| Installation | [Introspective Design, Pexels 41253546](https://www.pexels.com/photo/energy-efficient-outdoor-hvac-installation-41253546/) |
| Wohnhaus bei Dämmerung | [Handan Oviç, Pexels 8925427](https://www.pexels.com/photo/brown-building-under-blue-sky-8925427/) |
| Hydraulik-Detail | [Pavel Danilyuk, Pexels 7937300](https://www.pexels.com/photo/steel-pipes-with-pressure-gauge-7937300/) |

Die Fotos werden mit einer gemeinsamen Farbfilterung in die Bildsprache der Seite eingebunden. Die interaktive 360-Grad-Produktansicht ist ein originales Echtzeit-3D-Modell und kein Foto eines Drittanbieterprodukts.

## Webfonts

- **Plus Jakarta Sans** von Google Fonts, SIL Open Font License 1.1.
- **JetBrains Mono** von Google Fonts, SIL Open Font License 1.1.

Die lateinischen variablen Schriften werden lokal geladen (Fontsource 5.3.1). Lizenztexte liegen in assets/fonts/.

## Bibliotheken

Die vollständigen Hinweise und Lizenztexte stehen in [`assets/vendor/LICENSES.md`](assets/vendor/LICENSES.md):

- Three.js 0.181.0, MIT.
- GSAP, ScrollTrigger und Lenis wurden nur in der früheren Fassung verwendet.

## Explosionsstudie im Technikkapitel

[Panasonic Aquarea, Manuale d’installazione, WH-WXG09ME8 / WH-WXG12ME8 / WH-WXG16ME8, italienische Ausgabe, öffentliche PDF-Kopie](https://raw.githubusercontent.com/fedepasi/aquarea-assistant/519a6cd5b15044d3d93be80afdad903bc96170f7/tmp/7e0ff8df_it.pdf#page=8)

- S. 8, Maßzeichnung und Hauptkomponenten. B × H × T 1200 × 1520 × 430 mm ohne Anschlussüberstand, Fußabstand 829 mm, Anschlusshöhen 159 und 451 mm.
- S. 11 und 17, geteilte Ausblasgitter und Frontplatte.
- Eigene 3D-Illustration in assets/js/aquarea.js. Nicht bemaßte Details, Leitungen, Farben und Bewegungswege sind schematisch. Die Abfolge dient der Darstellung, nicht der Wartung. Die Hochwald-Modelle sind unabhängige fiktive Entwürfe.

## Bildgestaltung und Interaktion

Die Waldkulisse am Felsvorsprung (hochnebel), das Waldhaus im Abendlicht (waldhaus) und die Architekturminiatur (standort) wurden für diese Konzeptstudie mit OpenAI-Bildgenerierung erstellt. Sie zeigen keine Kundenprojekte. Fensterpositionen, Abstände und Beleuchtung dienen der Veranschaulichung. Die fünf Ersatzansichten stammen aus dem eigenen Three.js-Modell.

Die aktuelle Seite verwendet native Scrollereignisse und lädt Three.js für die erste Ansicht. Luftlinien und die Überblendung zur technischen Zeichnung sind Gestaltungselemente. Sie zeigen keine Strömungssimulation. Die früheren Nebelvideos und Animationsbibliotheken gehören zum Archiv der Studie.


## Architekturfilm und Hausmodell

Der 18-sekündige Film im Abschnitt „Wärme für Ihr Zuhause“ wurde aus der eigenen 3D-Szene in assets/js/house.js und assets/js/landscape.js gerendert. Das Skript scripts/film.py beschreibt die drei Kamerafahrten. Die 3D-Ansichten zur Aufstellung und im Abschluss verwenden dieselbe Architektur. Das Haus, die Lichtstimmungen und die Vegetation sind frei gestaltet.

Die ungefähren Entfernungen beziehen sich auf die Verbindung zwischen Gerätemarkierung und Schlafzimmerfenster im Modell. Die Linie ist keine Schallausbreitung und keine Rohrführung. Ohne WebGL zeigt die Seite für die Aufstellung eine vereinfachte Ersatzansicht.
