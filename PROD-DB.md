Production database migration notes

1) Revert schema changes
   - If your production DB is MySQL/Postgres, update `prisma/schema.prisma` datasource to the correct provider and restore any native types / enums removed for sqlite.

2) Set environment variables
   - In production, set `DATABASE_URL` to your production DB connection string (do not use NEXT_PUBLIC_ prefix).

3) Generate client and migrate
   - Locally or in CI:
     npm ci
     npx prisma generate
     npx prisma migrate deploy

4) Versioning
   - Keep `prisma` and `@prisma/client` versions aligned. Run `npm i prisma@latest @prisma/client@latest` and follow prisma upgrade guides for major bumps.

5) Use Data Proxy if needed
   - For serverless deployments, consider Prisma Data Proxy.
