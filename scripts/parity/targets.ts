import { arrayTargets } from "./targets/arrays";
import { collectionTargets } from "./targets/collections";
import { graphTargets } from "./targets/graphs";
import { linkedTargets } from "./targets/linked";
import { recursionTargets } from "./targets/recursion";
import { searchSortTargets } from "./targets/search-sort";
import { treeTargets } from "./targets/trees";
import type { ParityTarget } from "./types";

export const TARGETS: ParityTarget<any>[] = [...searchSortTargets, ...arrayTargets, ...linkedTargets, ...collectionTargets, ...treeTargets, ...graphTargets, ...recursionTargets];
