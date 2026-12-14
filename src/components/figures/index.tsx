import type { ComponentType } from "react";
import { ActivityFigure } from "./ActivityFigure";
import { BaseWeightFigure } from "./BaseWeightFigure";
import { CompressionFigure } from "./CompressionFigure";
import { ExtremitiesFigure } from "./ExtremitiesFigure";
import { HeatLossFigure } from "./HeatLossFigure";
import { InsulatorCompareFigure } from "./InsulatorCompareFigure";
import { LayerStackFigure } from "./LayerStackFigure";
import { LoftFigure } from "./LoftFigure";
import { PointsScaleFigure } from "./PointsScaleFigure";
import { ShellMapFigure } from "./ShellMapFigure";
import { WindChillFigure } from "./WindChillFigure";
import { WindFleeceFigure } from "./WindFleeceFigure";

export const FIGURES = {
  "points-scale": PointsScaleFigure,
  "heat-loss": HeatLossFigure,
  "layer-stack": () => <LayerStackFigure mode="layers" />,
  "moisture-stack": () => <LayerStackFigure mode="moisture" />,
  "base-weight": BaseWeightFigure,
  "insulator-compare": InsulatorCompareFigure,
  "shell-map": ShellMapFigure,
  loft: LoftFigure,
  "wind-fleece": WindFleeceFigure,
  compression: CompressionFigure,
  activity: ActivityFigure,
  "wind-chill": WindChillFigure,
  extremities: ExtremitiesFigure,
} satisfies Record<string, ComponentType>;

export type FigureId = keyof typeof FIGURES;
