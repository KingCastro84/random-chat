import { other, pickOne, type GameEngine, type GameResult, type Seat } from "./types";

/**
 * Turn-based tag on a 7×7 grid with four pillars.
 * "It" chases and takes TWO steps per turn; the runner takes one. Stepping into
 * the runner TAGS them (a point). The game is six chases — three as "It" each, so
 * it's fair whoever starts, and every chase starts from the same mirrored positions.
 * A chase ends on a tag, or after 16 steps if the runner gets away. Most tags wins;
 * if tags are level, the faster hunter (fewer steps spent chasing) wins.
 */
export const TAG_SIZE = 7;
export const TAG_WALLS = [[2, 2], [4, 2], [2, 4], [4, 4]];
export const TAG_CHASES = 6;
export const TAG_CHASE_LIMIT = 16;

export type Dir = "up" | "down" | "left" | "right";
export type Tag = {
  pos: [[number, number], [number, number]];
  it: Seat;
  turn: Seat;
  tags: [number, number];
  /** chases finished so far (game ends at TAG_CHASES) */
  chase: number;
  /** steps taken in the current chase */
  chaseSteps: number;
  /** total steps each player spent chasing while "It" (the speed tiebreaker) */
  hunt: [number, number];
  /** steps the player whose turn it is may still take this turn */
  steps: number;
  note: string | null;
};
export type TagAction = { dir: Dir } | { pass: true };

const D: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const isWall = (x: number, y: number) => TAG_WALLS.some(([wx, wy]) => wx === x && wy === y);
const inb = (x: number, y: number) => x >= 0 && y >= 0 && x < TAG_SIZE && y < TAG_SIZE;

export function legalDirs(s: Tag, seat: Seat): Dir[] {
  const [x, y] = s.pos[seat];
  const [ox, oy] = s.pos[other(seat)];
  return (Object.keys(D) as Dir[]).filter((d) => {
    const nx = x + D[d][0], ny = y + D[d][1];
    if (!inb(nx, ny) || isWall(nx, ny)) return false;
    if (nx === ox && ny === oy) return seat === s.it; // only "It" may step into the runner (a tag)
    return true;
  });
}

function result(s: Tag): GameResult | null {
  if (s.chase < TAG_CHASES) return null;
  if (s.tags[0] !== s.tags[1]) return { winner: s.tags[0] > s.tags[1] ? 0 : 1, reason: "most tags" };
  if (s.hunt[0] !== s.hunt[1]) return { winner: s.hunt[0] < s.hunt[1] ? 0 : 1, reason: "tags level — faster hunter" };
  return { winner: null, reason: "dead level" };
}

/** BFS distance between two cells (walls block) */
export function gridDist(from: [number, number], to: [number, number]): number {
  const seen = new Set([from.join()]);
  let frontier: [number, number][] = [from];
  for (let d = 0; frontier.length; d++) {
    const next: [number, number][] = [];
    for (const [x, y] of frontier) {
      if (x === to[0] && y === to[1]) return d;
      for (const [dx, dy] of Object.values(D)) {
        const nx = x + dx, ny = y + dy;
        if (inb(nx, ny) && !isWall(nx, ny) && !seen.has(`${nx},${ny}`)) { seen.add(`${nx},${ny}`); next.push([nx, ny]); }
      }
    }
    frontier = next;
  }
  return 99;
}

/** close the current chase: swap roles and reset to the mirrored start (runner moves first) */
function endChase(n: Tag, tagged: boolean) {
  n.chase += 1;
  n.chaseSteps = 0;
  n.it = other(n.it);
  n.pos[n.it] = [0, 3];
  n.pos[other(n.it)] = [6, 3];
  n.turn = other(n.it);
  n.steps = 1;
  n.note = tagged ? "tagged! new chase — roles swapped" : "got away — roles swapped";
}

export const tag: GameEngine<Tag, TagAction> = {
  init: () => ({ pos: [[0, 3], [6, 3]], it: 0, turn: 1, tags: [0, 0], chase: 0, chaseSteps: 0, hunt: [0, 0], steps: 1, note: null }),
  turn: (s) => (result(s) ? null : s.turn),

  apply(s, seat, a) {
    if (result(s)) return { error: "the game is over" };
    if (seat !== s.turn) return { error: "not your turn" };
    const legal = legalDirs(s, seat);
    const n: Tag = { ...s, pos: [[...s.pos[0]], [...s.pos[1]]] as Tag["pos"], tags: [...s.tags] as [number, number], note: null };

    if ("pass" in a && a.pass) {
      if (legal.length > 0) return { error: "you can still move" };
      n.turn = other(seat);
      n.steps = n.turn === n.it ? 2 : 1;
      n.chaseSteps = s.chaseSteps + 1;
      n.hunt = [...s.hunt] as [number, number];
      n.hunt[s.it] += 1;
      n.note = "stuck — passed";
      if (n.chaseSteps >= TAG_CHASE_LIMIT) endChase(n, false);
      return { state: n };
    }
    const dir = (a as { dir: Dir }).dir;
    if (!legal.includes(dir)) return { error: "can't go that way" };
    const [x, y] = s.pos[seat];
    const nx = x + D[dir][0], ny = y + D[dir][1];
    const [ox, oy] = s.pos[other(seat)];

    if (nx === ox && ny === oy) {
      // TAG: stay put, score, swap roles, tagged player escapes first
      n.tags[seat] += 1;
      n.hunt = [...s.hunt] as [number, number];
      n.hunt[s.it] += 1;
      endChase(n, true);
      return { state: n };
    }
    n.pos[seat] = [nx, ny];
    n.chaseSteps = s.chaseSteps + 1;
    n.hunt = [...s.hunt] as [number, number];
    n.hunt[s.it] += 1;
    n.steps = s.steps - 1;
    if (n.chaseSteps >= TAG_CHASE_LIMIT) {
      endChase(n, false);
    } else if (n.steps <= 0) {
      n.turn = other(seat);
      n.steps = n.turn === n.it ? 2 : 1;
    }
    return { state: n };
  },

  result,
  view: (s) => s,

  bot(s, seat, rng) {
    if (result(s) || s.turn !== seat) return null;
    const legal = legalDirs(s, seat);
    if (legal.length === 0) return { pass: true };
    const opp = s.pos[other(seat)];
    const [x, y] = s.pos[seat];
    const scored = legal.map((d) => {
      const to: [number, number] = [x + D[d][0], y + D[d][1]];
      const isTag = to[0] === opp[0] && to[1] === opp[1];
      const dist = isTag ? 0 : gridDist(to, opp);
      return { d, score: (seat === s.it ? -dist : dist) + (isTag ? 100 : 0) + rng() * 0.4 };
    });
    scored.sort((a, b) => b.score - a.score);
    return { dir: scored[0].d };
  },
};
export { pickOne };
