'use strict';
/* Notizen im Hauptmenü: Patchnotes, eigene Statistik und die Stärke der Champions aus Computerpartien */
(function () {
const PATCH = [
  ['1.35','02.01.2027',['Neuer Champion in Nebelsteg: Lumi, die Laternenhexe. Q schlägt mit dem Fischbesen, W schickt drei Irrlichter, E reitet auf dem Besen, R lässt den Fisch riesig aus dem Boden schießen.','Stegnebel ist komplett neu: ein Arenakampf der Magier für 2 bis 8 Spieler. Stoß die anderen in die Lava, die Arena wird immer kleiner.','18 Zauber in fünf Arten, jeder mit vier Stufen. Zwischen den fünf Runden kaufst und verbesserst du sie mit Gold.','Jeder gegen jeden oder zwei Teams, online mit Raum-Code. Freie Plätze füllt der Computer.','Drei Arenen: Glutkessel, Moorlichtung und Totenacker.']],
['1.34','01.01.2027',['Stegnebel: Autoattacks wie in Nebelsteg. Rechtsklick auf den Gegner greift an, A ist der Angriffslauf, S stoppt, C zeigt die Reichweite.','Die Karte ist gut anderthalbmal so breit. Ein Pfeil am Rand zeigt, wo der Gegner ist.','Bei W und R kannst du weiterlaufen.','Zwei Beschwörerzauber auf D und F, im Startmenü wählbar: Blitzsprung, Heilung, Brand, Schild, Eile und Schwäche.','Mehr Leben, und der Nebel kommt erst nach 45 Sekunden.']],
['1.33','01.01.2027',['Stegnebel: 1 gegen 1, Hexe gegen Hexe. Online mit Raum-Code gegen Freunde oder gegen den Computer in zwei Stufen. Wer zuerst drei Runden gewinnt, siegt.','Nach 35 Sekunden zieht der Nebel zu. Wer draußen steht, verliert Leben.','Q ist jetzt ein Schlag mit dem Grätenfisch. Trifft der Kopf, gibt es mehr Schaden und der Gegner wird langsamer.','W: Die Hexe hebt die Laterne hoch, daraus kommen die drei Irrlichter.','R: Der Fisch vom Besen taucht ab, schießt riesig aus dem Boden und kehrt danach zu ihr zurück.']],
['1.32','01.01.2027',['Stegnebel: Die Laternenhexe aus Weg 2 ist gesetzt, Weg 1 ist entfernt.','Neues Gesicht mit fünf Mienen: Sie blinzelt, schreit beim Zaubern, lacht beim Besenritt und verzieht das Gesicht bei Treffern.','Die Laterne pendelt frei am Stab, der Grätenschädel klappert mit dem Kiefer.','Q schwingt den Stab jetzt in einem echten Bogen um den Körper.','Umhang, Kapuze und Haare sauber überarbeitet: Flicken mit Naht, Glanz im Haar, keine weißen Flecken mehr.']],
['1.31', '01.01.2027', ['Neu im Hauptmenü: Stegnebel, unser zweites Spiel. Erster Stand ist eine Testarena mit einem Champion, der Laternenhexe.', 'Die Hexe gibt es in zwei Bauweisen zum Vergleichen, umschalten mit Tab.']],
  ['1.30', '31.12.2026', ['Alle 14 Champions überarbeitet: Jeder hat eine neue Mechanik und neue Werte. Die Texte im Spiel sind angepasst.', 'Brakk: Kettengriff macht Erschütterung sofort bereit, im Steinpanzer schleudert sie hoch.', 'Fenna: Böensprung lädt den Vierten Pfeil, Q-Treffer verkürzen Böensprung.', 'Ignara: Flammensäule trifft brennende Champions härter und verlangsamt sie.', 'Nox: Angriffe in den Rücken treffen härter, Kills setzen Schattenschritt zurück.', 'Pip: Raketentreffer machen Geschütze schneller. Geschütze greifen Champions nicht mehr von allein aus der Ferne an.', 'Borrik: Nachschlag heilt mit Kampfhitze, Schmiedesturm füllt die Hitze sofort.', 'Arik: Die Windhose gibt Gleitflug auf Getroffene wieder frei.', 'Fynn: Trifft das Zeitrad auf dem Rückweg, lädt Phasensprung schneller. Die Zeitblase kommt früher.', 'Korro: Mit voller Hartschale heilt jede Fähigkeit, Scherenwurf verkürzt Brandungswelle.', 'Nyra: Mondstrahl trifft am äußeren Ende am stärksten.', 'Zita: Sechs herausgerissene Stacheln halten Champions fest.', 'Morr: Leerenklinge verkürzt Rissschritt, Kills setzen ihn zurück.', 'Rasko: Funkenstoß markiert, der nächste Glutschuss trifft härter und bringt mehr Glut.', 'Bjarne: Was Dickes Fell schluckt, steckt im nächsten Bärensprint-Schlag.']],
  ['1.29', '30.12.2026', ['Die dunklen Konturen um die Champions sind weg.', 'Unten steht immer der empfohlene Gegenstand, ein Klick kauft ihn.', 'Reicht das Gold nicht für einen ganzen Gegenstand, kauft der Klick die Teile.', 'Betäubung, Stille, Festhalten, Verlangsamung und Co. stehen mit Restzeit über dem Kopf.']],
  ['1.28', '30.12.2026', ['Fähigkeiten mit Vorbereitungszeit zeigen jetzt an, wohin sie gehen (auch die der Gegner).', 'Geschosse mit hellem Kern und farbigem Glow, Ring beim Treffer, Flächen füllen sich sichtbar bis zum Einschlag.', 'Champions mit dunkler Kontur, eigenen Proportionen und leichtem Wippen im Stand.']],
  ['1.27', '29.12.2026', ['Mehr Wucht: Angriffe schnellen mit easeOutCubic vor, Klingen ziehen einen Schweif, Funken bei Treffern.', 'Dashes strecken und stauchen den Champion.', 'Beim Champion-Kill steht das Bild 70 ms und wackelt (Wackeln in den Einstellungen abschaltbar).', 'Champions und Minions drehen sich weicher.']],
  ['1.26', '25.12.2026', ['Strg + 3: Dein Champion tanzt. Die anderen im Match sehen es auch.']],
  ['1.24', '24.12.2026', ['Turniere heißen jetzt Ranked, Ranked Best of 3 und Ranked Best of 5, die Punkte RP.', 'Gegen Computergegner wird dein Bot-Rang angezeigt.', 'Im Ranked spielen Computergegner immer auf Schwer.', 'Behoben: Pips Mini-Geschütz sieht wieder wie ein Geschütz aus und nicht wie ein Minion.', 'Alle Skins außer Standard schaltest du über Ränge frei: Frost (Bot-Rang Tüftler), Schatten (Ranked-Rang Tau), Gold (Bot-Rang Schraubenbrecher).']],
  ['1.23', '24.12.2026', ['Bot-Rang: Punkte für Siege gegen schwere Computergegner, mit eigener Rangliste.', 'Erste Skins für alle Champions: Frost, Schatten und Gold (ab 100 Bot-Punkten).', 'Freundesliste: Freundescode, online oder offline, Profile und direkt dem Raum beitreten.']],
  ['1.22', '23.12.2026', ['Klick auf deinen Rang zeigt alle Ränge und wo du stehst.', 'Verlorene Turniere gegen Menschen kosten jetzt Punkte. Unter 0 bist du in der Elohell.', 'Turniere jetzt auch als Bo1 und Bo3.', 'Nox: Der Schattendolch macht Flächenschaden.']],
  ['1.21', '23.12.2026', ['Abklingzeiten laufen weiter, während du tot bist.', 'Heilpunkte am Boden: seltener (alle 75 statt 45 Sekunden, erstmals nach 40) und rund ein Drittel schwächer.', 'Heilung (F) heilt rund 30 % weniger.', 'Balance: Korro und Bjarne etwas schwächer, Fynn, Rasko, Fenna, Arik und Nyra etwas stärker, Brakk leicht angepasst.', 'Minions, die dein nächster Angriff tötet, haben eine goldene Lebensleiste.', 'Todesrückblick wie in League: jeder Angriff, jede Fähigkeit und jedes Item mit Schaden, getrennt nach körperlich und Magie, dazu die übrigen benutzten Fähigkeiten.', 'In der Übersicht steht jetzt K/D/A.', 'Killanzeige oben rechts.', 'Heilpunkte aus Stein, passend zum Boden.', 'Die Auflösung erholt sich wieder, wenn das Spiel flüssig läuft.']],
  ['1.18', '23.12.2026', ['Neuer Turm: Sandstein und Bronze, Kristall in Teamfarbe, ohne Schlagschatten.']],
  ['1.17.1', '23.12.2026', ['Schlichtere Lebensleiste über den Türmen.']],
  ['1.17', '23.12.2026', ['Spielende: Balkendiagramm zum Schaden an Champions, mit Anteil in Prozent.']],
  ['1.16', '23.12.2026', ['Neue Türme aus Stein und Bronze, passend zum Boden, ohne Schlagschatten.', 'Champions heben sich mit hellem Rand und Bodenschatten ab.', 'Wärmeres Licht mit ziehenden Lichtflecken.', '2 gegen 2: Das Team-Ziel liegt jetzt bei 120 Minions.']],
  ['1.15', '23.12.2026', ['Schnelle Regel, 1 gegen 1: Das Minion-Ziel liegt jetzt bei 60 statt 100.', 'Online spielen nur gleiche Versionen zusammen, also beide einmal neu starten.']],
  ['1.14.2', '23.12.2026', ['Der grüne Ring um die Heilkräuter ist weg.']],
  ['1.14.1', '23.12.2026', ['Statistik getrennt nach Partien gegen echte Menschen und gegen den Computer.']],
  ['1.14', '23.12.2026', ['Neu: Notizen oben rechts im Hauptmenü mit Patchnotes und Statistiken.']],
  ['1.13.2', '23.12.2026', ['Behoben: Die Rang-Karte lag über „Partie starten“ und der Schwierigkeitswahl.']],
  ['1.13', '23.12.2026', ['Das Spiel aktualisiert sich beim Start selbst.', 'Team-Chat (Enter) und All-Chat (Umschalt+Enter).', 'Turniermodus Best of 5 ohne Champion-Wiederholung.', 'Turnierpunkte und sechs Ränge.', 'Neue Markierungskreise und Fähigkeits-Sounds.', 'Nyra: Schlaf endet nur durch Champion-Schaden, W geht auch auf Gegner.', 'Nox: Q größer und verlangsamt stärker.', 'Morr: kleiner Magieschild als Passive, E mit langer Abklingzeit.', 'Rasko: E verstärkt 10 Sekunden lang die Q.', 'Korro gestärkt.']],
  ['1.12', '23.12.2026', ['Waffen liegen jetzt richtig in der Hand.']],
  ['1.11', '23.12.2026', ['Neue Animationen für Champions und Minions.', 'Neue Karte mit gemaltem Boden, Büschen und mehr Natur.']],
];
const $ = id => document.getElementById(id);
const load = () => { try { return JSON.parse(localStorage.getItem('stats')) || {}; } catch (e) { return {}; } };
/* Nach jeder Partie: was habe ich selbst gespielt, und wie schlugen sich alle Champions in meinen Partien.
   human: mindestens ein echter Mensch war im gegnerischen Team */
function record(picks, me, winner, U, tm, human) {
  const s = load(); s.me = s.me || {}; s.all = s.all || {};
  picks.forEach((c, i) => { const n = Sim.CH[c].n, won = tm(i) === winner ? 1 : 0, a = s.all[n] = s.all[n] || [0, 0]; a[0]++; a[1] += won;
    if (i === me) { const m = s.me[n] = s.me[n] || [0, 0, 0, 0, 0]; m[0]++; m[1] += won; m[2] += U[i].k; m[3] += U[i].d; m[4] += U[i].as;
      const k = human ? 'vh' : 'vb', t = s[k] = s[k] || [0, 0]; t[0]++; t[1] += won; const v = s[k + 'c'] = s[k + 'c'] || {}, x = v[n] = v[n] || [0, 0]; x[0]++; x[1] += won; } });
  try { localStorage.setItem('stats', JSON.stringify(s)); } catch (e) { }
}
const wl = t => t && t[0] ? `${t[1]} S : ${t[0] - t[1]} N (${Math.round(t[1] / t[0] * 100)} %)` : '–';
const pct = (w, g) => Math.round(w / g * 100) + ' %', idx = n => Sim.CH.findIndex(c => c.n === n);
const table = (head, rows) => `<table class="nt"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</table>`;
function stats() {
  const s = load(), me = Object.entries(s.me || {}).sort((a, b) => b[1][0] - a[1][0]), all = Object.entries(s.all || {}).sort((a, b) => b[1][1] / b[1][0] - a[1][1] / a[1][0] || b[1][0] - a[1][0]);
  const T = window.TIERS;
  let h = '<h3>Siege und Niederlagen</h3>' + table(['Gegner', 'Bilanz'], [['Echte Menschen', wl(s.vh)], ['Computer', wl(s.vb)]]) + '<h3>Deine Champions</h3>';
  h += me.length ? table(['Champion', 'Gegen Menschen', 'Gegen Computer', 'Kills / Tode / Vorlagen'], me.map(([n, m]) => [n, wl((s.vhc || {})[n]), wl((s.vbc || {})[n]), [m[2], m[3], m[4]].map(v => (v / m[0]).toFixed(1).replace('.', ',')).join(' / ')])) : '<p>Noch keine Partie beendet. Nach deiner ersten steht sie hier.</p>';
  if (all.length) h += '<h3>Alle Champions in deinen Partien</h3>' + table(['Champion', 'Gespielt', 'Gewonnen'], all.map(([n, a]) => [n, a[0], pct(a[1], a[0])]));
  if (T) h += `<h3>Gerade stark: Computertest</h3><p>${T.games} Duelle, Computer gegen Computer auf Schwer (${T.date}, 1 gegen 1, Nexus). Der Computer spielt anders als ihr, nimm das nur als grobe Richtung.</p>` + table(['Platz', 'Champion', 'Siegquote'], T.rows.map((r, i) => [i + 1, r[0], r[1] + ' %']));
  return h;
}
const patch = () => PATCH.map(([v, d, l]) => `<h3>Version ${v} <small>${d}</small></h3><ul>${l.map(t => `<li>${t}</li>`).join('')}</ul>`).join('');
let tab = 0;
function draw() { $('n-body').innerHTML = tab ? stats() : patch(); $('n-body').scrollTop = 0; document.querySelectorAll('#n-tabs button').forEach((b, i) => b.setAttribute('aria-pressed', i === tab)); }
const seen = () => { try { return localStorage.getItem('seenNotes'); } catch (e) { return null; } };
$('b-notes').classList.toggle('neu', seen() !== PATCH[0][0]);
$('b-notes').onclick = () => { $('notes').hidden = false; draw(); $('b-notes').classList.remove('neu'); try { localStorage.setItem('seenNotes', PATCH[0][0]); } catch (e) { } };
$('n-tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = +b.dataset.n; draw(); } };
window.Notes = { record };
})();
