import type { ProfilerOnRenderCallback } from "react";

export type RenderMetrics = {
  commits: number;
  profilerSamples: number;
  totalActualMs: number;
  totalBaseMs: number;
  maxActualMs: number;
};

const EMPTY_METRICS: RenderMetrics = {
  commits: 0,
  profilerSamples: 0,
  totalActualMs: 0,
  totalBaseMs: 0,
  maxActualMs: 0,
};

let metrics = EMPTY_METRICS;

export function recordRenderCommit(): void {
  metrics = { ...metrics, commits: metrics.commits + 1 };
}

export const recordProfilerSample: ProfilerOnRenderCallback = (
  _id,
  _phase,
  actualDuration,
  baseDuration,
) => {
  metrics = {
    ...metrics,
    profilerSamples: metrics.profilerSamples + 1,
    totalActualMs: metrics.totalActualMs + actualDuration,
    totalBaseMs: metrics.totalBaseMs + baseDuration,
    maxActualMs: Math.max(metrics.maxActualMs, actualDuration),
  };
};

export function getRenderMetrics(): RenderMetrics {
  return metrics;
}

export function resetRenderMetrics(): void {
  metrics = EMPTY_METRICS;
}
