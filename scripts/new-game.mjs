#!/usr/bin/env node
/**
 * Scaffolds a playable pit-and-kazan game:  npm run new-game -- <slug> "<Title>"
 * Example:                                  npm run new-game -- bao "Bao"
 *
 * The generated game already satisfies the contract (npm test passes) and shows up in the catalog and
 * router by itself. Then edit logic.js to implement the real rules and fill in the translations.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [slug, title] = process.argv.slice(2);
if (!slug || !title || !/^[a-z0-9-]{2,24}$/.test(slug)) {
  console.error('Usage: npm run new-game -- <slug> "<Title>"   (slug: a-z, 0-9, dash; 2-24 chars)');
  process.exit(1);
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'games', slug);
if (fs.existsSync(root)) { console.error(`src/games/${slug} already exists`); process.exit(1); }
fs.mkdirSync(root, { recursive: true });

const ident = slug.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase()) + 'Translations';
const files = {
  'meta.js': `export default {
  order: 50,
  title: '${title}',
  titleRu: '${title}',
  titleDe: '${title}',
  origin: 'TODO', // the people, culture, region and era ("Tuvans, Inner Asia"), never a present-day country: validateMeta rejects those
  originRu: 'TODO',
  originDe: 'TODO',
  players: '2',
  duration: '15–30 min',
  difficulty: 2,
  description: {
    en: 'TODO: one sentence about ${title}.',
    ru: 'TODO: одно предложение про ${title}.',
    de: 'TODO: ein Satz über ${title}.',
  },
  tags: ['strategy', 'mancala'],
};
`,
  'logic.js': `import { chooseMove, DEFAULT_LEVEL } from '../../ai/search.js';

// Pure rules for ${title}. No randomness, no I/O, no mutation of the input state:
// the same (state, move) must always give the same result, because online play re-plays every move to verify it.
export const TOTAL_STONES = 48;
export const WIN_THRESHOLD = 25;
const PER_SIDE = 6;

export const pitOwner = (i) => (i < PER_SIDE ? 0 : 1);

export function initialState() {
  return { pits: Array(PER_SIDE * 2).fill(4), kazans: [0, 0], currentPlayer: 0, gameOver: false, winner: null };
}

export function legalMoves(state) {
  const start = state.currentPlayer === 0 ? 0 : PER_SIDE;
  const out = [];
  for (let i = start; i < start + PER_SIDE; i++) if (state.pits[i] > 0) out.push(i);
  return out;
}
export const isLegalMove = (state, idx) => legalMoves(state).includes(idx);

// TODO: replace with the real rules. This placeholder sows everything and captures even groups on the opponent side.
export function applyMove(state, pitIdx) {
  const player = state.currentPlayer;
  const pits = [...state.pits];
  const kazans = [...state.kazans];
  let stones = pits[pitIdx];
  pits[pitIdx] = 0;
  let cur = pitIdx;
  const path = [];
  while (stones > 0) {
    cur = (cur + 1) % pits.length;
    if (cur === pitIdx) continue;
    pits[cur]++;
    path.push(cur);
    stones--;
  }
  let captured = 0;
  if (pitOwner(cur) !== player && pits[cur] % 2 === 0) { captured = pits[cur]; pits[cur] = 0; kazans[player] += captured; }

  const next = 1 - player;
  const nextHasStones = pits.slice(next * PER_SIDE, next * PER_SIDE + PER_SIDE).some((p) => p > 0);
  let gameOver = !nextHasStones || kazans[0] >= WIN_THRESHOLD || kazans[1] >= WIN_THRESHOLD;
  let winner = null;
  if (gameOver) {
    for (let i = 0; i < pits.length; i++) { kazans[pitOwner(i)] += pits[i]; pits[i] = 0; }
    winner = kazans[0] === kazans[1] ? 'draw' : kazans[0] > kazans[1] ? 0 : 1;
  }
  return {
    newState: { pits, kazans, currentPlayer: gameOver ? player : next, gameOver, winner },
    meta: { pitIdx, player, captured, lastPit: cur, path: [...new Set(path)], captureChain: [] },
  };
}

// How good a position is for player 0 (bigger = better for player 0, player 1 is the negative). Finished games are scored by the search itself.
// TODO: refine for ${title}: what matters besides captured stones?
export function evaluate(state) {
  return state.kazans[0] - state.kazans[1];
}

// The computer player is shared: iterative-deepening minimax (src/ai/search.js). level: 'easy' | 'medium' | 'hard'.
export function aiChooseMove(state, level = DEFAULT_LEVEL, rng = Math.random) {
  return chooseMove({ legalMoves, applyMove, evaluate }, state, level, rng);
}
`,
  'i18n.js': `const make = (lang) => ({
  title: '${title}',
  subtitle: 'TODO (' + lang + ')',
  rulesTitle: 'How to Play ${title}',
  rulesSteps: [
    { title: 'The Board', text: 'TODO (' + lang + '): describe the board.' },
    { title: 'Making a Move', text: 'TODO (' + lang + '): describe a move.' },
    { title: 'Capture', text: 'TODO (' + lang + '): describe captures.' },
    { title: 'Special Rule', text: 'TODO (' + lang + '): describe what makes ${title} different.' },
    { title: 'Winning', text: 'TODO (' + lang + '): describe how the game ends.' },
  ],
  captions: ['TODO 1', 'TODO 2', 'TODO 3', 'TODO 4', 'TODO 5'],
  captionCapture: '→ kazan!',
  captionTuz: '',
});

export const ${ident} = { en: make('en'), ru: make('ru'), de: make('de') };
`,
  'about.js': `// "About the game": history, meaning and cultural context (en/ru/de), loaded when the player opens "About".
// Write about the people, culture, region and era, never a modern state (npm test refuses state names).
// Say honestly what is known and what is reconstructed or disputed in "note". List the sources you used.
const make = (lang) => ({
  sections: [
    { title: 'TODO history (' + lang + ')', text: 'TODO (' + lang + '): where, among which people and when the game is documented.' },
    { title: 'TODO meaning (' + lang + ')', text: 'TODO (' + lang + '): what the game means in its culture, and what the name means.' },
  ],
  note: 'TODO (' + lang + '): what is known, what is reconstructed, what is disputed.',
});

export default { sources: ['TODO: author, title, year'], en: make('en'), ru: make('ru'), de: make('de') };
`,
  'rulesVisuals.js': `// One illustration per rules step (same count as rulesSteps in i18n.js). Rows are drawn left to right.
// board: { values, source: [i], landed: [i], capture: [i], tuz: [i] }   score: { a, b }
const four = Array(6).fill(4);
export default [
  { type: 'board', caption: 0, top: { values: four }, bottom: { values: four } },
  { type: 'board', caption: 1, top: { values: four }, bottom: { values: [0, 5, 5, 5, 5, 4], source: [0], landed: [1, 2, 3, 4] } },
  { type: 'board', caption: 2, top: { values: [4, 4, 4, 2, 4, 4], capture: [3] }, bottom: { values: four } },
  { type: 'board', caption: 3, top: { values: four }, bottom: { values: four } },
  { type: 'score', caption: 4, a: 27, b: 21 },
];
`,
  'rulesScenarios.js': `// Worked examples of the rules text (rulesSteps in i18n.js): every rule you describe is replayed against logic.js by npm test,
// so the text, the illustrations and the real rules cannot drift apart. \`step\` is the index of the rules step it proves.
// state: overrides on top of initialState(); move: the move to play; expect: what must hold afterwards (pits, kazans, captured, gameOver, winner, legalMoves, ...).
const pits = (changes) => Array.from({ length: 12 }, (_, i) => changes[i] ?? 4);

export default [
  { step: 0, name: 'the board starts with 4 stones in each pit', state: {}, expect: { legalMoves: [0, 1, 2, 3, 4, 5] } },
  { step: 1, name: 'all stones of the chosen pit are sown one by one', state: {}, move: 0,
    expect: { pits: { 0: 0, 1: 5, 2: 5, 3: 5, 4: 5, 5: 4 }, captured: 0 } },
  { step: 2, name: 'an even group on the opponent side is captured', state: { pits: pits({ 5: 1, 6: 3 }) }, move: 5,
    expect: { pits: { 5: 0, 6: 0 }, kazans: [4, 0], captured: 4 } },
  { step: 3, name: 'TODO: a worked example of the rule that makes this game different', state: {}, expect: { legalMoves: [0, 1, 2, 3, 4, 5] } },
  { step: 4, name: 'the game ends when the opponent has no stones', state: { pits: pits({ 0: 1, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0, 9: 0, 10: 0, 11: 0 }) }, move: 0,
    expect: { gameOver: true, winner: 0, kazans: [1, 0] } },
];
`,
  'GamePage.jsx': `import createPitGame from '../../components/createPitGame';
import * as logic from './logic';
import { ${ident} } from './i18n';
import rulesVisuals from './rulesVisuals';

export default createPitGame({ slug: '${slug}', prefix: '${slug}', translations: ${ident}, logic, rulesVisuals });
`,
};
for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(root, name), body);
console.log(`Created src/games/${slug}/  (${Object.keys(files).join(', ')})\nNext: edit logic.js, translations and meta.js, then run: npm test`);
