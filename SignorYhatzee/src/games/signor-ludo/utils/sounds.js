import { BASE, COLORS, FINISH } from "./engine";

/** Il suono di una mossa, confrontando le pedine con quelle di prima */
export function moveSound(tokens, before) {
  const moved = COLORS.flatMap((c) => tokens[c].filter((t, i) => before?.[c]?.[i] && before[c][i].pos !== t.pos));
  if (moved.length === 0) return null;
  if (moved.some((t) => t.pos === BASE)) return { step: 0, pop: 0.15 }; // mangiata
  return moved.some((t) => t.pos === FINISH) ? "finish" : "step";
}

export const popupSound = (popup) => /bev/i.test(popup ?? "") && { drink: 0.5 };
