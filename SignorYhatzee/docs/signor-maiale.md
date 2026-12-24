# 🐷 Signor Maiale – concept

Una corsa di maiali: ognuno sceglie il suo, poi si guarda, si urla e si beve.
Stato: **sviluppato** in `src/games/signor-maiale`, con vendetta e doping.

## Come si gioca

1. Da 2 a 10 giocatori. Corrono da 4 a 9 maiali.
2. Ognuno sceglie un maiale. Più giocatori possono puntare sullo stesso.
   Poi lo veste con una skin (`skins.js`), solo estetica: quella base è l'emoji.
   Chi punta su un maiale già scelto lo trova già vestito, i randagi restano base.
3. I maiali non scelti corrono lo stesso: sono i **randagi**.
4. Si preme "Via!". A ogni giro tutti i maiali vivi avanzano di 1-3 caselle.
5. Dopo il movimento, ogni maiale può incappare in un evento.
6. Vince il primo che arriva al traguardo, da 15 a 50 caselle (di base 30). Se arrivano in più
   nello stesso giro, i maiali scelti battono i randagi; tra pari conta chi è andato più lontano, poi chi era
   davanti prima del giro. Pari in tutto, vincono insieme.

## Eventi

A ogni giro ogni maiale ha il 45% di probabilità di un evento. Il peso dice
quanto capita ognuno rispetto agli altri (`EVENTS` in `utils/engine.js`):

| Evento | Peso | Effetto |
|---|---|---|
| 🔀 Cambio di corsia | 40 | Va nella corsia di un altro e ne condivide gli eventi, morte compresa |
| 🍺 Bevi tu | 130 | Beve 1 sorso chi lo ha scelto |
| 👉 Offri tu | 110 | Chi lo ha scelto fa bere 1 sorso a un altro |
| 💀 Morte | 100 | Il maiale muore e chi lo ha scelto perde |
| 💨 Turbo | 60 | Avanza di altre 2 caselle |
| 🍌 Scivolone | 60 | Torna indietro di 2 caselle |
| 🧨 Petardo | 70 | Vola avanti di 4, ma chi lo ha scelto beve 1 sorso |
| 🚓 Polizia | 60 | Fermo un giro, poi rilasciato o (1 su 3) ucciso |
| 💩 Puzza | 50 | Scatta di 1, chi è entro 2 caselle arretra di 2 |
| 🚬 Canna | 50 | Fermo un giro, poi fame chimica: 2 caselle in più |
| 🍄 Fungo | 50 | Si sposta a caso, da 3 caselle indietro a 3 avanti |
| 🥊 Rissa | 50 | Chi vince avanza di 1, chi perde arretra di 3 e beve |
| 🛸 UFO | 40 | Riappare a caso, al massimo a un terzo della pista da dov'era |
| 🌀 Portale | 30 | Si scambia di posto con un altro |
| 🧲 Calamita | 30 | Raggiunge chi ha davanti; se è primo avanza di 2 |
| 💘 Amore | 30 | Beve 1 sorso chi ha scelto uno dei due innamorati |
| 🥂 Brindisi | 25 | Beve 1 sorso chi ha il maiale ancora vivo |
| ⭐ Stella | 15 | Il maiale non può più morire |
| 👵 Nonna | 45 | Parte 3 caselle dietro e insegue per 3 giri, da 2 a 4 caselle alla volta. Se raggiunge il maiale lo cucina; UFO e portale la seminano |
| 🦠 Peste suina | 35 | 1 casella in meno a giro, 1 volta su 3 contagia chi è entro 1 casella, dopo 3 giri uccide. Chi ha scelto il maiale lo cura con 2 sorsi (da astemi 2 caselle), e non la prende più |
| 🎰 Slot machine | 45 | 6 avanti, 6 indietro o 1 sorso per tutti |
| 👻 Reincarnazione | 260 | Solo ai randagi, quando qualcuno ha perso il maiale: il randagio diventa suo |

Dal terzo giro, il 10% dei giri è una **catastrofe** al posto della corsa. Sale
al 30% quando più di metà dei maiali vivi ha superato metà pista; appena ne
capita una così si torna al 10% fino alla fine:

