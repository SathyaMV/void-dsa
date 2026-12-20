import type { OpsInput } from "../problems/collections";
import { traceContainerOps } from "../stack-ops/trace";

export const traceQueueOps = (i: OpsInput) => traceContainerOps(i, "queue");
