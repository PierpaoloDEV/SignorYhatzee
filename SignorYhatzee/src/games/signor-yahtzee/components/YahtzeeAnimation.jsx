import { useEffect, useState } from "react";

const DURATION_MS = 4000;

export default function YahtzeeAnimation() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;
  return (
    <div className="yahtzee-animation">
      <div className="yahtzee-text">YAHTZEE!</div>
    </div>
  );
}
