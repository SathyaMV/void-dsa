import { describe, expect, it } from "vitest";
import { findProblem, PROBLEMS } from "../../src/algorithms/catalog";
import { CATEGORIES, TOPICS } from "../../src/content/topics";

describe("learning content", () => {
  it("every category lists existing topics", () => {
    for (const c of CATEGORIES) for (const id of c.topics) expect(TOPICS[id], `${c.id}/${id}`).toBeDefined();
  });

  it("covers every topic from the learning plan", () => {
    const titles = Object.values(TOPICS).map((t) => t.title);
    for (const t of ["Time Complexity", "Space Complexity", "Big O Notation", "Recursion", "Iteration", "Arrays", "Strings", "Linked Lists", "Stacks", "Queues", "Hash Maps", "Sets", "Trees", "Binary Search Trees", "Heaps", "Graphs", "Tries", "Linear Search", "Binary Search", "Bubble Sort", "Selection Sort", "Insertion Sort", "Merge Sort", "Quick Sort", "Breadth-First Search", "Depth-First Search", "Two Pointers", "Sliding Window", "Prefix Sum", "Hashing", "Backtracking", "Greedy Algorithms", "Dynamic Programming"])
      expect(titles).toContain(t);
  });

  it("every topic link points at a real problem and approach", () => {
    for (const t of Object.values(TOPICS)) {
      expect(t.links.length, t.id).toBeGreaterThan(0);
      for (const l of t.links) {
        const p = findProblem(l.problemId);
        expect(p, `${t.id} → ${l.problemId}`).toBeDefined();
        expect(p!.approaches.some((a) => a.id === l.approachId), `${t.id} → ${l.problemId}/${l.approachId}`).toBe(true);
      }
    }
  });

  it("every lesson has all sections filled in", () => {
    for (const t of Object.values(TOPICS)) {
      expect(t.lesson.concept.length, t.id).toBeGreaterThan(60);
      expect(t.lesson.analogy.length, t.id).toBeGreaterThan(20);
      expect(t.lesson.how.length, t.id).toBeGreaterThanOrEqual(3);
      expect(t.lesson.mistakes.length, t.id).toBeGreaterThanOrEqual(2);
      expect(t.lesson.practice.length, t.id).toBeGreaterThanOrEqual(2);
    }
  });

  it("every approach is reachable from some topic", () => {
    const linked = new Set(Object.values(TOPICS).flatMap((t) => t.links.map((l) => `${l.problemId}/${l.approachId}`)));
    for (const p of PROBLEMS) for (const a of p.approaches) expect(linked.has(`${p.id}/${a.id}`), `${p.id}/${a.id}`).toBe(true);
  });

  it("approach ids are unique within each problem", () => {
    for (const p of PROBLEMS) expect(new Set(p.approaches.map((a) => a.id)).size).toBe(p.approaches.length);
  });
});
