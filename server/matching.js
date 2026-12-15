// ─────────────────────────────────────────────────────────────
//  Skill Matching Engine
//  A "perfect swap" is when BOTH of these are true:
//     what I offer ∩ what they want   ≠ ∅   (I can teach them)
//     what they offer ∩ what I want   ≠ ∅   (they can teach me)
//  One-way matches (only one side) are still shown, ranked lower.
//  When no direct swap exists we also search for 3-way chains:
//     me → A → B → me
// ─────────────────────────────────────────────────────────────

const LEVEL = { Beginner: 1, Intermediate: 2, Expert: 3 };

function overlap(offers, wants) {
  const wantIds = new Map(wants.map(w => [w.id, w]));
  return offers.filter(o => wantIds.has(o.id)).map(o => ({ ...o, wantedLevel: wantIds.get(o.id).level }));
}

function sameCategory(offers, wants) {
  const cats = new Set(wants.map(w => w.category));
  return offers.filter(o => cats.has(o.category));
}

/**
 * Score one candidate for the current user. Returns null when unrelated.
 * Score is 0–100, explained by human readable `reasons`.
 */
export function scorePair(me, other) {
  const iTeach = overlap(me.offers, other.wants);     // skills I can teach them
  const theyTeach = overlap(other.offers, me.wants);  // skills they can teach me
  const mutual = iTeach.length > 0 && theyTeach.length > 0;

  let type, score = 0;
  const reasons = [];

  if (mutual) {
    type = 'mutual';
    score = 60;
    reasons.push(`Perfect swap — you teach ${iTeach[0].name}, they teach ${theyTeach[0].name}`);
  } else if (theyTeach.length) {
    type = 'learn';
    score = 30;
    reasons.push(`They can teach you ${theyTeach[0].name}`);
  } else if (iTeach.length) {
    type = 'teach';
    score = 22;
    reasons.push(`They want to learn ${iTeach[0].name} from you`);
  } else {
    // Related interests — same category, softer signal
    const rel = sameCategory(other.offers, me.wants);
    if (!rel.length) return null;
    type = 'related';
    score = 12;
    reasons.push(`Teaches ${rel[0].name} — related to what you want`);
  }

  // More overlapping skills → stronger exchange
  const extra = Math.max(0, iTeach.length + theyTeach.length - (mutual ? 2 : 1));
  if (extra) { score += Math.min(extra * 6, 12); reasons.push(`${extra} more skill${extra > 1 ? 's' : ''} in common`); }

  // Teacher level fit: an Expert teaching a Beginner is ideal
  const levelBonus = theyTeach.reduce((b, s) => b + (LEVEL[s.level] > LEVEL[s.wantedLevel] ? 3 : 0), 0);
  if (levelBonus) { score += Math.min(levelBonus, 6); }
  if (theyTeach.some(s => s.level === 'Expert')) reasons.push(`Expert-level teacher`);

  // Schedules overlap
  const common = me.availability.filter(d => other.availability.includes(d));
  if (common.length) { score += Math.min(common.length * 3, 9); reasons.push(`Both free on ${common.join(', ')}`); }

  // Compatible meeting mode
  if (me.mode === 'Both' || other.mode === 'Both' || me.mode === other.mode) score += 3;
  else reasons.push(`Different meeting preference (${other.mode})`);

  // Reputation
  if (other.rating.count) { score += Math.round(other.rating.avg * 1.5); reasons.push(`★ ${other.rating.avg} from ${other.rating.count} review${other.rating.count > 1 ? 's' : ''}`); }

  if (me.department && me.department === other.department) score += 2;

  return {
    type,
    score: Math.min(score, 99),
    iTeach, theyTeach,
    commonDays: common,
    reasons,
  };
}

export function findMatches(me, everyone) {
  const results = [];
  for (const other of everyone) {
    if (other.id === me.id) continue;
    const m = scorePair(me, other);
    if (m) results.push({ user: other, ...m });
  }
  results.sort((a, b) => b.score - a.score);
  return results;
}

/** 3-way chains me → A → B → me where no direct swap exists between me and A/B. */
export function findChains(me, everyone, limit = 4) {
  const others = everyone.filter(u => u.id !== me.id);
  const teaches = (a, b) => overlap(a.offers, b.wants);
  const chains = [];
  const seen = new Set();
  for (const a of others) {
    const meToA = teaches(me, a);
    if (!meToA.length) continue;
    for (const b of others) {
      if (b.id === a.id) continue;
      const aToB = teaches(a, b);
      const bToMe = teaches(b, me);
      if (!aToB.length || !bToMe.length) continue;
      const key = [a.id, b.id].join('-');
      if (seen.has(key)) continue;
      seen.add(key);
      chains.push({
        members: [me, a, b].map(u => ({ id: u.id, name: u.name, hue: u.hue, avatar: u.avatar })),
        links: [
          { from: me.name, to: a.name, skill: meToA[0].name },
          { from: a.name, to: b.name, skill: aToB[0].name },
          { from: b.name, to: me.name, skill: bToMe[0].name },
        ],
      });
    }
  }
  return chains.slice(0, limit);
}
