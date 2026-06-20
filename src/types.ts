export type Grade = "regular" | "mid_grade" | "premium" | "diesel";

export const grades: Grade[] = ["regular", "mid_grade", "premium", "diesel"];

export type Bucket = {
  start: Date;
  end: Date;
};

export type Scope =
  | { type: "national" }
  | { type: "state"; state: string }
  | { type: "metro"; state?: string; metro: string };
