import { Bucket } from "./types.js";

const dayMs = 24 * 60 * 60 * 1000;

export function parseDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`invalid date: ${value}`);
  return date;
}

export function dateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function weeklyBuckets(start: Date, count: number): Bucket[] {
  return Array.from({ length: count }, (_, i) => {
    const bucketStart = new Date(start.getTime() + i * 7 * dayMs);
    return { start: bucketStart, end: new Date(bucketStart.getTime() + 7 * dayMs) };
  });
}

export function monthlyBuckets(start: Date, count: number): Bucket[] {
  return Array.from({ length: count }, (_, i) => {
    const bucketStart = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, start.getUTCDate()));
    const bucketEnd = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i + 1, start.getUTCDate()));
    return { start: bucketStart, end: bucketEnd };
  });
}

export function rangeBucket(from: Date, to: Date): Bucket[] {
  if (to <= from) throw new Error("to must be after from");
  return [{ start: from, end: to }];
}
