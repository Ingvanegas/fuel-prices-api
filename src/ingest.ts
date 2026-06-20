import { GetObjectCommand, ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { parse } from "csv-parse/sync";
import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { Readable } from "node:stream";
import { config } from "./config.js";
import { pool, closeDb } from "./db.js";
import { migrate } from "./migrate.js";

type CsvRow = {
  "State-Name": string;
  "State-Abbreviation": string;
  "Metro-Name": string;
  Regular: string;
  "Mid-Grade": string;
  Premium: string;
  Diesel: string;
  Currency: string;
  Unit: string;
  Date: string;
};

function toNumber(value: string) {
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error(`invalid price: ${value}`);
  return number;
}

async function streamToString(stream: Readable) {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

async function readAwsCredentials() {
  const text = await readFile(resolve(config.awsCredentialsFile), "utf8");
  const [row] = parse(text, { columns: true, bom: true, skip_empty_lines: true }) as Record<string, string>[];
  return {
    accessKeyId: row["Access key ID"],
    secretAccessKey: row["Secret access key"]
  };
}

async function s3Client() {
  return new S3Client({
    region: config.awsRegion,
    credentials: await readAwsCredentials()
  });
}

async function importCsv(name: string, text: string) {
  const rows = parse(text, { columns: true, bom: true, skip_empty_lines: true }) as CsvRow[];
  let imported = 0;

  await pool.query("begin");
  try {
    for (const row of rows) {
      const metroResult = await pool.query<{ id: string }>(
        `insert into metros (state_name, state_abbr, metro_name)
         values ($1, $2, $3)
         on conflict (state_abbr, metro_name)
         do update set state_name = excluded.state_name
         returning id`,
        [row["State-Name"], row["State-Abbreviation"], row["Metro-Name"]]
      );

      await pool.query(
        `insert into fuel_prices
         (metro_id, reading_date, regular, mid_grade, premium, diesel, currency, unit)
         values ($1, $2, $3, $4, $5, $6, $7, $8)
         on conflict (metro_id, reading_date)
         do update set
           regular = excluded.regular,
           mid_grade = excluded.mid_grade,
           premium = excluded.premium,
           diesel = excluded.diesel,
           currency = excluded.currency,
           unit = excluded.unit,
           imported_at = now()`,
        [
          metroResult.rows[0].id,
          row.Date,
          toNumber(row.Regular),
          toNumber(row["Mid-Grade"]),
          toNumber(row.Premium),
          toNumber(row.Diesel),
          row.Currency,
          row.Unit
        ]
      );
      imported++;
    }
    await pool.query("commit");
  } catch (err) {
    await pool.query("rollback");
    throw err;
  }

  return { file: name, rows: imported };
}

export async function ingestLocalFile(path: string) {
  const text = await readFile(resolve(path), "utf8");
  return importCsv(basename(path), text);
}

export async function ingestS3() {
  const client = await s3Client();
  const listed = await client.send(new ListObjectsV2Command({ Bucket: config.s3Bucket }));
  const keys = (listed.Contents ?? []).map((item) => item.Key).filter((key): key is string => !!key && key.endsWith(".csv"));
  const results = [];

  for (const key of keys) {
    const object = await client.send(new GetObjectCommand({ Bucket: config.s3Bucket, Key: key }));
    const text = await streamToString(object.Body as Readable);
    results.push(await importCsv(key, text));
  }

  return results;
}

export async function ingest(source = process.env.INGEST_SOURCE ?? "s3") {
  await migrate();
  if (source === "sample") return [await ingestLocalFile("sample-data/2025-12-30.csv")];
  return ingestS3();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  ingest(process.argv[2])
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .finally(closeDb)
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    });
}
