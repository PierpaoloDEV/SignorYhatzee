# 🐷 Signor Maiale – concept

Una corsa di maiali: ognuno sceglie il suo, poi si guarda, si urla e si beve.
Stato: **sviluppato** in `src/games/signor-maiale`, con vendetta e doping.

## Come si gioca

1. Da 2 a 10 giocatori. Corrono da 4 a 8 maiali.
2. Ognuno sceglie un maiale. Più giocatori possono puntare sullo stesso.
3. I maiali non scelti corrono lo stesso: sono i **randagi**.
4. Si preme "Via!". A ogni giro tutti i maiali vivi avanzano di 1-3 caselle.
5. Dopo il movimento, ogni maiale può incappare in un evento.
6. Vince il primo che arriva alla casella 20. Se arrivano in più, conta chi è
   andato più lontano; se sono ancora pari vincono insieme.

## Eventi

A ogni giro ogni maiale ha il 35% di probabilità di un evento:

| Evento | Quota | Effetto |
|---|---|---|
| 🍺 Bevi tu | 34% | Beve 1 sorso chi lo ha scelto |
| 👉 Offri tu | 25,5% | Chi lo ha scelto fa bere 1 sorso a un altro |
| 💀 Morte | 15% | Il maiale muore e chi lo ha scelto perde |
| 💨 Turbo | 12,75% | Avanza di altre 2 caselle |
| 🍌 Scivolone | 12,75% | Torna indietro di 2 caselle |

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
griglia. Sulla pista resta quel che avanza: salsicce, pancetta o bistecca.

## I maiali

Solo estetica: le probabilità sono uguali per tutti.

Porkasio · Sir Prosciutto · Peppa Tosta · Lardo di Vinci · Usain Bacon ·
Salsiccio · Cotenna Turner · Mortadello

## Numeri della simulazione (40.000 corse per caso)

| Maiali | Giri | Morti per corsa | Corse con almeno un morto |
|---|---|---|---|
| 4 | 9,1 | 1,2 | 75% |
| 6 | 8,7 | 1,7 | 86% |
| 8 | 8,5 | 2,3 | 92% |

In una corsa ogni maiale fa bere il suo giocatore circa 1 volta e gli fa
offrire da bere circa 0,7 volte, senza contare le penalità finali.

## Poteri, una volta per corsa

- **Doping** 💉: bevi 1 sorso e il tuo maiale avanza di 2, ma non oltre la
  casella 19: il traguardo si taglia solo correndo.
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