| Catastrofe | Effetto |
|---|---|
| ☄️ Meteorite | Uccide un maiale a caso e quelli entro 2 caselle |
| 🐺 Lupi | Sbranano almeno gli ultimi due, o tutto l'ultimo terzo del distacco tra primo e ultimo |
| 🐉 Drago | Incenerisce la testa: il primo terzo del distacco |
| 🧤 Schiocco | Metà dei maiali, a caso, finisce in polvere. Rarissimo |
| 🌪️ Tornado | Le posizioni si rimescolano a caso |
| 🕳️ Buco nero | Tutti nella stessa casella, a metà del gruppo. Rarissimo |
| ☢️ Atomica | Ogni maiale muore 3 volte su 4, ne resta almeno uno. I superstiti sono verdi e fanno 1 casella in più a giro. Una sola per corsa |
| 🌊 Tsunami di birra | Tutti indietro di 3 e bevono tutti 1 sorso |
| 🧟 Zombie | Tutti i maiali morti tornano in corsa, da dove erano rimasti |
| 🙃 Mondo al contrario | Il primo diventa ultimo e l'ultimo primo |
| 🎩 Scambio di padroni | Chi ha il maiale vivo si ritrova con quello di un altro |
| ⏰ Viaggio nel tempo | Posizioni, morti e padroni tornano a 3 giri prima, i sorsi no. Una volta per corsa |

- Nelle catastrofi si salva sempre almeno un maiale; quelli con la stella non
  muoiono mai.
- Nei primi 2 giri non muore nessuno, e l'ultimo maiale vivo non può morire:
  in quei casi l'evento diventa "Bevi tu".
- "Bevi tu" e "Offri tu" a un randagio non hanno effetto. Quando un randagio
  muore bevono tutti 1 sorso in suo onore, uno solo anche se ne muoiono di più.

## Fine corsa

- **Maiale morto:** chi lo ha scelto è fuori e beve 3 sorsi.
- **Vittoria:** chi ha scelto il vincitore distribuisce 3 sorsi.
- **Vince un randagio:** bevono tutti 1 sorso.
- Poi classifica e rivincita, come negli altri giochi.

## Morti violente (da cartone animato)

Tritacarne · pianoforte · trattore · fulmine · alieni · mina · macellaio ·
griglia · T-Rex · squalo · gabinetto · missile, più lo sparo della polizia, la
nonna e la peste.
Ognuna ha la sua scena sulla pista (il T-Rex gli corre incontro, il trattore fa
andata e ritorno...), poi la finestra. Sulla pista resta quel che avanza: salsicce, pancetta o bistecca.

## I maiali

Solo estetica: le probabilità sono uguali per tutti.

Porkasio · Sir Prosciutto · Peppa Tosta · Lardo di Vinci · Usain Bacon ·
Salsiccio · Cotenna Turner · Mortadello · Umpa

Se ne corrono meno di 9, vengono estratti a caso a ogni corsa

## Numeri della simulazione (8.000 corse per caso)

Misurati prima di nonna, peste, slot machine, reincarnazione, scambio di padroni
e viaggio nel tempo. Con quelli, 6 maiali, 4 giocatori e 30 caselle (2.500 corse):
15,4 giri, 3,9 morti, nonna nel 49% delle corse (ne prende il 46%), peste nel 47%,
slot machine nel 59%, reincarnazione nel 35%.

Gara da 30 caselle, un giocatore per maiale, senza contare i poteri:

| Maiali | Giri | Morti a fine corsa | Corse con almeno un morto | Sorsi a testa | Corse con catastrofe | Con atomica |
|---|---|---|---|---|---|---|
| 4 | 17,3 | 1,5 | 71% | 6,0 | 87% | 20% |
| 6 | 16,4 | 2,6 | 81% | 5,6 | 84% | 21% |
| 8 | 15,6 | 3,6 | 87% | 5,3 | 82% | 20% |
| 9 | 15,3 | 4,0 | 89% | 5,2 | 80% | 21% |

Come cambia con la lunghezza, con 6 maiali (8.000 corse per caso):

| Caselle | Giri | Morti | Sorsi a testa | Corse con catastrofe |
|---|---|---|---|---|
| 15 | 7,2 | 1,7 | 3,1 | 49% |
| 20 | 10,0 | 2,1 | 3,9 | 63% |
| 30 | 16,4 | 2,5 | 5,6 | 83% |
| 40 | 22,7 | 2,6 | 7,1 | 93% |
| 50 | 29,5 | 2,5 | 8,7 | 96% |

## Poteri, una volta per corsa

- **Doping** 💉: bevi 1 sorso e il tuo maiale avanza di 2, ma non oltre la
  penultima casella: il traguardo si taglia solo correndo.
- **Vendetta** 👻: chi ha perso il maiale ne fa scivolare un altro di 2.

## Varianti possibili

- **Scommesse:** prima del via si puntano da 1 a 3 sorsi. Se vinci li dai,
  se perdi li bevi.
- **Campionato:** più corse di fila con una classifica a punti.
- **Mattatoio:** morti molto più frequenti.

## Come si inserisce nell'app

Rosa come colore del gioco, componenti comuni già esistenti (barra, nomi,
finestre, fine partita), salvataggio automatico, un solo telefono.
La logica della corsa resta separata dalla grafica, così si può testare.
