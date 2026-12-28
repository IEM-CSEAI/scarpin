import { and, asc, eq, ilike, or } from "drizzle-orm";
import type { z } from "zod";
import { getDatabase } from "../../db";
import { domains, problemStatements } from "../../db/schema";
import { cachedList } from "./cache";
import {
  domainPage,
  type domainsQuery,
  problemPage,
  type problemsQuery,
} from "./schema";

function pageOf<Item>(rows: Item[], page: number, limit: number) {
  return {
    items: rows.slice(0, limit),
    page,
    limit,
    hasMore: rows.length > limit,
  };
}

export async function listDomains({
  page,
  limit,
}: z.output<typeof domainsQuery>) {
  return cachedList(["domains", page, limit], domainPage, async () => {
    const rows = await getDatabase()
      .db.select({
        id: domains.id,
        name: domains.name,
        slug: domains.slug,
        description: domains.description,
      })
      .from(domains)
      .where(eq(domains.isPublished, true))
      .orderBy(asc(domains.createdAt), asc(domains.id))
      .limit(limit + 1)
      .offset((page - 1) * limit);
    return pageOf(rows, page, limit);
  });
}

export async function listProblems({
  page,
  limit,
  domainId,
  q,
}: z.output<typeof problemsQuery>) {
  const pattern = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : undefined;
  const load = async () => {
    const rows = await getDatabase()
      .db.select({
        id: problemStatements.id,
        domainId: problemStatements.domainId,
        title: problemStatements.title,
        description: problemStatements.description,
        referenceCode: problemStatements.referenceCode,
      })
      .from(problemStatements)
      .innerJoin(domains, eq(problemStatements.domainId, domains.id))
      .where(
        and(
          eq(problemStatements.isPublished, true),
          eq(domains.isPublished, true),
          domainId ? eq(problemStatements.domainId, domainId) : undefined,
          pattern
            ? or(
                ilike(problemStatements.referenceCode, pattern),
                ilike(problemStatements.title, pattern),
                ilike(problemStatements.description, pattern),
              )
            : undefined,
        ),
      )
      .orderBy(
        asc(problemStatements.createdAt),
        asc(problemStatements.referenceCode),
        asc(problemStatements.id),
      )
      .limit(limit + 1)
      .offset((page - 1) * limit);
    return pageOf(rows, page, limit);
  };

  // Search terms are user-generated. Leave this unbounded set of variants
  // out of Redis and keep the usual publication filters in PostgreSQL.
  if (pattern) return load();

  return cachedList(
    ["problems", "reference-order", domainId ?? null, page, limit],
    problemPage,
    load,
    {
      async shouldStore(value) {
        if (!domainId || value.items.length > 0) return true;

        // An empty page is cacheable only for a published domain.
        const [domain] = await getDatabase()
          .db.select({ id: domains.id })
          .from(domains)
          .where(and(eq(domains.id, domainId), eq(domains.isPublished, true)))
          .limit(1);
        return domain !== undefined;
      },
    },
  );
}
