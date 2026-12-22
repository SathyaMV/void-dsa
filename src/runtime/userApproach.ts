/**
 * Wraps the learner's code as an Approach so the existing panels can show it:
 * every non-blank line is a step ("L12"), and explanations are generated from
 * what the line actually did at that moment.
 */
import type { AnyApproach, Complexity, StepDef } from "../algorithms/types";
import type { ParsedSource } from "../engine/source";
import type { LanguageId, TraceEvent, Value } from "../engine/types";
import { formatRValue, isRefValue } from "../engine/format";
import { conditionText, lineOfStep, stepIdOf } from "./toTrace";

export function userSource(code: string, lang: LanguageId): ParsedSource {
  const lines = code.replace(/\r\n/g, "\n").replace(/\n+$/, "").split("\n");
  const lineOf: Record<string, number> = {};
  const rangeOf: Record<string, [number, number]> = {};
  const stepsOn: Record<number, string[]> = {};
  const comment = lang === "python" ? /^\s*#/ : /^\s*(\/\/|\/\*|\*)/;
  lines.forEach((l, i) => {
    const n = i + 1;
    if (!l.trim() || comment.test(l) || /^\s*[{}]\s*$/.test(l)) return;
    const id = stepIdOf(n);
    lineOf[id] = n;
    rangeOf[id] = [n, n];
    stepsOn[n] = [id];
  });
  return { code: lines.join("\n"), lineOf, rangeOf, stepsOn, startsOn: stepsOn };
}

const fmt = (v: Value | undefined, lang: LanguageId) => (v === undefined ? "nothing" : formatRValue(v, lang));
const short = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function whyFor(lineText: string, lang: LanguageId): string {
  const t = lineText.trim();
  if (/^(if|elif|else if|} else if)\b/.test(t)) return "An if statement runs its block only when the condition is true.";
  if (/^(else|} else)\b/.test(t)) return "else runs when the earlier conditions were all false.";
  if (/^while\b/.test(t)) return "A while loop repeats its block as long as the condition stays true.";
  if (/^for\b/.test(t)) return lang === "python" ? "A for loop runs its block once for each item." : "A for loop repeats its block, updating the loop variable each time, until the condition is false.";
  if (/^return\b/.test(t)) return "return ends the function and hands a value back to the caller.";
  if (/^(def|function|public|private|static|protected)\b/.test(t) || /^\w[\w<>[\], ]*\s+\w+\s*\([^;]*\)\s*\{?$/.test(t)) return "A function definition: its body runs each time it is called.";
  if (/^(break)\b/.test(t)) return "break leaves the innermost loop right away.";
  if (/^(continue)\b/.test(t)) return "continue skips to the next round of the loop.";
  if (/(print|console\.log|System\.out)/.test(t)) return "Prints a value to the output panel.";
  if (/[^=!<>]=[^=]/.test(t)) return "An assignment: the right side is computed, then stored in the variable on the left.";
  return "This is your own code, so there's no prepared explanation for it. The variables and the visualization show exactly what it did.";
}

/** `x = expr`, `int x = expr;`, `x += 1`, `self.count += 1`... */
function matchAssignment(t: string, lang: LanguageId): { target: string; op: string; expr: string } | null {
  const body = t.replace(/;\s*$/, "");
  const re = lang === "python" ? /^([A-Za-z_][\w.]*(?:\[[^\]]+\])?)\s*(=|\+=|-=|\*=|\/\/=|\/=|%=)\s*(.+)$/ : /^(?:(?:final\s+)?(?:let|const|var|[A-Za-z_][\w<>[\],\s]*?)\s+)?([A-Za-z_][\w.]*(?:\[[^\]]+\])?)\s*(=|\+=|-=|\*=|\/=|%=)\s*(.+)$/;
  const m = re.exec(body);
  if (!m || /^(if|while|for|return|else)\b/.test(body) || /[=!<>]=/.test(m[2] === "=" ? body.slice(0, body.indexOf(m[2]!)) : "")) return null;
  if (body.includes(",") && lang !== "python" && /^(int|long|double|let|var|const)\s+\w+\s*=.*,\s*\w+\s*=/.test(body)) return null;
  if (lang === "python" && /^[\w\s,]+=/.test(body) && body.split("=")[0]!.includes(",")) return null;
  return { target: m[1]!, op: m[2]!, expr: m[3]!.trim() };
}

