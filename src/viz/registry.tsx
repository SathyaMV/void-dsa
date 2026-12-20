import type { ComponentType } from "react";
import type { Speed } from "../engine/player";
import type { Structure } from "../engine/types";
import { ArrayView } from "./array/ArrayView";

export interface VizProps<S extends Structure = Structure> {
  structure: S;
  /** Element ids to emphasise (from the current or hovered step). */
  focus: ReadonlySet<string>;
  /** True when focus comes from hovering a line rather than the current step. */
  preview: boolean;
  speed: Speed;
}

type Registry = { [K in Structure["kind"]]: ComponentType<VizProps<Extract<Structure, { kind: K }>>> };

/**
 * One renderer per structure kind. Adding a data structure = add its state type
 * to the Structure union, write a component, register it here. TypeScript makes
 * this object fail to compile until every kind has a renderer.
 */
export const VISUALIZERS: Registry = {
  array: ArrayView,
};

export function StructureView(props: VizProps) {
  const View = VISUALIZERS[props.structure.kind] as ComponentType<VizProps>;
  return <View {...props} />;
}
