# 🐷 Signor Maiale – concept

Una corsa di maiali: ognuno sceglie il suo, poi si guarda, si urla e si beve.
Stato: **sviluppato** in `src/games/signor-maiale`, con vendetta e doping.

## Come si gioca

1. Da 2 a 10 giocatori. Corrono da 4 a 9 maiali.
2. Ognuno sceglie un maiale. Più giocatori possono puntare sullo stesso.
3. I maiali non scelti corrono lo stesso: sono i **randagi**.
4. Si preme "Via!". A ogni giro tutti i maiali vivi avanzano di 1-3 caselle.
5. Dopo il movimento, ogni maiale può incappare in un evento.
6. Vince il primo che arriva al traguardo, da 15 a 50 caselle (di base 30). Se arrivano in più
   nello stesso giro, i maiali scelti battono i randagi; tra pari conta chi è andato più lontano, poi chi era
   davanti prima del giro. Pari in tutto, vincono insieme.

## Eventi

A ogni giro ogni maiale ha il 45% di probabilità di un evento:

| Evento | Quota | Effetto |
|---|---|---|
| 🔀 Cambio di corsia | 4% | Va nella corsia di un altro e ne condivide gli eventi, morte compresa |
| 🍺 Bevi tu | 13% | Beve 1 sorso chi lo ha scelto |
| 👉 Offri tu | 11% | Chi lo ha scelto fa bere 1 sorso a un altro |
| 💀 Morte | 10% | Il maiale muore e chi lo ha scelto perde |
| 💨 Turbo | 6% | Avanza di altre 2 caselle |
| 🍌 Scivolone | 6% | Torna indietro di 2 caselle |
| 🧨 Petardo | 7% | Vola avanti di 4, ma chi lo ha scelto beve 1 sorso |
| 🚓 Polizia | 6% | Fermo un giro, poi rilasciato o (1 su 3) ucciso |
| 💩 Puzza | 5% | Scatta di 1, chi è entro 2 caselle arretra di 2 |
| 🚬 Canna | 5% | Fermo un giro, poi fame chimica: 2 caselle in più |
| 🍄 Fungo | 5% | Si sposta a caso, da 3 caselle indietro a 3 avanti |
| 🥊 Rissa | 5% | Chi vince avanza di 1, chi perde arretra di 3 e beve |
| 🛸 UFO | 4% | Riappare a caso, al massimo a un terzo della pista da dov'era |
| 🌀 Portale | 3% | Si scambia di posto con un altro |
| 🧲 Calamita | 3% | Raggiunge chi ha davanti; se è primo avanza di 2 |
| 💘 Amore | 3% | Beve 1 sorso chi ha scelto uno dei due innamorati |
| 🥂 Brindisi | 2,5% | Beve 1 sorso chi ha il maiale ancora vivo |
| ⭐ Stella | 1,5% | Il maiale non può più morire |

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
griglia · T-Rex · squalo · gabinetto · missile, più lo sparo della polizia.
Ognuna ha la sua scena sulla pista (il T-Rex gli corre incontro, il trattore fa
andata e ritorno...), poi la finestra. Sulla pista resta quel che avanza: salsicce, pancetta o bistecca.

## I maiali

Solo estetica: le probabilità sono uguali per tutti.

Porkasio · Sir Prosciutto · Peppa Tosta · Lardo di Vinci · Usain Bacon ·
Salsiccio · Cotenna Turner · Mortadello · Umpa

Se ne corrono meno di 9, vengono estratti a caso a ogni corsa

## Numeri della simulazione (8.000 corse per caso)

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