/** "arr[3] becomes 9 (was 4)" style sentences for list changes. */
function listChanges(name: string, from: Value, to: Value, lang: LanguageId): string | null {
  const a = from as { $t?: string; items?: Value[] } | null;
  const b = to as { $t?: string; items?: Value[] } | null;
  if (!a || !b || a.$t !== "list" || b.$t !== "list" || !a.items || !b.items) return null;
  if (a.items.length !== b.items.length) return b.items.length > a.items.length ? `\`${name}\` grows to ${b.items.length} item${b.items.length === 1 ? "" : "s"}.` : `\`${name}\` shrinks to ${b.items.length} item${b.items.length === 1 ? "" : "s"}.`;
  const diff = b.items.map((x, i) => (JSON.stringify(x) !== JSON.stringify(a.items![i]) ? i : -1)).filter((i) => i >= 0);
  if (!diff.length) return null;
  if (diff.length === 2 && JSON.stringify(b.items[diff[0]!]) === JSON.stringify(a.items[diff[1]!])) return `\`${name}[${diff[0]}]\` and \`${name}[${diff[1]}]\` swap places.`;
  return diff
    .slice(0, 3)
    .map((i) => `\`${name}[${i}]\` becomes ${fmt(b.items![i], lang)} (was ${fmt(a.items![i], lang)}).`)
    .join(" ");
}

