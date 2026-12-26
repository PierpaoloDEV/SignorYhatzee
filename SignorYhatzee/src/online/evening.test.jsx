import { act, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GAMES } from '../games/catalog';
import { BASE, FINISH, newGame } from '../games/signor-ludo/utils/engine';
import { NAMES, playersOf, fakeAnimations, fixedRandom, gameScreen, tapSomething } from '../soberPlay';
import { NEW_EVENING, awardsOf, gamesDone, record, standings, withPlaces } from './evening';
import { openTestRoom } from './testRoom';

beforeEach(() => { vi.useFakeTimers(); localStorage.clear(); fakeAnimations(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; });

const player = (name, sips, place) => ({ name, sips, place });
const row = (evening, name) => standings(evening).find((r) => r.name === name);

it('somma le partite: vittorie, secondi posti, ultimi e sorsi', () => {
  const over = { over: true, players: [player('Ada', 2, 1), player('Bob', 5, 2), player('Carla', 1, 3)] };
  let evening = record(NEW_EVENING, 'drago', { over: false, players: [player('Ada', 1), player('Bob', 0), player('Carla', 0)] });
  expect(row(evening, 'Ada')).toEqual({ name: 'Ada', points: 0, wins: 0, lasts: 0, sips: 1 });
  evening = record(evening, 'drago', over);
  expect(record(evening, 'drago', over)).toBe(evening); // niente di nuovo, niente da spedire
  expect(gamesDone(evening)).toBe(1);

  // Rivincita: la partita finita resta nel conto. Bob se ne va a metà, coi suoi sorsi
  evening = record(evening, 'drago', { over: false, players: [player('Ada', 0), player('Bob', 3)] });
  evening = record(evening, 'drago', { over: true, players: [player('Ada', 1, 1)] });
  evening = record(evening, 'drago', null);
  expect(evening.live).toEqual({});
  expect(gamesDone(evening)).toBe(2);
  expect(standings(evening)).toEqual([
    { name: 'Ada', points: 6, wins: 2, lasts: 0, sips: 3 },
    { name: 'Bob', points: 1, wins: 0, lasts: 0, sips: 8 },
    { name: 'Carla', points: 0, wins: 0, lasts: 1, sips: 1 },
  ]);
  expect(awardsOf(evening, false).map((a) => [a.names, a.note])).toEqual([[['Ada'], '2 vittorie'], [['Bob'], '8 sorsi'], [['Carla'], "1 volta all'ultimo posto"]]);
  expect(awardsOf(evening, true)).toHaveLength(2);
});

it('a pari merito si divide il posto, e in due il secondo non prende punti', () => {
  expect(withPlaces([{}, {}, {}], [5, 9, 9]).map((p) => p.place)).toEqual([3, 1, 1]);
  const evening = record(NEW_EVENING, 'ludo', { over: true, players: [player('Ada', 0, 1), player('Bob', 0, 2)] });
  expect(row(evening, 'Bob')).toMatchObject({ points: 0, lasts: 1 });
});

// Coi tocchi a caso non tutte le partite finiscono: basta che si racconti quella in corso
it.each(GAMES.map((g) => [g.name, g.id]))('%s racconta alla serata sorsi e classifica', async (_, id) => {
  const Game = await gameScreen(id, false);
  vi.spyOn(Math, 'random').mockImplementation(fixedRandom(3));
  const results = [];
  const room = openTestRoom(Game, NAMES, { playerNames: playersOf(id) }, (r) => results.push(r));
  fireEvent.click(room.boxes[0].querySelector('.panel > .btn-primary'));
  room.settle();
  for (let i = 0; i < 80 && !results.at(-1)?.over; i++) {
    room.boxes.forEach((box) => { tapSomething(box, i); room.settle(); });
    act(() => vi.advanceTimersByTime(8000));
    room.settle();
  }
  const last = results.at(-1);
  expect(results[0]).toBe(null);
  expect(last.players.map((p) => p.name).sort()).toEqual(playersOf(id));
  expect(last.players.every((p) => Number.isInteger(p.sips))).toBe(true);
  expect(results.some((r) => r?.players.some((p) => p.sips > 0))).toBe(true);
  if (last.over && last.players[0].place) expect(last.players.some((p) => p.place === 1)).toBe(true);
}, 120_000);

const FULL = Object.fromEntries(['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'threeKind', 'fourKind', 'fullHouse', 'smallStraight', 'largeStraight', 'yahtzee', 'chance'].map((c) => [c, 0]));
const pawns = (color, ...positions) => positions.map((pos, i) => ({ id: `${color}-${i}`, color, pos }));
const ended = {
  yahtzee: { setup: false, players: ['Ada', 'Bob', 'Carla'], playerIds: ['Ada', 'Bob', 'Carla'], scores: [{ ...FULL, ones: 1 }, { ...FULL, ones: 5 }, { ...FULL, ones: 3 }], drinkStats: { Bob: 4 } },
  ludo: {
    ...newGame({ playerNames: ['Ada', 'Bob', 'Carla', ''], pawnsCount: 2, diceCount: 1 }), screen: 'over', finishOrder: ['blue'], drunk: [0, 4, 0, 0],
    tokens: { red: pawns('red', BASE, BASE), blue: pawns('blue', FINISH, FINISH), yellow: pawns('yellow', FINISH, BASE), green: [] },
  },
  quest: { screen: 'over', hand: 1, news: [], newsCount: 0, queue: [], toRead: [], history: [], trials: [], players: [['Ada', 1, 0], ['Bob', 5, 4], ['Carla', 3, 0]].map(([name, points, drunk]) => ({ name, points, drunk, color: 'red', quests: [], given: 0, done: 0 })) },
};
it.each(Object.keys(ended))('%s: a partita finita dice chi è arrivato dove', async (id) => {
  const Game = await gameScreen(id, false);
  const results = [];
  openTestRoom(Game, NAMES, ended[id], (r) => results.push(r));
  const last = results.at(-1);
  expect(last.over).toBe(true);
  expect(Object.fromEntries(last.players.map((p) => [p.name, [p.place, p.sips]]))).toEqual({ Ada: [3, 0], Bob: [1, 4], Carla: [2, 0] });
});
