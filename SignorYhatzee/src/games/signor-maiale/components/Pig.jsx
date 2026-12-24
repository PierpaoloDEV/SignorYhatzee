import { skinOf } from '../skins';

// Il maiale con la sua skin; senza, l'emoji di sempre
export default function Pig({ skin, base = '🐖' }) {
  const { image } = skinOf(skin);
  return image ? <img className="pig-skin" src={image} alt="" draggable={false} /> : base;
}
