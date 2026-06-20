import "dotenv/config";

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5433/fuel_prices",
  awsRegion: process.env.AWS_REGION ?? "us-east-1",
  s3Bucket: process.env.S3_BUCKET ?? "aaa-demo-task",
  awsCredentialsFile: process.env.AWS_SHARED_CREDENTIALS_FILE ?? "./key.csv"
};
