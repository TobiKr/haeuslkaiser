/* Der Häuslkaiser – Spiellogik (ohne DOM). Eigener Code, eigene Texte. */
const HK = (() => {
  'use strict';

  const SEASONS = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
  const A0 = 0.9; // Gewicht der Leute, die lieber ins Wirtshaus gehen
  const PK = 1.7; // Preisempfindlichkeit
  const ANS_K = 0.12; // Ansehen pro zufriedenem Gast

  // Saisonprofile: Frühling, Sommer, Herbst, Winter
  const PROFILES = {
    tourist: [1.1, 1.25, 1.0, 1.1],
    freizeit: [1.1, 1.5, 0.95, 0.65],
    heuriger: [1.0, 1.15, 1.45, 0.8],
    pendler: [1.0, 0.9, 1.05, 1.0],
    uni: [1.15, 0.7, 1.15, 1.0],
    kreativ: [1.0, 1.0, 1.05, 1.15],
    wohn: [1, 1, 1, 1]
  };

  // traffic = mögliche Gäste pro Woche, wtp = übliche Zahlungsbereitschaft in Euro,
  // ans = Anspruch (0..1), bm = Baukostenfaktor, prest = Gewicht fürs Ansehen
  const DISTRICTS = [
    { id: 1, name: 'Innere Stadt', traffic: 3400, wtp: 2.2, ans: 0.9, pacht: 900, slots: 3, prest: 1.6, dirt: 1.0, bm: 1.5, prof: 'tourist', tourist: 1,
      eigen: 'Denkmalschutz: Bauen und Ausbauen kostet um die Hälfte mehr. Dafür zahlen die Touristen jeden Scheißpreis, solange die Schüssel glänzt.' },
    { id: 2, name: 'Leopoldstadt', traffic: 2800, wtp: 1.3, ans: 0.45, pacht: 320, slots: 3, prest: 1.0, dirt: 1.35, bm: 1, prof: 'freizeit',
      eigen: 'Prater und Stadion: im Sommer die Hölle los, im Winter tote Hose. Langos, Bier und Hochschaubahn: Hier wird gebrunzt und gespieben, dass es eine Art hat.' },
    { id: 3, name: 'Landstraße', traffic: 2300, wtp: 1.4, ans: 0.55, pacht: 340, slots: 2, prest: 1.1, dirt: 1.0, bm: 1, prof: 'pendler',
      eigen: 'Wien Mitte und Belvedere: Pendler mit voller Blase, das ganze Jahr. Verlässlich wie der Stuhlgang nach dem Frühstückskaffee.' },
    { id: 4, name: 'Wieden', traffic: 1800, wtp: 1.3, ans: 0.6, pacht: 320, slots: 2, prest: 1.1, dirt: 1.0, bm: 1, prof: 'uni',
      eigen: 'Karlsplatz und Technische Uni: Im Semester rennen sie dir die Tür ein, im Sommer scheißt hier kein Hund.' },
    { id: 5, name: 'Margareten', traffic: 1900, wtp: 0.9, ans: 0.35, pacht: 180, slots: 2, prest: 0.8, dirt: 1.0, bm: 1, prof: 'wohn', wohn: 1,
      eigen: 'Dicht verbautes Grätzl mit Stammkundschaft. Wer hier mehr als einen Euro fürs Brunzen verlangt, kann sich sein Häusl in den Oasch schieben.' },
    { id: 6, name: 'Mariahilf', traffic: 2500, wtp: 1.4, ans: 0.6, pacht: 400, slots: 2, prest: 1.1, dirt: 1.0, bm: 1, prof: 'kreativ',
      eigen: 'Naschmarkt und Einkaufsstraße: Wer drei Stunden Sackerln schleppt und sich durch die Kostproben frisst, der muss. Samstags ist Flohmarkt.' },
    { id: 7, name: 'Neubau', traffic: 2000, wtp: 1.6, ans: 0.75, pacht: 420, slots: 2, prest: 1.2, dirt: 1.0, bm: 1, prof: 'kreativ', kreativ: 1,
      eigen: 'Kreativviertel hinterm MuseumsQuartier: Hier scheißt man mit gutem Gewissen. Die Regenwasser-Spülung zählt als Komfort.' },
    { id: 8, name: 'Josefstadt', traffic: 1300, wtp: 1.6, ans: 0.75, pacht: 380, slots: 1, prest: 1.3, dirt: 1.0, bm: 1, prof: 'wohn',
      eigen: 'Der kleinste Bezirk hat genau einen Standplatz. Wer den hat, hat das Scheißmonopol.' },
    { id: 9, name: 'Alsergrund', traffic: 2100, wtp: 1.3, ans: 0.85, pacht: 320, slots: 2, prest: 1.1, dirt: 1.0, bm: 1, prof: 'uni', hyg: 1,
      eigen: 'Spital und Uni: Hier schaut man dir genau auf die Brille. Dreck wird doppelt übel genommen.' },
    { id: 10, name: 'Favoriten', traffic: 3300, wtp: 0.9, ans: 0.3, pacht: 200, slots: 3, prest: 0.8, dirt: 1.15, bm: 1, prof: 'pendler', wohn: 1,
      eigen: 'Hauptbahnhof und Fußgängerzone: die meisten vollen Blasen der Stadt, aber um jeden Cent wird gefeilscht bis aufs Blut.' },
    { id: 11, name: 'Simmering', traffic: 1500, wtp: 0.9, ans: 0.3, pacht: 130, slots: 2, prest: 0.7, dirt: 1.0, bm: 1, prof: 'wohn', wohn: 1,
      eigen: 'Billige Pacht zwischen Gasometer und Zentralfriedhof. Zu Allerheiligen pilgert halb Wien her und muss nach der dritten Gräberreihe dringend.' },
    { id: 12, name: 'Meidling', traffic: 2200, wtp: 1.0, ans: 0.4, pacht: 190, slots: 2, prest: 0.8, dirt: 1.0, bm: 1, prof: 'pendler', wohn: 1,
      eigen: 'Bahnhof Meidling: Pendler, die es gnädig haben und vor dem Zug noch schnell abschlagen müssen.' },
    { id: 13, name: 'Hietzing', traffic: 2100, wtp: 1.9, ans: 0.8, pacht: 600, slots: 2, prest: 1.4, dirt: 1.0, bm: 1, prof: 'tourist', tourist: 1,
      eigen: 'Schönbrunn und Tiergarten: Reisebusse im Minutentakt. Die Herrschaften wollen scheißen wie der Kaiser.' },
    { id: 14, name: 'Penzing', traffic: 1300, wtp: 1.1, ans: 0.45, pacht: 150, slots: 2, prest: 0.9, dirt: 1.0, bm: 1, prof: 'wohn', wohn: 1,
      eigen: 'Fader Bezirk am Wienerwald. Aber wehe, in Hütteldorf ist Match: Dann brunzt ganz Penzing in die Hecken, wenn kein Häusl da ist.' },
    { id: 15, name: 'Rudolfsheim-Fünfhaus', traffic: 2300, wtp: 0.9, ans: 0.35, pacht: 190, slots: 2, prest: 0.8, dirt: 1.0, bm: 1, prof: 'pendler',
      eigen: 'Westbahnhof und Stadthalle: solide Frequenz. Bei Konzerten stehen sie Schlange bis auf die Gasse und zwicken zusammen.' },
    { id: 16, name: 'Ottakring', traffic: 2200, wtp: 1.0, ans: 0.35, pacht: 180, slots: 2, prest: 0.9, dirt: 1.4, bm: 1, prof: 'wohn', wohn: 1,
      eigen: 'Brauerei und Brunnenmarkt: Bier treibt wie die Sau. Viel Durchsatz, viel Sauerei.' },
    { id: 17, name: 'Hernals', traffic: 1200, wtp: 1.0, ans: 0.4, pacht: 120, slots: 2, prest: 0.8, dirt: 1.0, bm: 1, prof: 'heuriger',
      eigen: 'Vorstadt mit Heurigen am Waldrand. Tote Hose, dafür kostet die Pacht einen Schas.' },
    { id: 18, name: 'Währing', traffic: 1100, wtp: 1.7, ans: 0.8, pacht: 330, slots: 2, prest: 1.3, dirt: 1.0, bm: 1, prof: 'wohn',
      eigen: 'Cottageviertel: wenig Kundschaft, aber die hat Geld wie Mist und will Messing unterm Hintern.' },
    { id: 19, name: 'Döbling', traffic: 1500, wtp: 1.9, ans: 0.8, pacht: 450, slots: 2, prest: 1.4, dirt: 1.0, bm: 1, prof: 'heuriger',
      eigen: 'Grinzing und Kahlenberg: Im Herbst rinnt der Sturm, erst in die Leut hinein und dann wieder heraus.' },
    { id: 20, name: 'Brigittenau', traffic: 1900, wtp: 0.9, ans: 0.3, pacht: 150, slots: 2, prest: 0.7, dirt: 1.0, bm: 1, prof: 'pendler', wohn: 1,
      eigen: 'Hackler-Bezirk zwischen Donau und Kanal: billig, verlässlich, kein Theater.' },
    { id: 21, name: 'Floridsdorf', traffic: 2000, wtp: 0.9, ans: 0.35, pacht: 130, slots: 3, prest: 0.8, dirt: 1.0, bm: 1, prof: 'heuriger', wohn: 1,
      eigen: 'Drüben über der Donau: viel Platz, wenig Pacht, und in Stammersdorf wird gesoffen wie ein Loch.' },
    { id: 22, name: 'Donaustadt', traffic: 2400, wtp: 1.1, ans: 0.45, pacht: 160, slots: 3, prest: 0.9, dirt: 1.2, bm: 1, prof: 'freizeit', wohn: 1,
      eigen: 'Donauinsel und UNO-City: Im Sommer liegt halb Wien hier im Wasser und brunzt hoffentlich nicht hinein. Einmal im Jahr ist Inselfest.' },
    { id: 23, name: 'Liesing', traffic: 1100, wtp: 1.0, ans: 0.4, pacht: 100, slots: 2, prest: 0.8, dirt: 1.0, bm: 1, prof: 'heuriger', wohn: 1,
      eigen: 'Stadtrand, Gewerbe, Heurige in Mauer: die billigste Pacht von Wien. Hier sagen sich Fuchs und Hase gute Nacht und gehen dann aufs Häusl.' }
  ];
  const D = id => DISTRICTS[id - 1];

  const TYPE_ORDER = ['eisen', 'standard', 'anstalt', 'palais'];
  const TYPES = {
    eisen: { name: 'Eisenhäusl', cap: 600, komf: 0, cost: 1800, up: 15, slots: 2, rank: 0, maxPutz: 1, pachtMul: 0.5, desc: 'Grünes Blechpissoir wie anno 1898. Stinkt, zieht, hält ewig. Braucht so wenig Platz, dass nur die halbe Pacht anfällt. Für eine Häuslfrau ist es zu eng.' },
    standard: { name: 'Standardhäusl', cap: 1100, komf: 15, cost: 5500, up: 80, slots: 4, rank: 0, maxPutz: 3, desc: 'Gemauert, gefliest, drei Kabinen. Ein ehrliches Scheißhaus.' },
    anstalt: { name: 'Bedürfnisanstalt', cap: 1900, komf: 26, cost: 11000, up: 150, slots: 6, rank: 1, maxPutz: 4, desc: 'Unterirdisch, mit Stiegenabgang und Wartebank. Hier wird in Würde zusammengezwickt.' },
    palais: { name: 'Jugendstil-Palais', cap: 2800, komf: 45, cost: 20000, up: 260, slots: 10, rank: 2, maxPutz: 4, desc: 'Mahagoni, Kristall, Messing. Hier wird nicht geschissen, hier wird Audienz gehalten.' }
  };

  const PUTZ = [
    { name: 'Niemand putzt', cost: 0, power: 0 },
    { name: 'Putzkraft, zweimal die Woche', cost: 90, power: 45 },
    { name: 'Häuslfrau, täglich', cost: 300, power: 90 },
    { name: 'Häuslfrau mit Springer', cost: 520, power: 140 },
    { name: 'Putzbrigade rund um die Uhr', cost: 800, power: 200 }
  ];

  const AUS_KEYS = ['papier', 'duft', 'heizung', 'walzer', 'wickel', 'spar', 'automat', 'standl', 'kuebel', 'messing', 'hausm'];
  const AUS = {
    papier: { name: 'Dreilagiges Flauschpapier', cost: 400, desc: 'Komfort +6. Schluss mit dem Schmirgelpapier, dafür kostet das Material mehr.' },
    duft: { name: 'Fliederduft-Zerstäuber', cost: 600, desc: 'Komfort +5 und 15 % weniger Dreck. Überdeckt, was nicht zu überdecken ist.' },
    heizung: { name: 'Beheizte Brille', cost: 1500, desc: 'Komfort +8, im Winter +16. Nie wieder ein kalter Oasch.' },
    walzer: { name: 'Donauwalzer aus dem Lautsprecher', cost: 1200, desc: 'Komfort +5, bei Reisegruppen im 1. und 13. Bezirk +12. Übertönt außerdem so manches.' },
    wickel: { name: 'Wickeltisch und Familienkabine', cost: 1400, desc: 'Zulauf +8 %, in Wohnbezirken +18 %. Eine volle Windel ist auch Kundschaft.' },
    spar: { name: 'Regenwasser-Spülung', cost: 2200, desc: 'Betriebskosten −40 %, Material −25 %. In Neubau zusätzlich Komfort +10, dort spült man fürs Klima.' },
    automat: { name: 'Münz-Drehkreuz', cost: 1800, desc: 'Ohne Häuslfrau brunzen 12 % der Gäste gratis. Das Drehkreuz macht mit den Schwarzbrunzern Schluss.' },
    standl: { name: 'Würstelstand nebenan', cost: 3000, desc: 'Zulauf +15 %, 12 Cent Nebeneinnahme pro Gast, aber 20 % mehr Sauerei. Die Käsekrainer kommt verlässlich retour.' },
    messing: { name: 'Messingarmaturen und Marmor', cost: 4500, desc: 'Komfort +14, Ansehen +15 %. Nur in Bedürfnisanstalt und Palais. Geschissen wird gleich, aber schöner.' },
    kuebel: { name: 'Oranger Mistkübel von der MA 48', cost: 350, desc: 'Ein Fünftel weniger Dreck. Getroffen wird er selten, aber die Richtung stimmt.' },
    hausm: { name: 'Hausmeister mit Besen', cost: 900, weekly: 110, desc: 'Kostet 110 € pro Woche. Der Zustand hält doppelt so lang, und wer dir einen Schmäh spielen will, kriegt meistens den Besen ins Kreuz.' }
  };

  const SCHMAEH_KEYS = ['tauben', 'verstopfen', 'grantler', 'abwerben', 'geruecht', 'baustelle'];
  const SCHMAEH = {
    tauben: { name: 'Taubenfutter streuen', cost: 200, chance: 0.8, desc: 'Sauberkeit −35. Zweihundert Tauben scheißen alles zu.',
      news: 'Vor dem Häusl von {v} in {b} hocken zweihundert Tauben und scheißen alles zu. Wer gefüttert hat, weiß natürlich keiner.' },
    verstopfen: { name: 'Klopapierrolle ins Rohr stopfen', cost: 400, chance: 0.7, desc: 'Zustand −35. Unter 50 drohen dort Rohrbrüche.',
      news: 'Im Häusl von {v} in {b} steckt eine ganze Klopapierrolle im Abfluss. Die Brühe steht bis zur Tür.' },
    grantler: { name: 'Grantler vorbeischicken', cost: 300, chance: 0.75, desc: 'Eine Woche lang 30 % weniger Zulauf. Bei dem Gekeife vergeht jedem das Brunzen.',
      news: 'Ein Grantler mit Hut schimpft seit Tagen die Warteschlange vor dem Häusl von {v} in {b} zusammen. Den Leuten vergeht das Brunzen.' },
    abwerben: { name: 'Häuslfrau abwerben', cost: 500, chance: 0.6, desc: 'Der Putzdienst dort ist weg, bis der Trottel es merkt und neu einstellt.',
      news: 'Die Häuslfrau von {v} in {b} hat über Nacht alles hingeschmissen. Angeblich zahlt wer anderer besser.' },
    geruecht: { name: 'Gerücht im Kaffeehaus', cost: 600, chance: 0.65, desc: 'Drei Wochen lang 25 % weniger Zulauf, 6 Ansehen weg.',
      news: 'Im Kaffeehaus erzählt man sich, im Häusl von {v} in {b} holt man sich schon vom Hinschauen den Dünnpfiff.' },
    baustelle: { name: 'Aufgrabung vor dem Eingang', cost: 1500, chance: 0.55, desc: 'Zwei Wochen lang 60 % weniger Zulauf.',
      news: 'Vor dem Häusl von {v} in {b} wird seit Montag aufgegraben. Fertig wird das, wenn die Hölle zufriert.' }
  };

  const RANKS = [
    { name: 'Häuslputzer', at: 0 },
    { name: 'Häuslwart', at: 200 },
    { name: 'Brunzmeister', at: 450 },
    { name: 'Scheißhaus-Kommerzialrat', at: 900 },
    { name: 'k. u. k. Hofscheißer', at: 1600 }
  ];

  const EVENTS = [
    { key: 'inselfest', t: 'Donauinselfest', d: [22], dem: 2.6, dirt: 1.5, s: [1], once: 1, lead: 'Drei Tage Musik auf der Insel, Hunderttausende Besoffene, und jeder Einzelne muss irgendwann brunzen.' },
    { key: 'wiesn', t: 'Wiesn-Fest im Prater', d: [2], dem: 1.8, dirt: 1.4, s: [2], once: 1, lead: 'Dirndl, Lederhose, Maßkrug: Im Prater wird geschunkelt, bis die Blase platzt oder der Magen sich umdreht.' },
    { key: 'laenderspiel', t: 'Länderspiel im Praterstadion', d: [2], dem: 1.6, dirt: 1.4, s: [0, 1, 2], lead: 'Ausverkauftes Stadion im Prater. In der Pause rennt alles, was zwei Beine und vier Bier hat.' },
    { key: 'derby', t: 'Derby in Hütteldorf', d: [14], dem: 2.1, dirt: 1.5, s: [0, 2, 3], lead: 'Grün-Weiß gegen Violett: Penzing bebt, das Bier rinnt, und nach dem Schlusspfiff rinnt es gleich noch einmal.' },
    { key: 'opernball', t: 'Opernball', d: [1], dem: 1.25, wtp: 1.8, s: [3], once: 1, lead: 'Frack, Robe, Schampus. Wer so viel für die Loge hinlegt, dem ist beim Scheißen der Preis wurscht.' },
    { key: 'christkindl', t: 'Christkindlmarkt am Rathausplatz', d: [1, 8], dem: 1.6, s: [3], lead: 'Punsch um Punsch am Rathausplatz. Irgendwo muss die pickerte Brühe wieder hinaus.' },
    { key: 'schoenbrunn', t: 'Weihnachtsmarkt vor Schönbrunn', d: [13], dem: 1.7, s: [3], lead: 'Lebkuchen vor der Kaiserkulisse. Die Reisebusse parken in Dreierreihe, und alle haben seit Salzburg nicht mehr dürfen.' },
    { key: 'spittelberg', t: 'Adventzauber am Spittelberg', d: [7], dem: 1.6, s: [3], lead: 'In den engen Gasserln von Neubau dampft der Glühwein. Nach dem vierten Häferl wird es dringend.' },
    { key: 'marathon', t: 'Stadtmarathon', d: [1, 2, 3], dem: 1.45, s: [0], once: 1, lead: '42 Kilometer quer durch Wien. Die Läufer schütten Wasser in sich hinein, die Zuschauer Bier. Hinaus muss beides.' },
    { key: 'sturm', t: 'Sturmzeit beim Heurigen', d: [19, 21, 23, 17], dem: 1.6, dirt: 1.3, s: [2], lead: 'Der Sturm ist da. Schmeckt wie Traubensaft und fährt durch wie die Schnellbahn.' },
    { key: 'stadthalle', t: 'Konzert in der Stadthalle', d: [15], dem: 1.8, dirt: 1.2, s: [0, 2, 3], lead: 'Sechzehntausend Fans, zwei Stunden Vorgruppe, viel zu wenig Häusln. Ein ganzer Bezirk zwickt die Knie zusammen.' },
    { key: 'flohmarkt', t: 'Großer Flohmarkt am Naschmarkt', d: [6, 4], dem: 1.4, s: [0, 1, 2], lead: 'Alter Krempel, neues Glück. Wer seit sechs in der Früh im Glumpert wühlt, muss um neun scheißen.' },
    { key: 'allerheiligen', t: 'Allerheiligen am Zentralfriedhof', d: [11], dem: 2.3, s: [2], once: 1, lead: 'Halb Wien besucht seine Toten in Simmering. Der Weg zum Ehrengrab ist weit, und die Blase kennt keine Pietät.' },
    { key: 'bierfest', t: 'Braukulturwochen in Ottakring', d: [16], dem: 1.7, dirt: 1.6, s: [1], lead: 'Die Brauerei schenkt aus, der Bezirk sauft mit. Was oben hineinrinnt, will unten wieder hinaus.' },
    { key: 'filmfestival', t: 'Filmfestival am Rathausplatz', d: [1], dem: 1.4, s: [1], lead: 'Oper auf der Leinwand, Spritzer in der Hand. Nach dem dritten Akt hält es keinen mehr auf dem Sessel.' },
    { key: 'ubahn', t: 'U-Bahn-Sperre', d: 'pendler', dem: 0.6, s: [0, 1, 2, 3], lead: 'Schienenersatzverkehr in {d}. Die Pendler fahren außen herum, und in den Häusln brunzt nur mehr der Wind.' },
    { key: 'hitze', t: 'Hitzewelle', d: 'all', dem: 1.18, s: [1], lead: '36 Grad im Schatten. Ganz Wien sauft das Doppelte und rennt doppelt so oft.' },
    { key: 'regen', t: 'Dauerregen', d: 'all', dem: 0.85, s: [0, 2], lead: 'Es schüttet seit Montag. Wer kann, bleibt daheim, und daheim scheißt man gratis.' },
    { key: 'staatsbesuch', t: 'Staatsbesuch', d: [1], dem: 0.6, s: [0, 1, 2, 3], lead: 'Platzverbot rund um die Hofburg. Die Innenstadt gehört den Limousinen, und die hohen Herrschaften gehen woanders.' },
    { key: 'kongress', t: 'Kongress in der UNO-City', d: [22], dem: 1.3, wtp: 1.5, s: [0, 2, 3], lead: 'Dreitausend Delegierte in der Donaustadt. Die rechnen in Spesen und zahlen fürs Brunzen, ohne mit der Wimper zu zucken.' },
    { key: 'museen', t: 'Lange Nacht der Museen', d: [1, 7], dem: 1.4, s: [2], once: 1, lead: 'Ein Ticket, hundert Museen. Nach dem fünften Saal alte Meister drückt nicht nur der Schuh.' },
    { key: 'semester', t: 'Semesterbeginn', d: [9, 4], dem: 1.35, s: [0, 2], lead: 'Die Hörsäle sind voll, die Kaffeebecher auch. Alsergrund und Wieden rennen im Viertelstundentakt.' },
    { key: 'kirtag', t: 'Kirtag', d: 'wohn', dem: 1.6, dirt: 1.3, s: [0, 1, 2], lead: 'Kirtag in {d}: Blasmusik, Ringelspiel, Zuckerwatte, Bier. Das halbe Grätzl ist blunzenfett und muss aufs Häusl.' },
    { key: 'schnee', t: 'Schneechaos', d: 'all', dem: 0.8, s: [3], lead: 'Zwanzig Zentimeter Neuschnee. Wien steht, und wer steht, brunzt halt in den Schnee.' },
    { key: 'eistraum', t: 'Eislaufen vor dem Rathaus', d: [1], dem: 1.35, s: [3], lead: 'Kufen, Kakao, kalte Finger. Vor dem Rathaus dreht ganz Wien seine Runden und dann ab aufs Häusl.' },
    { key: 'praterstart', t: 'Saisonstart im Prater', d: [2], dem: 1.6, s: [0], once: 1, lead: 'Das Ringelspiel dreht sich wieder. Die Leopoldstadt wacht auf, und mit ihr jede Blase zwischen Praterstern und Lusthaus.' }
  ];
  const EV = {};
  EVENTS.forEach(e => { EV[e.key] = e; });

  const FILLER = [
    ['Wien bleibt Wien', 'Eine ruhige Woche. Die Stadt raunzt, sauft und scheißt wie eh und je. Passt schon.'],
    ['Der Wiener an sich ist zufrieden', 'Zugeben würde er das nie. Aber er raunzt diese Woche merklich leiser.'],
    ['Schau ma mal, dann seh ma schon', 'Das Rathaus verspricht der Stadt mehr Häusln. Bis wann, hat es wohlweislich nicht gesagt.'],
    ['Nix los an der Donau', 'Kein Fest, kein Stau, kein Skandal. So fad, dass sogar die Tauben gähnen.'],
    ['Es zieht wie im Vogelhäusl', 'Der Wind pfeift vom Wienerwald herunter. Wer ein Dach über der Schüssel bietet, hat gewonnen.'],
    ['Die Stadt lässt einen fahren', 'Keine Großveranstaltung weit und breit. Zeit, die Fliesen zu zählen und die Preise zu überdenken.']
  ];

  const PERSONAS = {
    protz: { firm: 'Blunzenhofer Sanitär-Salons', short: 'Blunzenhofer', boss: 'Kommerzialrat Blunzenhofer', motto: 'Ein Großkopferter. Baut nur dort, wo man beim Scheißen den kleinen Finger abspreizt.',
      price: 1.03, aus: 1.15, schmaeh: 0.06, pref: (d, ti) => Math.pow(d.wtp / 1.3, 0.5) * (ti >= 2 ? 1.15 : 1) },
    strizzi: { firm: 'Nowak & Spezi', short: 'Nowak', boss: 'Ferdl Nowak', motto: 'Ein Strizzi. Kennt jeden dreckigen Schmäh und spielt ihn dir auch.',
      price: 1.0, aus: 1.0, schmaeh: 0.45, pref: () => 1 },
    spar: { firm: 'Kratochwil & Töchter', short: 'Kratochwil', boss: 'Trude Kratochwil', motto: 'Geizig wie die Nacht finster. Billige Pacht, viele Häusln, kein Schnickschnack.',
      price: 0.95, aus: 0.8, schmaeh: 0.1, pref: (d, ti) => Math.pow(180 / d.pacht, 0.5) * (ti <= 1 ? 1.15 : 0.9) }
  };
  const PERSONA_ORDER = ['protz', 'strizzi', 'spar'];

  const DIFF = [
    { name: 'Gemütlich', noise: 0.9, ap: -1, cash: 10000, schmaeh: 0.5, perr: 0.3 },
    { name: 'Normal', noise: 0.35, ap: 0, cash: 12000, schmaeh: 1, perr: 0.12 },
    { name: 'Beinhart', noise: 0.1, ap: 0, cash: 15000, schmaeh: 1.5, perr: 0 }
  ];
  const START_CASH = 12000;

  /* ---------- Hilfen ---------- */
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const round1 = x => Math.round(x * 10) / 10;
  function rng(s) {
    let t = (s.seed = (s.seed + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, arr) => arr[Math.floor(rng(s) * arr.length)];
  const has = (h, k) => h.aus.indexOf(k) >= 0;
  const P = (s, id) => s.players[id];
  const own = (s, pid) => s.haeusl.filter(h => h.owner === pid);

  /* ---------- Spielstart ---------- */
  function newGame(opts) {
    opts = opts || {};
    const s = {
      v: 1, seed: (opts.seed | 0) || ((Math.random() * 2147483647) | 0) || 1,
      week: 1, length: opts.length || 40, difficulty: opts.difficulty == null ? 1 : opts.difficulty,
      players: [], haeusl: [], nextId: 1, ads: [], schedule: {}, paper: null, over: false, winner: null, endReason: ''
    };
    const dif = DIFF[s.difficulty];
    s.players.push({ id: 0, name: opts.name || 'Häusl-Kompanie', short: opts.name || 'Häusl-Kompanie', human: opts.human !== false, persona: opts.human === false ? 'strizzi' : null,
      cash: START_CASH, debt: 0, ans: 0, alive: true, apUsed: 0, rank: 0, hist: [], last: null });
    const n = clamp(opts.rivals == null ? 3 : opts.rivals, 1, 3);
    for (let i = 0; i < n; i++) {
      const per = PERSONAS[PERSONA_ORDER[i]];
      s.players.push({ id: i + 1, name: per.firm, short: per.short, human: false, persona: PERSONA_ORDER[i],
        cash: dif.cash, debt: 0, ans: 0, alive: true, apUsed: 0, rank: 0, hist: [], last: null });
    }
    makeSchedule(s);
    s.players.forEach(p => { p.rank = rankIdx(s, p); p.hist.push(points(s, p)); });
    s.paper = makePaper(s, null);
    return s;
  }

  function seasonOf(s, week) { return clamp(Math.floor((week - 1) / (s.length / 4)), 0, 3); }

  function makeSchedule(s) {
    const used = {}, recent = [];
    for (let w = 2; w <= s.length + 1; w++) {
      const se = seasonOf(s, Math.min(w, s.length));
      const list = [];
      const n = rng(s) < 0.3 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const pool = EVENTS.filter(e => e.s.indexOf(se) >= 0 && !(e.once && used[e.key]) && recent.indexOf(e.key) < 0 && !list.some(x => x.key === e.key));
        if (!pool.length) break;
        const e = pick(s, pool);
        let d;
        if (e.d === 'all') d = DISTRICTS.map(x => x.id);
        else if (e.d === 'pendler') d = [pick(s, [3, 10, 12, 15, 20])];
        else if (e.d === 'wohn') d = [pick(s, [5, 11, 12, 17, 20, 21, 23])];
        else d = e.d.slice();
        if (list.some(x => x.d.length < 23 && x.d.some(id => d.indexOf(id) >= 0) && d.length < 23)) continue;
        list.push({ key: e.key, d });
        used[e.key] = 1;
        recent.push(e.key);
        if (recent.length > 6) recent.shift();
      }
      s.schedule[w] = list;
    }
  }

  function weekCtx(s, week) {
    const se = seasonOf(s, Math.min(week, s.length));
    const dem = [], wtp = [], dirt = [];
    for (const d of DISTRICTS) { dem[d.id] = PROFILES[d.prof][se]; wtp[d.id] = 1; dirt[d.id] = 1; }
    const evs = (s.schedule[week] || []).map(e => ({ def: EV[e.key], d: e.d }));
    for (const e of evs) for (const id of e.d) {
      dem[id] *= e.def.dem || 1; wtp[id] *= e.def.wtp || 1; dirt[id] *= e.def.dirt || 1;
    }
    return { week, season: se, dem, wtp, dirt, evs };
  }

  /* ---------- Wirtschaft ---------- */
  function invested(h) {
    let c = TYPES[h.type].cost;
    for (const k of h.aus) c += AUS[k].cost;
    return Math.round(c * D(h.d).bm);
  }
  const assets = (s, pid) => own(s, pid).reduce((a, h) => a + 0.5 * invested(h), 0);
  const netWorth = (s, p) => p.cash - p.debt + assets(s, p.id);
  const points = (s, p) => Math.round(p.ans + netWorth(s, p) / 100);
  function rankIdx(s, p) {
    const pts = points(s, p);
    let r = 0;
    for (let i = 0; i < RANKS.length; i++) if (pts >= RANKS[i].at) r = i;
    return r;
  }
  const creditLimit = (s, p) => Math.round((8000 + assets(s, p.id)) / 1000) * 1000;
  const apMax = (s, p) => 3 + (p.rank >= 2 ? 1 : 0) + (p.rank >= 4 ? 1 : 0);
  const apLeft = (s, p) => apMax(s, p) - p.apUsed;
  const adActive = (s, pid, d) => s.ads.some(a => a.owner === pid && a.d === d && a.weeks > 0);

  const BEST = { zulauf: 1.1, pacht: 1.15 }; // der erste Stellplatz jedes Bezirks ist die Bestlage
  const pachtOf = h => Math.round(D(h.d).pacht * (TYPES[h.type].pachtMul || 1) * (h.slot === 0 ? BEST.pacht : 1));

  function komfort(h, ctx) {
    const d = D(h.d);
    let k = TYPES[h.type].komf + (h.putz >= 2 ? 4 : 0);
    if (has(h, 'papier')) k += 6;
    if (has(h, 'duft')) k += 5;
    if (has(h, 'heizung')) k += ctx.season === 3 ? 16 : 8;
    if (has(h, 'walzer')) k += d.tourist ? 12 : 5;
    if (has(h, 'spar') && d.kreativ) k += 10;
    if (has(h, 'messing')) k += 14;
    return k;
  }
  function qual(h, ctx) {
    const d = D(h.d);
    const sx = d.hyg ? Math.max(0, h.S - (100 - h.S) * 0.6) : h.S;
    const Q = 0.45 * sx + 0.15 * h.Z + komfort(h, ctx);
    return { Q, qf: clamp(Q / (40 + 50 * d.ans), 0.05, 1.5) };
  }
  function attract(s, h, ctx) {
    const d = D(h.d), q = qual(h, ctx);
    if (h.closed > 0) return { A: 0, qf: q.qf };
    const weff = d.wtp * ctx.wtp[h.d] * (0.6 + 0.4 * q.qf);
    const pf = Math.max(0, 1 - h.price / (PK * weff));
    let A = Math.pow(q.qf, 1.3) * pf;
    if (has(h, 'wickel')) A *= d.wohn ? 1.18 : 1.08;
    if (has(h, 'standl')) A *= 1.15;
    if (h.slot === 0) A *= BEST.zulauf;
    if (h.reise) A *= 1.1;
    if (h.plak > 0) A *= 1.08;
    if (adActive(s, h.owner, h.d)) A *= 1.25;
    for (const e of h.effects) A *= e.mul;
    const o = s.players[h.owner];
    A *= 1 + 0.02 * (o ? o.rank : 0);
    return { A, qf: q.qf };
  }

  function simList(s, dId, list, ctx, noise) {
    const demand = D(dId).traffic * ctx.dem[dId] * noise;
    const a = list.map(h => attract(s, h, ctx));
    let sum = A0;
    a.forEach(x => { sum += x.A; });
    const out = list.map((h, i) => {
      const want = demand * a[i].A / sum, cap = TYPES[h.type].cap;
      return { want, cap, cust: Math.min(want, cap), qf: a[i].qf, A: a[i].A };
    });
    let left = 0, free = A0;
    out.forEach(o => { if (o.want > o.cap) left += o.want - o.cap; else free += o.A; });
    if (left > 0) out.forEach(o => { if (o.want <= o.cap) o.cust = Math.min(o.cap, o.cust + left * o.A / free); });
    out.forEach((o, i) => { if (list[i].bruch) o.cust *= 0.5; o.cust = Math.round(o.cust); });
    return { demand, out };
  }

  function hausRes(s, h, o, ctx) {
    const d = D(h.d), t = TYPES[h.type], cust = o.cust, qf = o.qf;
    const schwund = (h.putz < 2 && !has(h, 'automat')) ? 0.12 : 0;
    const eintritt = cust * (1 - schwund) * h.price;
    const tips = h.putz >= 2 ? cust * 0.04 * Math.min(qf, 1.3) : 0;
    const neben = has(h, 'standl') ? cust * 0.12 : 0;
    const spar = has(h, 'spar');
    const c = {
      pacht: pachtOf(h),
      putz: PUTZ[h.putz].cost,
      betrieb: t.up * (spar ? 0.6 : 1) + (has(h, 'hausm') ? AUS.hausm.weekly : 0),
      material: cust * (0.07 + (has(h, 'papier') ? 0.02 : 0)) * (spar ? 0.75 : 1)
    };
    const cost = c.pacht + c.putz + c.betrieb + c.material;
    let ans = (qf - 0.6) * Math.sqrt(cust) * d.prest * ANS_K;
    if (ans < 0) ans *= 1.5;
    else { if (has(h, 'messing')) ans *= 1.15; if (h.type === 'palais') ans *= 1.4; }
    const dirt = cust * d.dirt * ctx.dirt[h.d] * (has(h, 'duft') ? 0.85 : 1) * (has(h, 'kuebel') ? 0.8 : 1) * (has(h, 'standl') ? 1.2 : 1) / 16;
    const Send = clamp(h.S - dirt + PUTZ[h.putz].power, 0, 100);
    const Zend = clamp(h.Z - (1.5 + cust / 600) * (has(h, 'hausm') ? 0.5 : 1), 0, 100);
    return { cust, cap: t.cap, qf, eintritt, tips, neben, rev: eintritt + tips + neben, c, cost, profit: eintritt + tips + neben - cost, ans, Send, Zend, schwund };
  }

  function estimate(s, hId, mod) {
    const h0 = s.haeusl.find(x => x.id === hId);
    if (!h0) return null;
    const ctx = weekCtx(s, s.week);
    const h = mod ? Object.assign({}, h0, mod) : h0;
    const list = s.haeusl.filter(x => x.d === h0.d && x.id !== hId).concat([h]);
    const r = simList(s, h0.d, list, ctx, 1);
    return hausRes(s, h, r.out[list.length - 1], ctx);
  }
  function districtDemand(s, dId, week) {
    const ctx = weekCtx(s, week == null ? s.week : week);
    return Math.round(D(dId).traffic * ctx.dem[dId]);
  }

  /* ---------- Aktionen ---------- */
  const fail = msg => ({ ok: false, msg });
  const money = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €';
  function needCash(p, cost) { return p.cash < cost ? 'Ohne Göd ka Musi: Es fehlen ' + money(cost - p.cash) + '. Im Kassabuch borgt dir die Sparkassa was, natürlich nicht aus Nächstenliebe.' : ''; }
  function needAp(s, p) { return apLeft(s, p) <= 0 ? 'Am Amt ist für heute Schluss, die Herrschaften sind auf Mittagspause. Nächste Woche wieder, vielleicht.' : ''; }
  const typeOk = (s, p, type) => p.rank >= TYPES[type].rank;
  const buildCost = (dId, type) => Math.round(TYPES[type].cost * D(dId).bm);
  const ausCost = (h, k) => Math.round(AUS[k].cost * D(h.d).bm);
  const ausOk = (h, k) => k !== 'messing' || h.type === 'anstalt' || h.type === 'palais';
  const renoCost = h => Math.round((100 - h.Z) * TYPES[h.type].cost * D(h.d).bm * 0.0035);
  const sellValue = h => Math.round(invested(h) * 0.45);
  function umbauCost(h) {
    const i = TYPE_ORDER.indexOf(h.type);
    if (i >= TYPE_ORDER.length - 1) return null;
    return Math.round((TYPES[TYPE_ORDER[i + 1]].cost - TYPES[h.type].cost) * D(h.d).bm * 1.15);
  }
  const defaultPrice = dId => round1(D(dId).wtp * 0.7);

  function freeSlots(s, dId) { const used = s.haeusl.filter(h => h.d === dId).map(h => h.slot); return Array.from({ length: D(dId).slots }, (_, i) => i).filter(i => used.indexOf(i) < 0); }
  function migrate(s) {
    for (const d of DISTRICTS) { const list = s.haeusl.filter(h => h.d === d.id); const used = list.filter(h => h.slot != null).map(h => h.slot); let n = 0; for (const h of list) if (h.slot == null) { while (used.indexOf(n) >= 0) n++; h.slot = n; used.push(n); } }
    return s;
  }
  function build(s, pid, dId, type, slot) {
    const p = P(s, pid), d = D(dId), t = TYPES[type];
    if (!p || !p.alive || !d || !t) return fail('Das geht nicht.');
    if (!typeOk(s, p, type)) return fail('Na geh. Dafür musst du erst ' + RANKS[t.rank].name + ' werden.');
    if (s.haeusl.filter(h => h.d === dId).length >= d.slots) return fail('In ' + d.name + ' ist alles verbaut. Da geht nix mehr, Meister.');
    const cost = buildCost(dId, type);
    const e = needAp(s, p) || needCash(p, cost);
    if (e) return fail(e);
    const frei = freeSlots(s, dId);
    if (slot == null || frei.indexOf(slot) < 0) slot = frei[0];
    p.cash -= cost; p.apUsed++;
    const h = { id: s.nextId++, owner: pid, d: dId, type, slot, price: defaultPrice(dId), putz: type === 'eisen' ? 1 : 2, S: 100, Z: 100, aus: [], effects: [], closed: 0, plak: 0, reise: false, bruch: false, hit: false, last: null, age: 0 };
    s.haeusl.push(h);
    return { ok: true, h, cost, msg: t.name + ' in ' + d.name + ' aufgesperrt. ' + money(cost) + ' hingeblättert. Habe die Ehre!' };
  }
  function ausbau(s, pid, hId, k) {
    const p = P(s, pid), h = s.haeusl.find(x => x.id === hId);
    if (!h || h.owner !== pid || !AUS[k]) return fail('Das geht nicht.');
    if (has(h, k)) return fail('Das hat das Häusl schon. Doppelt hält nicht besser.');
    if (!ausOk(h, k)) return fail('Messing und Marmor gibt es erst ab der Bedürfnisanstalt.');
    if (h.aus.length >= TYPES[h.type].slots) return fail('Kein Platz mehr für Spompanadeln. Erst umbauen, dann weiterprotzen.');
    const cost = ausCost(h, k);
    const e = needAp(s, p) || needCash(p, cost);
    if (e) return fail(e);
    p.cash -= cost; p.apUsed++; h.aus.push(k);
    return { ok: true, cost, msg: AUS[k].name + ' eingebaut. ' + money(cost) + ' hingeblättert. Leiwand.' };
  }
  function umbau(s, pid, hId) {
    const p = P(s, pid), h = s.haeusl.find(x => x.id === hId);
    if (!h || h.owner !== pid) return fail('Das geht nicht.');
    const cost = umbauCost(h);
    if (cost == null) return fail('Größer als ein Palais geht nicht. Wir sind ja nicht in Versailles.');
    const nt = TYPE_ORDER[TYPE_ORDER.indexOf(h.type) + 1];
    if (!typeOk(s, p, nt)) return fail('Na geh. Dafür musst du erst ' + RANKS[TYPES[nt].rank].name + ' werden.');
    const e = needAp(s, p) || needCash(p, cost);
    if (e) return fail(e);
    p.cash -= cost; p.apUsed++; h.type = nt; h.Z = 100; h.S = Math.max(h.S, 80);
    return { ok: true, cost, msg: 'Umbau fertig, jetzt steht dort: ' + TYPES[nt].name + '. ' + money(cost) + ' hingeblättert.' };
  }
  // Grundreinigung: Die 48er rücken an und machen einmal alles blitzblank.
  const cost48 = h => Math.round(380 * D(h.d).bm / 10) * 10;
  function rufe48(s, pid, hId) {
    const p = P(s, pid), h = s.haeusl.find(x => x.id === hId);
    if (!h || h.owner !== pid) return fail('Das geht nicht.');
    if (h.rein === s.week) return fail('Die 48er waren diese Woche schon da. Öfter kommen sie nicht, auch nicht für dich.');
    if (h.S >= 95) return fail('Da blitzt eh alles. Die 48er lachen dich aus und fahren wieder.');
    const cost = cost48(h), e = needAp(s, p) || needCash(p, cost);
    if (e) return fail(e);
    p.cash -= cost; p.apUsed++; h.S = 100; h.rein = s.week;
    return { ok: true, cost, msg: 'Die 48er rücken in Orange an und kärchern alles nieder. ' + money(cost) + ' hingeblättert, dafür kannst du jetzt vom Boden essen.' };
  }
  function renovate(s, pid, hId) {
    const p = P(s, pid), h = s.haeusl.find(x => x.id === hId);
    if (!h || h.owner !== pid) return fail('Das geht nicht.');
    const cost = renoCost(h);
    if (cost <= 0) return fail('Da gibt es nichts herzurichten. Passt eh.');
    const e = needCash(p, cost);
    if (e) return fail(e);
    p.cash -= cost; h.Z = 100;
    return { ok: true, cost, msg: 'Frisch ausgemalt und abgedichtet. ' + money(cost) + ' hingeblättert. Schaut wieder was gleich.' };
  }
  function sell(s, pid, hId) {
    const p = P(s, pid), i = s.haeusl.findIndex(x => x.id === hId);
    if (i < 0 || s.haeusl[i].owner !== pid) return fail('Das geht nicht.');
    const v = sellValue(s.haeusl[i]);
    p.cash += v; s.haeusl.splice(i, 1);
    return { ok: true, msg: 'Verscherbelt. ' + money(v) + ' kommen in die Kassa. Baba und foi ned.' };
  }
  function setPrice(s, pid, hId, price) {
    const h = s.haeusl.find(x => x.id === hId);
    if (!h || h.owner !== pid) return fail('Das geht nicht.');
    h.price = clamp(round1(price), 0.1, 9.9);
    return { ok: true };
  }
  function setPutz(s, pid, hId, lvl) {
    const h = s.haeusl.find(x => x.id === hId);
    if (!h || h.owner !== pid || !PUTZ[lvl]) return fail('Das geht nicht.');
    if (lvl > TYPES[h.type].maxPutz) return fail('Im ' + TYPES[h.type].name + ' ist dafür kein Platz.');
    h.putz = lvl;
    return { ok: true };
  }
  const AD_COST = 450;
  function werbung(s, pid, dId) {
    const p = P(s, pid);
    if (!own(s, pid).some(h => h.d === dId)) return fail('Werbung ohne Häusl? Geh bitte.');
    const e = needAp(s, p) || needCash(p, AD_COST);
    if (e) return fail(e);
    p.cash -= AD_COST; p.apUsed++;
    const a = s.ads.find(x => x.owner === pid && x.d === dId);
    if (a) a.weeks = 3; else s.ads.push({ owner: pid, d: dId, weeks: 3 });
    return { ok: true, msg: 'In ' + D(dId).name + ' pickt jetzt an jeder Litfaßsäule dein Plakat. Drei Wochen lang 25 % mehr Zulauf.' };
  }
  function loan(s, pid, delta) {
    const p = P(s, pid);
    if (delta > 0) {
      const room = creditLimit(s, p) - p.debt;
      if (room <= 0) return fail('Die Sparkassa zeigt dir den Vogel: Kreditrahmen ausgeschöpft.');
      const x = Math.min(delta, room);
      p.debt += x; p.cash += x;
      return { ok: true, msg: money(x) + ' Kredit aufgenommen. Der Herr Direktor lässt schön grüßen.' };
    }
    const x = Math.min(-delta, p.debt, Math.max(0, p.cash));
    if (x <= 0) return fail('Nichts zurückzuzahlen. Passt.');
    p.debt -= x; p.cash -= x;
    return { ok: true, msg: money(x) + ' zurückgezahlt. Die Sparkassa ist fast gerührt.' };
  }
  function schmaeh(s, pid, key, targetId, rep) {
    const p = P(s, pid), def = SCHMAEH[key], h = s.haeusl.find(x => x.id === targetId);
    if (!def || !h || h.owner === pid) return fail('Das geht nicht.');
    if (key === 'abwerben' && h.putz < 2) return fail('Dort hackelt gar keine Häuslfrau.');
    const e = needAp(s, p) || needCash(p, def.cost);
    if (e) return fail(e);
    p.cash -= def.cost; p.apUsed++;
    const victim = P(s, h.owner), d = D(h.d);
    const chance = def.chance * (has(h, 'hausm') ? 0.45 : 1);
    const items = rep ? rep.items : (s.pending = s.pending || []);
    if (rng(s) < chance) {
      if (key === 'tauben') h.S = Math.max(0, h.S - 35);
      if (key === 'verstopfen') h.Z = Math.max(0, h.Z - 35);
      if (key === 'grantler') h.effects.push({ k: key, mul: 0.7, weeks: 1 });
      if (key === 'abwerben') h.putz = 0;
      if (key === 'geruecht') { h.effects.push({ k: key, mul: 0.75, weeks: 3 }); victim.ans -= 6; }
      if (key === 'baustelle') h.effects.push({ k: key, mul: 0.4, weeks: 2 });
      h.hit = true;
      items.push({ cat: 'geruecht', who: [h.owner], text: def.news.replace('{v}', victim.short).replace('{b}', d.name) });
      return { ok: true, success: true, msg: 'Der Schmäh rennt: ' + def.name + ' in ' + d.name + '. Die schauen jetzt blöd aus der Wäsch.' };
    }
    if (rng(s) < 0.5) {
      const strafe = def.cost * 2;
      p.cash -= strafe; p.ans -= 8;
      items.push({ cat: 'geruecht', who: [pid, h.owner], text: p.short + ' wurde in ' + d.name + ' beim Schmähführen erwischt. Es setzt Strafe, Spott und einen Tritt in den Hintern.' });
      return { ok: true, success: false, caught: true, msg: 'Na servas, erwischt! ' + money(strafe) + ' Strafe und 8 Ansehen sind beim Teufel.' };
    }
    return { ok: true, success: false, msg: 'In die Hose gegangen. Aber gesehen hat es keiner, also war nix.' };
  }

  /* ---------- Computergegner ---------- */
  function tune(s, h, ctx, fine) {
    const d = D(h.d);
    const others = s.haeusl.filter(x => x.d === h.d && x.id !== h.id);
    const maxP = d.wtp * ctx.wtp[h.d] * 2.6;
    const step = fine ? 0.1 : Math.max(0.1, round1(maxP / 9));
    let best = null;
    for (let putz = 0; putz <= TYPES[h.type].maxPutz; putz++) {
      for (let pr = 0.3; pr <= maxP + 1e-9; pr += step) {
        const hh = Object.assign({}, h, { price: round1(pr), putz });
        const list = others.concat([hh]);
        const r = simList(s, h.d, list, ctx, 1);
        const res = hausRes(s, hh, r.out[list.length - 1], ctx);
        const val = res.profit + 100 * res.ans - Math.max(0, 75 - res.Send) * 8;
        if (!best || val > best.val) best = { price: hh.price, putz, val, res };
      }
    }
    return best;
  }
  function valueOf(s, h, ctx, mod) {
    const others = s.haeusl.filter(x => x.d === h.d && x.id !== h.id);
    let best = -1e9;
    for (let k = 0; k < 4; k++) {
      const hh = Object.assign({}, h, mod, { price: round1(h.price + k * 0.1) });
      const list = others.concat([hh]);
      const r = simList(s, h.d, list, ctx, 1);
      const res = hausRes(s, hh, r.out[list.length - 1], ctx);
      best = Math.max(best, res.profit + 100 * res.ans);
      if (!mod) break;
    }
    return best;
  }

  function aiTurn(s, p, rep) {
    const ctx = weekCtx(s, s.week), dif = DIFF[s.difficulty], per = PERSONAS[p.persona] || PERSONAS.strizzi;
    const left = s.length - s.week + 1, H = Math.min(left - 1, 26);
    const mine = () => own(s, p.id);
    const fixed = () => mine().reduce((a, h) => a + pachtOf(h) + PUTZ[h.putz].cost + TYPES[h.type].up, 0);
    const reserve = () => Math.max(800, fixed() * 1.2);
    const budget = () => p.cash - reserve() + Math.max(0, creditLimit(s, p) * 0.7 - p.debt);
    const pay = cost => {
      if (p.cash < cost) loan(s, p.id, Math.ceil((cost - p.cash) / 1000) * 1000);
      return p.cash >= cost;
    };
    const noise = () => 1 + (rng(s) - 0.5) * dif.noise;
    const retune = () => {
      for (const h of mine()) {
        const t = tune(s, h, ctx, true);
        h.price = clamp(round1(t.price * per.price * (1 + (rng(s) - 0.5) * dif.perr)), 0.1, 9.9);
        h.putz = t.putz;
      }
    };

    for (const h of mine()) {
      if (h.Z < 55) { const c = renoCost(h); if (c <= budget() && pay(c)) renovate(s, p.id, h.id); }
    }
    retune();

    for (const h of mine()) {
      const droht = s.amt && s.amt.week === s.week && s.amt.d === h.d;
      if (h.closed <= 0 && h.rein !== s.week && (droht ? h.S < 45 : h.S < 22) && apLeft(s, p) + dif.ap > 0) { const c = cost48(h); if (c <= budget() && pay(c)) rufe48(s, p.id, h.id); }
    }
    let ap = apLeft(s, p) + dif.ap, guard = 0, didSchmaeh = false;
    while (ap > 0 && guard++ < 8) {
      const opts = [];
      if (H > 3) {
        for (const d of DISTRICTS) {
          const inD = s.haeusl.filter(h => h.d === d.id);
          if (inD.length >= d.slots || inD.filter(h => h.owner === p.id).length >= 2) continue;
          TYPE_ORDER.forEach((type, ti) => {
            if (!typeOk(s, p, type)) return;
            const cost = buildCost(d.id, type);
            if (cost > budget()) return;
            const hyp = { id: -1, owner: p.id, d: d.id, type, price: 1, putz: 1, S: 88, Z: 88, aus: [], effects: [], closed: 0, plak: 0 };
            const t = tune(s, hyp, ctx, false);
            const gain = t.val * H * 0.75 - cost * 0.5;
            if (gain > 0) opts.push({ kind: 'build', d: d.id, type, cost, score: gain * per.pref(d, ti) * noise() });
          });
        }
        for (const h of mine()) {
          const base = valueOf(s, h, ctx, null);
          if (h.aus.length < TYPES[h.type].slots) {
            for (const k of AUS_KEYS) {
              if (has(h, k) || !ausOk(h, k)) continue;
              const cost = ausCost(h, k);
              if (cost > budget()) continue;
              const dv = k === 'hausm' ? (h.hit ? 260 : 20) - AUS.hausm.weekly : valueOf(s, h, ctx, { aus: h.aus.concat([k]) }) - base;
              const gain = dv * H * 0.8 - cost * 0.5;
              if (gain > 0) opts.push({ kind: 'aus', h: h.id, k, cost, score: gain * per.aus * noise() });
            }
          }
          const ti = TYPE_ORDER.indexOf(h.type);
          if (ti < 3 && typeOk(s, p, TYPE_ORDER[ti + 1])) {
            const cost = umbauCost(h);
            if (cost <= budget()) {
              const t = tune(s, Object.assign({}, h, { type: TYPE_ORDER[ti + 1], Z: 100 }), ctx, false);
              const gain = (t.val - base) * H * 0.8 - cost * 0.5;
              if (gain > 0) opts.push({ kind: 'umbau', h: h.id, cost, score: gain * (p.persona === 'protz' ? 1.15 : 1) * noise() });
            }
          }
        }
      }
      const seen = {};
      for (const h of mine()) {
        if (seen[h.d] || adActive(s, p.id, h.d) || AD_COST > budget()) continue;
        seen[h.d] = 1;
        const group = mine().filter(x => x.d === h.d);
        const before = group.reduce((a, x) => a + valueOf(s, x, ctx, null), 0);
        s.ads.push({ owner: p.id, d: h.d, weeks: 1, tmp: 1 });
        const after = group.reduce((a, x) => a + valueOf(s, x, ctx, null), 0);
        s.ads = s.ads.filter(a => !a.tmp);
        const gain = (after - before) * Math.min(2.4, left) - AD_COST;
        if (gain > 0) opts.push({ kind: 'ad', d: h.d, cost: AD_COST, score: gain * noise() });
      }
      if (!didSchmaeh && mine().length && rng(s) < per.schmaeh * dif.schmaeh) {
        const myD = mine().map(h => h.d);
        let cand = s.haeusl.filter(h => h.owner !== p.id && myD.indexOf(h.d) >= 0);
        if (!cand.length) cand = s.haeusl.filter(h => h.owner !== p.id);
        if (cand.length) {
          cand.sort((a, b) => ((b.last ? b.last.cust : 0) - (a.last ? a.last.cust : 0)));
          const target = cand[0];
          const keys = SCHMAEH_KEYS.filter(k => SCHMAEH[k].cost <= p.cash - reserve() && (k !== 'abwerben' || target.putz >= 2));
          if (keys.length) opts.push({ kind: 'schmaeh', key: pick(s, keys), target: target.id, cost: 0, score: 1e12 });
        }
        didSchmaeh = true;
      }
      if (!opts.length) break;
      opts.sort((a, b) => b.score - a.score);
      const o = opts[0];
      if (o.cost && !pay(o.cost)) break;
      let r;
      if (o.kind === 'build') {
        r = build(s, p.id, o.d, o.type);
        if (r.ok) {
          const t = tune(s, r.h, ctx, true);
          r.h.price = t.price; r.h.putz = t.putz;
          rep.items.push({ cat: 'bezirk', who: [p.id], text: p.short + ' stellt in ' + D(o.d).name + (o.type === 'anstalt' ? ' eine ' : ' ein ') + TYPES[o.type].name + ' hin.' + ['', ' Na bumm.', ' Die Nachbarn sind begeistert, sagen sie.', ' Wer es braucht.'][r.h.id % 4] });
        }
      } else if (o.kind === 'aus') r = ausbau(s, p.id, o.h, o.k);
      else if (o.kind === 'umbau') {
        r = umbau(s, p.id, o.h);
        if (r.ok) { const h = s.haeusl.find(x => x.id === o.h); rep.items.push({ cat: 'bezirk', who: [p.id], text: p.short + ' baut in ' + D(h.d).name + ' groß um: Dort steht jetzt ' + (h.type === 'anstalt' ? 'eine ' : 'ein ') + TYPES[h.type].name + '.' }); }
      } else if (o.kind === 'ad') r = werbung(s, p.id, o.d);
      else if (o.kind === 'schmaeh') r = schmaeh(s, p.id, o.key, o.target, rep);
      if (!r || !r.ok) break;
      ap--;
    }
    retune();
    const spare = p.cash - reserve() - 1500;
    if (p.debt > 0 && spare >= 1000) loan(s, p.id, -Math.floor(spare / 1000) * 1000);
  }

  /* ---------- Wochenabschluss ---------- */
  function endWeek(s) {
    if (s.over) return s;
    const week = s.week, ctx = weekCtx(s, week);
    const rep = { week, items: s.pending || [], fin: {} };
    s.pending = [];
    s.players.forEach(p => {
      rep.fin[p.id] = { eintritt: 0, tips: 0, neben: 0, pacht: 0, putz: 0, betrieb: 0, material: 0, zinsen: 0, sonst: 0, bonus: 0, cust: 0, ans: 0, ans0: p.ans, pts0: points(s, p) };
    });

    const ais = s.players.filter(p => p.alive && !p.human);
    for (let i = ais.length - 1; i > 0; i--) { const j = Math.floor(rng(s) * (i + 1)); const t = ais[i]; ais[i] = ais[j]; ais[j] = t; }
    if (s.proxyFirst) ais.sort((a, b) => (a.id === 0 ? -1 : 0) - (b.id === 0 ? -1 : 0));
    for (const p of ais) aiTurn(s, p, rep);

    // Rohrbrüche
    for (const h of s.haeusl) {
      h.bruch = false;
      const chance = h.Z < 50 ? (50 - h.Z) / 150 : 0.006;
      if (h.closed <= 0 && rng(s) < chance) {
        h.bruch = true;
        const bill = Math.round(500 * D(h.d).bm);
        P(s, h.owner).cash -= bill; rep.fin[h.owner].sonst += bill;
        h.Z = Math.max(0, h.Z - 10);
        rep.items.push({ cat: 'bezirk', who: [h.owner], text: 'Rohrbruch im Häusl von ' + P(s, h.owner).short + ' in ' + D(h.d).name + '. Die Scheiße steht knöcheltief, und der Installateur kommt wie immer erst am Donnerstag.' });
      }
    }

    // Betrieb
    for (const d of DISTRICTS) {
      const list = s.haeusl.filter(h => h.d === d.id);
      if (!list.length) continue;
      const r = simList(s, d.id, list, ctx, 0.92 + rng(s) * 0.16);
      list.forEach((h, i) => {
        const res = hausRes(s, h, r.out[i], ctx), p = P(s, h.owner), f = rep.fin[h.owner];
        p.cash += res.profit; p.ans += res.ans;
        f.eintritt += res.eintritt; f.tips += res.tips; f.neben += res.neben;
        f.pacht += res.c.pacht; f.putz += res.c.putz; f.betrieb += res.c.betrieb; f.material += res.c.material;
        f.cust += res.cust; f.ans += res.ans;
        h.S = res.Send; h.Z = res.Zend; h.age++;
        h.last = { cust: res.cust, rev: Math.round(res.rev), profit: Math.round(res.profit), ans: res.ans, qf: res.qf, week };
        h.bruch = false;
      });
    }

    // Ablaufende Effekte
    for (const h of s.haeusl) {
      h.effects.forEach(e => { e.weeks--; });
      h.effects = h.effects.filter(e => e.weeks > 0);
      if (h.closed > 0) h.closed--;
      if (h.plak > 0) h.plak--;
    }
    s.ads.forEach(a => { a.weeks--; });
    s.ads = s.ads.filter(a => a.weeks > 0);

    // Kontrolle der MA 48: Schwerpunkt im angekündigten Bezirk, dazu Stichproben
    if (s.haeusl.length) {
      const pruefe = h => {
        const p = P(s, h.owner), d = D(h.d);
        h.insp = week; h.inspRes = 'ok';
        if (h.S >= 75 && h.Z >= 60) {
          if (h.plak <= 0) {
            p.ans += 12; h.plak = 6; h.inspRes = 'gold';
            rep.items.push({ cat: 'amt', who: [h.owner], text: 'Die MA 48 schnüffelt im Häusl von ' + p.short + ' in ' + d.name + ' herum, findet zu ihrem Leidwesen nichts und rückt den Goldenen Häuslschlüssel heraus.' });
          }
        } else if (h.S < 20) {
          p.cash -= 800; p.ans -= 14; h.closed = 1; h.inspRes = 'zu'; rep.fin[h.owner].sonst += 800;
          rep.items.push({ cat: 'amt', who: [h.owner], text: 'Die MA 48 sperrt das Häusl von ' + p.short + ' in ' + d.name + ' für eine Woche zu. „Ein Saustall, bitte schön“, steht im Bescheid.' });
        } else if (h.S < 40) {
          p.cash -= 800; p.ans -= 10; h.inspRes = 'strafe'; rep.fin[h.owner].sonst += 800;
          rep.items.push({ cat: 'amt', who: [h.owner], text: 'Der MA 48 graust es in ' + d.name + ': 800 € Strafe für ' + p.short + '. Einspruch zwecklos, Stempel drauf.' });
        }
      };
      const schwer = s.amt && s.amt.week === week ? s.haeusl.filter(h => h.d === s.amt.d) : [];
      schwer.forEach(pruefe);
      const n = (schwer.length ? 0 : 1) + (s.haeusl.length > 8 ? 1 : 0) + (s.haeusl.length > 20 ? 1 : 0);
      const pool = s.haeusl.filter(h => schwer.indexOf(h) < 0);
      for (let i = 0; i < n && pool.length; i++) pruefe(pool.splice(Math.floor(rng(s) * pool.length), 1)[0]);
    }
    // Die MA 48 kündigt an, wo sie nächste Woche jedes Häusl beschnüffelt
    s.amt = null;
    if (week < s.length) {
      const mit = DISTRICTS.filter(d => s.haeusl.some(h => h.d === d.id));
      if (mit.length) {
        const d = mit[Math.floor(rng(s) * mit.length)];
        s.amt = { d: d.id, week: week + 1 };
        rep.items.unshift({ cat: 'amt', who: s.haeusl.filter(h => h.d === d.id).map(h => h.owner), text: 'Die MA 48 kündigt eine Schwerpunktkontrolle an: Kommende Woche wird in ' + d.name + ' jedes Häusl beschnüffelt. Wer vorher nicht putzt, zahlt.' });
      }
    }

    // Glücksfälle und Ärgernisse
    for (const h of s.haeusl) {
      const p = P(s, h.owner), d = D(h.d), q = qual(h, ctx).qf;
      if (!has(h, 'hausm') && rng(s) < 0.03) h.Z = Math.max(0, h.Z - 12);
      if (h.type !== 'eisen' && q > 0.9 && rng(s) < 0.012) {
        p.cash += 1500; rep.fin[h.owner].bonus += 1500;
        rep.items.push({ cat: 'bezirk', who: [h.owner], text: 'Ein Fernsehkrimi dreht in ' + d.name + ' eine Leichenszene im Häusl von ' + p.short + '. Die Gage stinkt nicht.' });
      }
      if (d.tourist && !h.reise && q > 1.15 && rng(s) < 0.05) {
        h.reise = true; p.ans += 15;
        rep.items.push({ cat: 'bezirk', who: [h.owner], text: 'Ein Reiseführer erklärt das Häusl von ' + p.short + ' in ' + d.name + ' zur Sehenswürdigkeit. Die Touristen fotografieren die Schüssel.' });
      }
    }

    // Zinsen, Überziehung, Konkurs
    for (const p of s.players) {
      if (!p.alive) continue;
      const z = p.debt * 0.01;
      p.cash -= z; rep.fin[p.id].zinsen += z;
      if (p.cash < 0) {
        const room = creditLimit(s, p) - p.debt;
        const need = Math.min(room, Math.ceil(-p.cash / 500) * 500);
        if (need > 0) { p.debt += need; p.cash += need; }
      }
      let guard = 0;
      while (p.cash < 0 && guard++ < 40) {
        const list = own(s, p.id);
        if (!list.length) break;
        list.sort((a, b) => (a.last ? a.last.profit : 0) - (b.last ? b.last.profit : 0));
        const h = list[0];
        p.cash += Math.round(invested(h) * 0.35);
        s.haeusl.splice(s.haeusl.indexOf(h), 1);
        rep.items.push({ cat: 'wirtschaft', who: [p.id], text: p.short + ' muss das Häusl in ' + D(h.d).name + ' um einen Schas verscherbeln.' });
      }
      if (p.cash < 0) {
        p.alive = false;
        rep.items.push({ cat: 'wirtschaft', who: [p.id], text: p.short + ' ist pleite und kann scheißen gehen. Der Masseverwalter sperrt zu. Baba.' });
      }
    }

    s.players.forEach(p => {
      const old = p.rank;
      p.rank = rankIdx(s, p);
      if (p.alive && p.rank > old) rep.items.push({ cat: 'wirtschaft', who: [p.id], text: p.short + ' darf sich ab sofort ' + RANKS[p.rank].name + ' schimpfen. Gratuliere, gschamster Diener.' });
      p.hist.push(points(s, p));
      p.apUsed = 0;
      const f = rep.fin[p.id];
      f.ein = f.eintritt + f.tips + f.neben + f.bonus;
      f.aus = f.pacht + f.putz + f.betrieb + f.material + f.zinsen + f.sonst;
      f.gewinn = f.ein - f.aus;
      f.pts = points(s, p);
      p.last = f;
    });

    s.week++;
    const human = s.players.find(p => p.human);
    if (human && !human.alive) { s.over = true; s.endReason = 'konkurs'; }
    else if (s.week > s.length) { s.over = true; s.endReason = 'ende'; }
    if (s.over) {
      const alive = s.players.filter(p => p.alive);
      alive.sort((a, b) => points(s, b) - points(s, a));
      s.winner = alive.length ? alive[0].id : null;
    }
    s.paper = makePaper(s, rep);
    return s;
  }

  function ranking(s) {
    return s.players.map(p => ({ id: p.id, name: p.name, short: p.short, human: p.human, alive: p.alive, pts: points(s, p), ans: Math.round(p.ans), net: Math.round(netWorth(s, p)), n: own(s, p.id).length, rank: p.rank }))
      .sort((a, b) => (b.alive - a.alive) || (b.pts - a.pts));
  }

  function evLine(e) {
    const def = e.def, all = e.d.length >= 23;
    const where = all ? 'ganz Wien' : e.d.map(id => id + '. ' + D(id).name).join(', ');
    const fx = [];
    if (def.dem >= 2) fx.push('die Hölle los');
    else if (def.dem >= 1.3) fx.push('viel los');
    else if (def.dem > 1) fx.push('etwas mehr los');
    else if (def.dem < 1) fx.push('tote Hose');
    if (def.wtp > 1) fx.push('das Geld sitzt locker');
    if (def.dirt > 1) fx.push('eine Mordssauerei');
    return { title: def.t, where, fx: fx.join(', '), d: e.d, all };
  }

  function makePaper(s, rep) {
    const week = Math.min(s.week, s.length), ctx = weekCtx(s, s.week), next = weekCtx(s, s.week + 1);
    let headline, lead;
    if (s.over) {
      const w = s.winner != null ? P(s, s.winner) : null;
      headline = w ? (w.human ? 'Wien hat einen neuen Häuslkaiser' : w.short + ' trägt die Krone') : 'Das Jahr ist um';
      lead = w ? 'Nach ' + s.length + ' Wochen steht fest, wer in dieser Stadt das große Geschäft macht: ' + w.name + '. Der Rest kann scheißen gehen.' : '';
    } else if (ctx.evs.length) {
      const e = ctx.evs[0];
      headline = e.def.t;
      lead = e.def.lead.replace('{d}', e.d.length === 1 ? D(e.d[0]).name : 'Wien');
    } else if (s.week === 1) {
      headline = 'Wiens Scheißhäuser werden neu verteilt';
      lead = 'Die MA 48 schreibt die Standplätze der Stadt neu aus. Wer baut, wer putzt, wer wird Häuslkaiser, und wer kann baden gehen? Schau ma mal, dann seh ma schon.';
    } else {
      const f = FILLER[s.week % FILLER.length];
      headline = f[0]; lead = f[1];
    }
    return {
      week, total: s.length, season: SEASONS[ctx.season], over: s.over, headline, lead,
      now: s.over ? [] : ctx.evs.map(evLine),
      soon: s.over ? [] : next.evs.map(evLine),
      seasonChange: !s.over && s.week > 1 && seasonOf(s, s.week) !== seasonOf(s, s.week - 1),
      items: rep ? rep.items.slice(0, 14) : [],
      repWeek: rep ? rep.week : null,
      ranking: ranking(s)
    };
  }

  return {
    SEASONS, PROFILES, DISTRICTS, D, TYPES, TYPE_ORDER, PUTZ, AUS, AUS_KEYS, SCHMAEH, SCHMAEH_KEYS, RANKS, PERSONAS, DIFF, AD_COST,
    newGame, endWeek, migrate, freeSlots, BEST, weekCtx, seasonOf, estimate, districtDemand, qual, komfort,
    build, ausbau, umbau, renovate, rufe48, cost48, sell, setPrice, setPutz, werbung, loan, schmaeh,
    buildCost, ausCost, ausOk, renoCost, sellValue, umbauCost, typeOk, defaultPrice,
    pachtOf, points, netWorth, assets, creditLimit, apMax, apLeft, adActive, invested, own, ranking, has, aiTurn, rankIdx
  };
})();
if (typeof module !== 'undefined') module.exports = HK;
