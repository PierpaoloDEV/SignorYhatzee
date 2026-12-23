import { useMemo, useRef, useState } from "react";
import { GAMES } from "../games/catalog";
import { savedRoomCode } from "../online/session";
import { saveName, useSober, useSoberTheme } from "../utils/sober";
import { load } from "../utils/storage";
import SoberToggle from "./SoberToggle";
import SoundToggle from "./SoundToggle";
import "./HomeCarousel.css";

const N = GAMES.length;

function getOffset(i, active, direction) {
  let off = i - active;
  if (off > N / 2) off -= N;
  if (off < -N / 2) off += N;
  if (Math.abs(off) === N / 2) {
    off = direction >= 0 ? N / 2 : -N / 2;
  }
  return off;
}

export default function HomeCarousel({ initialGame, onSelectGame, onOnline, onChangeSober }) {
  const sober = useSober();
  useSoberTheme(sober);
  // prevOffsets: posizioni prima dell'ultimo cambio, per riconoscere le carte
  // che "saltano" da un lato all'altro e non vanno animate
  const [{ index, direction, prevOffsets }, setNav] = useState(() => ({
    index: Math.max(0, GAMES.findIndex((g) => g.id === initialGame)),
    direction: 1,
    prevOffsets: null,
  }));
  const savedGames = useMemo(() => new Set(GAMES.filter((g) => load(saveName(g.id, sober))).map((g) => g.id)), [sober]);
  const [roomCode] = useState(savedRoomCode);
  const [dragDelta, setDragDelta] = useState(0);
  const [dragging, setDragging] = useState(false);
  const touchStartX = useRef(0);
  const containerRef = useRef(null);

  const goTo = (i, dir) => setNav((nav) => ({
    index: (i + N) % N,
    direction: dir,
    prevOffsets: GAMES.map((_, g) => getOffset(g, nav.index, nav.direction)),
  }));
  const prev = () => goTo(index - 1, -1);
  const next = () => goTo(index + 1, 1);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    setDragging(true);
  };
  const handleTouchMove = (e) => {
    if (!dragging) return;
    const raw = e.touches[0].clientX - touchStartX.current;
    setDragDelta(Math.max(-120, Math.min(120, raw)));
  };
  const handleTouchEnd = () => {
    const width = containerRef.current?.offsetWidth || 1;
    const threshold = width * 0.15;
    if (dragDelta > threshold) prev();
    else if (dragDelta < -threshold) next();
    setDragDelta(0);
    setDragging(false);
  };

  const dragOffsetPx = dragging ? dragDelta : 0;

  // Compute all offsets for this render
  const offsets = GAMES.map((_, i) => getOffset(i, index, direction));

  // Build card elements
  const cards = GAMES.map((game, i) => {
    const offset = offsets[i];
    const absOffset = Math.abs(offset);
    const isFront = absOffset === 0;
    const isNeighbor = absOffset === 1;
    const isVisible = isFront || isNeighbor;

    // A card "jumped" if its offset changed by more than 1 step,
    // or if we have no previous data (first render)
    const jumped = prevOffsets === null || Math.abs(offset - prevOffsets[i]) > 1;

    const translateX = offset * 240 + dragOffsetPx;
    const scale = isFront ? 1 : 0.82;
    const opacity = isFront ? 1 : isNeighbor ? 0.45 : 0;
    const zIndex = isFront ? 10 : 5;

    // Disable transition if dragging, card jumped, or card is hidden
    const shouldAnimate = !dragging && !jumped && isVisible;

    return (
      <div
        className={`carousel-3d-card ${isFront ? "carousel-3d-card--active" : ""}`}
        key={game.id}
        style={{
          transform: `translateX(${translateX}px) scale(${scale})`,
          opacity,
          zIndex,
          transition: shouldAnimate ? "all 0.5s cubic-bezier(.4, 0, .2, 1)" : "none",
          pointerEvents: isFront ? "auto" : "none",
          visibility: isVisible ? "visible" : "hidden",
        }}
      >
        <div className="game-card" data-game={game.id}>
          <div className="game-card-emoji">{game.emoji}</div>
          <h2 className="game-card-name">{game.name}</h2>
          <p className="subtitle">{game.tagline}<br /><small>{sober ? "(e nient'altro)" : "(ma con l'alcol)"}</small></p>
          <button
            className="btn btn-primary btn-block"
            tabIndex={isFront ? 0 : -1}
            onClick={() => onSelectGame(game.id)}
          >
            {savedGames.has(game.id) ? "Riprendi" : "Gioca"}
          </button>
        </div>
      </div>
    );
  });

  return (
    <div className="app home-carousel-screen">
      <h1 className="title">{sober ? "🥀" : "🎮"} <span className="title-text">Scegli il gioco</span></h1>

      <div
        className="carousel-3d-container"
        ref={containerRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="carousel-fade carousel-fade--left" />
        <div className="carousel-fade carousel-fade--right" />
        {cards}
        <button className="carousel-arrow left" onClick={prev} aria-label="Gioco precedente">‹</button>
        <button className="carousel-arrow right" onClick={next} aria-label="Gioco successivo">›</button>
      </div>

      <div className="carousel-dots">
        {GAMES.map((game, i) => (
          <button
            key={game.id}
            aria-label={game.name}
            className={`carousel-dot ${i === index ? "active" : ""}`}
            onClick={() => goTo(i, i >= index ? 1 : -1)}
          />
        ))}
      </div>

      <button className="btn btn-outline online-btn" onClick={onOnline}>
        {roomCode ? `🌐 Rientra nella stanza ${roomCode}` : "🌐 Gioca online"}
      </button>
      <div className="home-settings">
        <SoberToggle onChange={onChangeSober} />
        <SoundToggle />
      </div>
      <p className="hint sober-line">{sober ? "Niente alcol, niente gioia. Si gioca e basta. 🥀" : "Gli stessi giochi, senza bere"}</p>
    </div>
  );
}
