import express from "express";
import { z } from "zod";
import { weeklyBuckets, monthlyBuckets, parseDate, rangeBucket } from "./buckets.js";
import { config } from "./config.js";
import { migrate } from "./migrate.js";
import { queryPrices } from "./prices.js";
import { Grade, grades, Scope } from "./types.js";
import { ingest } from "./ingest.js";

const app = express();
app.use(express.json());

const querySchema = z.object({
  scope: z.enum(["national", "state", "metro"]).default("national"),
  state: z.string().optional(),
  metro: z.string().optional(),
  grades: z.string().default("regular"),
  bucket: z.enum(["weekly", "monthly", "range"]),
  start: z.string().optional(),
  count: z.coerce.number().int().min(1).max(60).optional(),
  from: z.string().optional(),
  to: z.string().optional()
});

function parseScope(input: z.infer<typeof querySchema>): Scope {
  if (input.scope === "national") return { type: "national" };
  if (input.scope === "state") {
    if (!input.state) throw new Error("state is required for state scope");
    return { type: "state", state: input.state };
  }
  if (!input.metro) throw new Error("metro is required for metro scope");
  return { type: "metro", state: input.state, metro: input.metro };
}

function parseGrades(value: string): Grade[] {
  const selected = value.split(",").map((item) => item.trim().toLowerCase().replace("-", "_")) as Grade[];
  for (const grade of selected) {
    if (!grades.includes(grade)) throw new Error(`invalid grade: ${grade}`);
  }
  return [...new Set(selected)];
}

function parseBuckets(input: z.infer<typeof querySchema>) {
  if (input.bucket === "weekly") {
    if (!input.start || !input.count) throw new Error("start and count are required for weekly buckets");
    return weeklyBuckets(parseDate(input.start), input.count);
  }
  if (input.bucket === "monthly") {
    if (!input.start || !input.count) throw new Error("start and count are required for monthly buckets");
    return monthlyBuckets(parseDate(input.start), input.count);
  }
  if (!input.from || !input.to) throw new Error("from and to are required for range buckets");
  return rangeBucket(parseDate(input.from), parseDate(input.to));
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/prices", async (req, res, next) => {
  try {
    const input = querySchema.parse(req.query);
    const result = await queryPrices(parseBuckets(input), parseGrades(input.grades), parseScope(input));
    res.json({ scope: parseScope(input), buckets: result });
  } catch (err) {
    next(err);
  }
});

app.post("/admin/ingest", async (req, res, next) => {
  try {
    const source = typeof req.body?.source === "string" ? req.body.source : undefined;
    res.json({ imported: await ingest(source) });
  } catch (err) {
    next(err);
  }
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : "unexpected error";
  res.status(400).json({ error: message });
});

await migrate();
app.listen(config.port, () => {
  console.log(`api running on ${config.port}`);
});
