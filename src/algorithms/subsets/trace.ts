import { Recorder } from "../../engine/recorder";
import type { Op, Trace, VarEntry } from "../../engine/types";
import { arrayStruct, assign, checkOp, type LoopState, loopVarS, ret, vars } from "../kit";
import { CallTree } from "../calltree";
import type { SubsetInput } from "../problems/recursion";

export function traceSubsets({ nums }: SubsetInput): Trace {
  const r = new Recorder();
  const ct = new CallTree();
  let result: number[][] | undefined;
  let path: number[] | undefined;
  let calls = 0;
  const fmt = (p: number[]) => `{${p.join(",")}}`;
  const snap = (stepId: string, locals: Record<string, VarEntry>, o: Op[], focus: string[]) =>
    r.step(stepId, {
      vars: locals,
      ops: o,
      focus,
      viz: {
        structures: [
          ...ct.structures("decision tree (each node = the path so far)"),
          arrayStruct({ id: "path", label: "path", values: path ? [...path] : [], emptyText: path ? "empty" : "not created yet" }),
          arrayStruct({ id: "result", label: "result", values: result ? result.map(fmt) : [], emptyText: result ? "empty" : "not created yet" }),
        ],
        badges: [],
        stats: [{ label: "Calls", value: calls }, { label: "Subsets", value: result?.length ?? 0 }, { label: "Depth", value: ct.stack.length }],
      },
    });
  const shared = () => vars({ nums: [[...nums], "int[]"], path: [path ? [...path] : undefined, "list<int>"], result: [result ? result.map((x) => [...x]) : undefined, "list<int[]>"] });

  const backtrack = (start: number) => {
    r.call("backtrack", { start });
    const id = ct.push(fmt(path as number[]));
    calls++;
    let i: number | undefined, pyI: number | undefined, iS: LoopState = "none";
    const L = () => ({ ...shared(), ...vars({ start: [start, "int"], i: loopVarS(i, pyI, iS) }) });
    snap("bt-enter", L(), [{ type: "call", fn: "backtrack" }], [`node:${id}`]);
    result!.push([...(path as number[])]);
    snap("record", L(), assign("result"), [`result[${result!.length - 1}]`, `node:${id}`]);
    for (i = start; ; i++) {
      const h = i < nums.length;
      iS = h ? "loop" : "check-fail";
      if (h) pyI = i;
      snap("loop", L(), [checkOp(`${i} < ${nums.length}`, h)], [`node:${id}`]);
      if (!h) break;
      path!.push(nums[i] as number);
      snap("choose", L(), assign("path"), [`path[${path!.length - 1}]`]);
      snap("explore", L(), [{ type: "call", fn: "backtrack" }], [`node:${id}`]);
      backtrack(i + 1);
      path!.pop();
      snap("undo", L(), assign("path"), ["array:path"]);
    }
    ct.pop();
    r.ret();
  };

  r.call("subsets", { nums: [...nums] });
  snap("enter", shared(), [{ type: "call", fn: "subsets" }], []);
  result = [];
  snap("init-result", shared(), assign("result"), ["array:result"]);
  path = [];
  snap("init-path", shared(), assign("path"), ["array:path"]);
  snap("call", shared(), [{ type: "call", fn: "backtrack" }], []);
  backtrack(0);
  snap("return", shared(), [ret(result.map((x) => [...x]))], ["array:result"]);
  r.ret();
  return r.finish(result.map((x) => [...x]));
}
