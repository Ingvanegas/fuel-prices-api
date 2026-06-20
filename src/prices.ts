import { pool } from "./db.js";
import { Bucket, Grade, Scope } from "./types.js";
import { dateOnly } from "./buckets.js";

const gradeSql: Record<Grade, string> = {
  regular: "regular",
  mid_grade: "mid_grade",
  premium: "premium",
  diesel: "diesel"
};

function scopeWhere(scope: Scope) {
  if (scope.type === "national") return { sql: "", values: [] };
  if (scope.type === "state") return { sql: "and m.state_abbr = $3", values: [scope.state.toUpperCase()] };
  if (scope.state) return { sql: "and m.state_abbr = $3 and m.metro_name = $4", values: [scope.state.toUpperCase(), scope.metro] };
  return { sql: "and m.metro_name = $3", values: [scope.metro] };
}

export async function queryPrices(buckets: Bucket[], grades: Grade[], scope: Scope) {
  const output = [];

  for (const bucket of buckets) {
    const scoped = scopeWhere(scope);
    const select = grades.map((grade) => `avg(fp.${gradeSql[grade]})::float as ${grade}`).join(", ");
    const result = await pool.query(
      `select ${select}, count(*)::int as points
       from fuel_prices fp
       join metros m on m.id = fp.metro_id
       where fp.reading_date >= $1
       and fp.reading_date < $2
       ${scoped.sql}`,
      [dateOnly(bucket.start), dateOnly(bucket.end), ...scoped.values]
    );

    const row = result.rows[0];
    output.push({
      start: bucket.start.toISOString(),
      end: bucket.end.toISOString(),
      points: row.points,
      prices: Object.fromEntries(grades.map((grade) => [grade, row[grade] === null ? null : Number(row[grade].toFixed(3))]))
    });
  }

  return output;
}
