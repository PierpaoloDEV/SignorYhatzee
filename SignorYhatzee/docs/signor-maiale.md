# 🐷 Signor Maiale – concept

Una corsa di maiali: ognuno sceglie il suo, poi si guarda, si urla e si beve.
Stato: **sviluppato** in `src/games/signor-maiale`, con vendetta e doping.

## Come si gioca

1. Da 2 a 10 giocatori. Corrono da 4 a 9 maiali.
2. Ognuno sceglie un maiale. Più giocatori possono puntare sullo stesso.
3. I maiali non scelti corrono lo stesso: sono i **randagi**.
4. Si preme "Via!". A ogni giro tutti i maiali vivi avanzano di 1-3 caselle.
5. Dopo il movimento, ogni maiale può incappare in un evento.
6. Vince il primo che arriva alla casella 30. Se arrivano in più, conta chi è
   andato più lontano; se sono ancora pari vincono insieme.

## Eventi

A ogni giro ogni maiale ha il 45% di probabilità di un evento:

| Evento | Quota | Effetto |
|---|---|---|
| 🍺 Bevi tu | 18% | Beve 1 sorso chi lo ha scelto |
| 👉 Offri tu | 14% | Chi lo ha scelto fa bere 1 sorso a un altro |
| 💀 Morte | 10% | Il maiale muore e chi lo ha scelto perde |
| 💨 Turbo | 7% | Avanza di altre 2 caselle |
| 🍌 Scivolone | 7% | Torna indietro di 2 caselle |
| 🧨 Petardo | 7% | Vola avanti di 4, ma chi lo ha scelto beve 1 sorso |
| 🚓 Polizia | 7% | Fermo un giro, poi rilasciato o (1 su 3) ucciso |
| 🚬 Canna | 6% | Fermo un giro, poi fame chimica: 2 caselle in più |
| 🍄 Fungo | 5% | Si sposta a caso, da 3 caselle indietro a 3 avanti |
| 🥊 Rissa | 5% | Chi vince avanza di 1, chi perde arretra di 3 e beve |
| 🛸 UFO | 4% | Riappare in una casella a caso |
| 🌀 Portale | 3% | Si scambia di posto con un altro |
| 💘 Amore | 3% | Beve 1 sorso chi ha scelto uno dei due innamorati |
| 🥂 Brindisi | 2,5% | Beve 1 sorso chi ha il maiale ancora vivo |
| ⭐ Stella | 1,5% | Il maiale non può più morire |

Dal terzo giro, l'8% dei giri è una **catastrofe** al posto della corsa:

| Catastrofe | Effetto |
|---|---|
| ☢️ Atomica | Ogni maiale muore 3 volte su 4, ne resta almeno uno. I superstiti sono verdi e fanno 1 casella in più a giro. Una sola per corsa |
| 🌊 Tsunami di birra | Tutti indietro di 3 e bevono tutti 1 sorso |
| 🧟 Zombie | Un maiale morto torna in corsa |
| 🙃 Mondo al contrario | Il primo diventa ultimo e l'ultimo primo |

- Nei primi 2 giri non muore nessuno, e l'ultimo maiale vivo non può morire:
  in quei casi l'evento diventa "Bevi tu".
- Se l'evento "Bevi tu" capita a un randagio, bevono tutti (al massimo una
  volta per giro). "Offri tu" a un randagio non ha effetto.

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

## Numeri della simulazione (20.000 corse per caso)

Un giocatore per maiale, senza contare i poteri:

| Maiali | Giri | Morti a fine corsa | Corse con almeno un morto | Sorsi a testa | Corse con catastrofe | Con atomica |
|---|---|---|---|---|---|---|
| 4 | 13,9 | 1,7 | 84% | 4,9 | 58% | 21% |
| 6 | 12,9 | 2,6 | 90% | 4,6 | 54% | 21% |
| 8 | 12,2 | 3,4 | 93% | 4,5 | 52% | 20% |
| 9 | 11,9 | 3,7 | 94% | 4,4 | 51% | 19% |

## Poteri, una volta per corsa

- **Doping** 💉: bevi 1 sorso e il tuo maiale avanza di 2, ma non oltre la
  casella 29: il traguardo si taglia solo correndo.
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
