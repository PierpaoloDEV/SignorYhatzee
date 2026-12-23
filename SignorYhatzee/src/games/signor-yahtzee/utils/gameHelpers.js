import { CATEGORIES, CUSTOM_PART_1, CUSTOM_PART_2, CUSTOM_PART_3, SPECIAL_RULES } from "../constants";

export function rollRandom() {
  return Math.floor(Math.random() * 6) + 1;
}

export function getCounts(dice) {
  const counts = [0, 0, 0, 0, 0, 0];
  dice.forEach((d) => {
    if (d >= 1 && d <= 6) counts[d - 1]++;
  });
  return counts;
}

export function hasOfAKind(counts, n) {
  return counts.some((c) => c >= n);
}

export function hasStraight(counts, length) {
  let max = 0, current = 0;
  for (let i = 0; i < counts.length; i++) {
    if (counts[i] > 0) {
      current++;
      if (current > max) max = current;
    } else {
      current = 0;
    }
  }
  return max >= length;
}

export function calculateScore(dice, category) {
  if (!dice || dice.length === 0) return 0;
  const counts = getCounts(dice);
  const sum = dice.reduce((a, b) => a + b, 0);
  switch (category) {
    case "ones": return counts[0] * 1;
    case "twos": return counts[1] * 2;
    case "threes": return counts[2] * 3;
    case "fours": return counts[3] * 4;
    case "fives": return counts[4] * 5;
    case "sixes": return counts[5] * 6;
    case "threeKind": return hasOfAKind(counts, 3) ? sum : 0;
    case "fourKind": return hasOfAKind(counts, 4) ? sum : 0;
    case "fullHouse": return counts.includes(3) && counts.includes(2) ? 25 : 0;
    case "smallStraight": return hasStraight(counts, 4) ? 30 : 0;
    case "largeStraight": return hasStraight(counts, 5) ? 40 : 0;
    case "yahtzee": return hasOfAKind(counts, 5) ? 50 : 0;
    case "chance": return sum;
    default: return 0;
  }
}

// Testo di una regola attiva; "più/meno punti" indica anche chi è in quel momento.
export function describeRule(rule, players, totalScore) {
  if (rule.type === "special") return rule.desc;
  const extreme = /più punti/i.test(rule.part1) ? Math.max : /meno punti/i.test(rule.part1) ? Math.min : null;
  if (!extreme) return rule.label;
  const totals = players.map((_, i) => totalScore(i));
  const target = extreme(...totals);
  const names = players.filter((_, i) => totals[i] === target).join(", ");
  return rule.label.replace(/(più|meno) punti/i, `$& (${names})`);
}

// Il bonus e il contatore degli Yahtzee extra (_yahtzeeCount) non sono caselle.
export function isScorecardComplete(scorecard) {
  return CATEGORIES.every((c) => scorecard[c.key] !== undefined);
}

export const isGameComplete = (scores) => scores.length > 0 && scores.every(isScorecardComplete);

// Una regola può arrivare dalla rete: la ricostruisce a partire dalle opzioni
// note, oppure restituisce null se non è valida.
export function resolveRule(rule) {
  if (rule?.type === "special") {
    const special = SPECIAL_RULES.find((r) => r.key === rule.key);
    return special ? { type: "special", ...special } : null;
  }
  if (rule?.type === "custom") {
    const { part1, part2, part3 } = rule;
    const category = CUSTOM_PART_3.find((c) => c.key === part3);
    if (!CUSTOM_PART_1.includes(part1) || !CUSTOM_PART_2.includes(part2) || !category) return null;
    return { type: "custom", part1, part2, part3, label: `${part1} ${part2} ${category.label}` };
  }
  return null;
}
