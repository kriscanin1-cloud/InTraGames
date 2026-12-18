import { useEffect, useState } from 'react';
import { progress } from './progress';

/** Is there a game in progress? Kept in sync with the store (also across tabs). */
export function useCurrentGame() {
  const [game, setGame] = useState(() => progress.currentGame());
  useEffect(() => progress.subscribe(() => setGame(progress.currentGame())), []);
  return game;
}