export function explainUserEvent(e: TraceEvent, lineText: string, lang: LanguageId, events: readonly TraceEvent[]): string {
  const parts: string[] = [];
  const ret = e.ops.find((o) => o.type === "return");
  const check = e.ops.find((o) => o.type === "check");
  if (ret && ret.type === "return") {
    const caller = e.callStack[e.callStack.length - 2];
    const nothing = ret.value === null && /^\s*}?\s*$|^\s*(return\s*;?|return None)\s*$/.test(lineText) === false && !/\breturn\b/.test(lineText);
    parts.push(nothing ? `${e.callStack[e.callStack.length - 1]?.fn ?? "The function"} ends${caller ? ` and goes back to ${caller.fn}` : ""}.` : `Returns ${fmt(ret.value, lang)}${caller ? ` to ${caller.fn}` : ""}.`);
    return parts.join(" ");
  }
  if ((e as { finish?: boolean }).finish) parts.push("The call returned, so this line finishes.");
  if (check && check.type === "check") {
    const t = lineText.trim();
    const loop = /^(while|for|do|\} while)\b/.test(t);
    parts.push(`\`${short(check.text, 50)}\` is ${check.result ? (lang === "python" ? "True" : "true") : lang === "python" ? "False" : "false"}, so ${check.result ? (loop ? "the loop body runs again" : "the block below runs") : loop ? "the loop ends" : "the block is skipped"}.`);
  }
  // What the line did. Scalar changes are listed under the explanation, so describe the expression instead.
  const t = lineText.trim();
  const assign = matchAssignment(t, lang);
  const changes = e.changed.filter((c) => c.name !== "this" && c.name !== "self");
  if (assign && !check) {
    const x = `\`${assign.target}\``;
    const v = `\`${short(assign.expr, 44)}\``;
    const simple = /^-?\d+(\.\d+)?$/.test(assign.expr) || /^["'].*["']$/.test(assign.expr) || /^(true|false|null|None|True|False)$/.test(assign.expr);
    const how: Record<string, string> = {
      "=": simple ? `Stores ${assign.expr} in ${x}.` : /^[\w.]+$/.test(assign.expr) ? `Copies ${v} into ${x}.` : `Computes ${v} and stores the result in ${x}.`,
      "+=": `Adds ${v} to ${x}.`,
      "-=": `Subtracts ${v} from ${x}.`,
      "*=": `Multiplies ${x} by ${v}.`,
      "/=": `Divides ${x} by ${v}.`,
      "//=": `Divides ${x} by ${v} (integer division).`,
      "%=": `Replaces ${x} with its remainder after dividing by ${v}.`,
    };
    parts.push(how[assign.op] ?? `Updates ${x}.`);
  } else if (/^for\b/.test(t) && !check && changes.length) parts.push(`Moves the loop on: ${changes.map((c) => `\`${c.name}\``).join(", ")} ${changes.length === 1 ? "is" : "are"} updated.`);
  else if (/^for\b/.test(t) && lang === "python" && !changes.length && !check) parts.push("The loop has no more items, so it ends.");
  // Lists, maps and objects: say exactly what changed inside them.
  for (const c of changes.slice(0, 3)) {
    if (c.from !== undefined && c.to !== undefined && isRefValue(c.to)) {
      const lc = listChanges(c.name, c.from, c.to, lang);
      if (lc) parts.push(lc);
    }
  }
  if (/(print\s*\(|console\.log|System\.out\.print)/.test(t)) parts.push("Prints to the Output tab.");
  const next = events[e.index + 1];
  if (next && next.callStack.length > e.callStack.length) {
    const callee = next.callStack[next.callStack.length - 1]!;
    const args = Object.entries(callee.args)
      .map(([k, v]) => `${k} = ${short(fmt(v, lang), 24)}`)
      .join(", ");
    parts.push(`Calls ${callee.fn}(${args}). Step forward to go inside.`);
  }
  if (!parts.length) {
    const t = lineText.trim();
    if (/^(def|function)\b/.test(t) || /\)\s*\{$/.test(t)) parts.push("The function starts with its arguments shown in the variables panel.");
    else parts.push(`Runs line ${lineOfStep(e.stepId)}.`);
  }
  return parts.join(" ");
}

const OWN_COMPLEXITY: Complexity = {
  best: "?",
  average: "?",
  worst: "?",
  space: "?",
  why: "This is your own code, so its complexity isn't analyzed automatically. Run it on small and large inputs and watch how the step count grows.",
};

export interface UserApproachInfo {
  id: string;
  label: string;
  summary: string;
  code: string;
  lang: LanguageId;
  base: AnyApproach | null;
}

export function userApproach(info: UserApproachInfo): AnyApproach {
  const src = userSource(info.code, info.lang);
  const lines = src.code.split("\n");
  const steps = new Proxy({} as Record<string, StepDef<unknown>>, {
    get: (_t, id: string | symbol): StepDef<unknown> | undefined => {
      if (typeof id !== "string" || !/^L\d+$/.test(id)) return undefined;
      const lineText = lines[lineOfStep(id) - 1] ?? "";
      return {
        label: short(lineText.trim() || `Line ${lineOfStep(id)}`, 56),
        why: whyFor(lineText, info.lang),
        explain: (e, ctx) => explainUserEvent(e, lineText, ctx.lang, ctx.events),
      };
    },
  });
  const sources = { ...(info.base?.sources ?? { javascript: src, java: src, python: src }), [info.lang]: src } as AnyApproach["sources"];
  return {
    id: info.id,
    label: info.label,
    summary: info.summary,
    sources,
    steps,
    complexity: info.base ? { ...info.base.complexity, why: `${info.base.complexity.why} (This describes the original code; your edits may change it.)` } : OWN_COMPLEXITY,
    run: () => {
      throw new Error("User code runs asynchronously.");
    },
  };
}

export { conditionText };
