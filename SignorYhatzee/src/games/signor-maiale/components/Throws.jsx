import { useEffect, useRef } from 'react';

const FLIGHT_MS = 650;

// Birre che volano da un maiale all'altro: [{ from, to }]. Le posizioni si
// misurano sullo schermo, perché le corsie possono stare su una o due colonne.
export default function Throws({ throws }) {
  const ref = useRef(null);

  useEffect(() => {
    const layer = ref.current;
    const track = layer.parentElement;
    const origin = track.getBoundingClientRect();
    const spot = (pig) => track.querySelector(`[data-pig="${pig}"]`);
    const place = (pig) => {
      const box = spot(pig).getBoundingClientRect();
      return { x: box.left - origin.left - track.clientLeft, y: box.top - origin.top - track.clientTop };
    };

    const animations = throws.flatMap(({ from, to }, i) => {
      const a = place(from);
      const b = place(to);
      const top = Math.min(a.y, b.y) - 45;
      const at = (x, y, rest) => `translate(${x}px, ${y}px) ${rest}`;
      const landing = { delay: FLIGHT_MS, duration: 350, easing: 'ease-out' };
      return [
        layer.children[i * 2].animate([
          { opacity: 1, transform: at(a.x, a.y - 20, 'rotate(0deg)'), easing: 'ease-out' },
          { opacity: 1, transform: at((a.x + b.x) / 2, top, 'rotate(360deg)'), easing: 'ease-in' },
          { opacity: 1, transform: at(b.x, b.y, 'rotate(720deg)') },
        ], { duration: FLIGHT_MS }),
        layer.children[i * 2 + 1].animate([
          { opacity: 1, transform: at(b.x, b.y - 6, 'scale(.5)') },
          { opacity: 0, transform: at(b.x, b.y - 16, 'scale(2)') },
        ], landing),
        spot(to).firstElementChild.animate({ rotate: ['0deg', '-25deg', '25deg', '0deg'] }, landing),
      ];
    });
    return () => animations.forEach((a) => a.cancel());
  }, [throws]);

  return (
    <div ref={ref} className="throws" aria-hidden="true">
      {throws.flatMap((_, i) => [<span key={`beer${i}`}>🍺</span>, <span key={`splash${i}`}>💦</span>])}
    </div>
  );
}
