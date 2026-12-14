import { Issue } from "../models/index.js";
import { CLOSED } from "../utils/constants.js";

const STOP = new Set("a an the is are was in on at of to and or not no it this that with for from my there has have been very room".split(" "));
export const normalize = (s = "") => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const compact = (s) => normalize(s)
  .replace(/\b(blk)\b/g, "block")
  .replace(/\b(bldg)\b/g, "building")
  .replace(/\b(block|room|building|no)\b/g, "")
  .replace(/\s+/g, "");
const tokens = (s) => new Set(normalize(s).split(" ").filter((w) => w.length > 1 && !STOP.has(w)).map((w) => w.replace(/s$/, "")));

export function similarity(a, b) {
  const x = tokens(a), y = tokens(b);
  if (!x.size || !y.size) return 0;
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared / (x.size + y.size - shared);
}

// Deterministic matching: same category and building, compatible room, similar wording.
export function matchScore(input, issue) {
  if (compact(input.location.building) !== compact(issue.location.building)) return 0;
  const a = compact(input.location.room), b = compact(issue.location.room);
  if (a && b && a !== b) return 0;
  const text = similarity(input.title, issue.title) * 0.65 + similarity(input.description, issue.description) * 0.35;
  return text + (a && a === b ? 0.25 : 0);
}

export async function findDuplicates(input) {
  const open = await Issue.find({ category: input.category, status: { $nin: CLOSED } }).sort({ createdAt: -1 }).limit(500);
  return open.map((issue) => ({ issue, score: matchScore(input, issue) }))
    .filter((m) => m.score >= 0.32).sort((a, b) => b.score - a.score).slice(0, 5).map((m) => m.issue);
}
