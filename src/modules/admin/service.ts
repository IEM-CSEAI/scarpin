import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { DatabaseError } from "pg";
import type { z } from "zod";
import { domains, problemStatements } from "../../db/schema";
import {
  type CatalogueTransaction,
  withCatalogueWrite,
} from "../catalogue/cache";
import { aimlDomain, aimlProblems } from "./aiml-problems";
import { type AdminActor, auditCatalogue } from "./audit";
import type {
  createDomainInput,
  createProblemInput,
  updateDomainInput,
  updateProblemInput,
} from "./schema";

const domainFields = {
  id: domains.id,
  name: domains.name,
  slug: domains.slug,
  description: domains.description,
  isPublished: domains.isPublished,
};
const problemFields = {
  id: problemStatements.id,
  domainId: problemStatements.domainId,
  title: problemStatements.title,
  description: problemStatements.description,
  referenceCode: problemStatements.referenceCode,
  isPublished: problemStatements.isPublished,
};

const outcomes = {
  DOMAIN_NOT_FOUND: { status: 404, message: "Domain not found." },
  PROBLEM_NOT_FOUND: { status: 404, message: "Problem statement not found." },
  DOMAIN_SLUG_IN_USE: {
    status: 409,
    message: "A domain already uses this slug.",
  },
  PROBLEM_CODE_IN_USE: {
    status: 409,
    message: "A problem statement already uses this number.",
  },
} as const;

export class CatalogueMutationError extends Error {
  readonly status;
  constructor(readonly code: keyof typeof outcomes) {
    super(outcomes[code].message);
    this.status = outcomes[code].status;
  }
}

function existing<Row>(
  row: Row | undefined,
  code: "DOMAIN_NOT_FOUND" | "PROBLEM_NOT_FOUND",
) {
  if (!row) throw new CatalogueMutationError(code);
  return row;
}

async function write<T>(mutate: (tx: CatalogueTransaction) => Promise<T>) {
  try {
    return await withCatalogueWrite(mutate);
  } catch (error) {
    const cause =
      error instanceof DatabaseError
        ? error
        : error instanceof Error
          ? error.cause
          : undefined;
    if (cause instanceof DatabaseError) {
      if (
        cause.code === "23505" &&
        cause.constraint === "domains_slug_unique"
      ) {
        throw new CatalogueMutationError("DOMAIN_SLUG_IN_USE");
      }
      if (
        cause.code === "23505" &&
        cause.constraint === "problem_statements_reference_code_unique"
      ) {
        throw new CatalogueMutationError("PROBLEM_CODE_IN_USE");
      }
      if (
        cause.code === "23503" &&
        cause.constraint === "problem_statements_domain_id_domains_id_fk"
      ) {
        throw new CatalogueMutationError("DOMAIN_NOT_FOUND");
      }
    }
    throw error;
  }
}

export function createDomain(
  actor: AdminActor,
  input: z.output<typeof createDomainInput>,
) {
  return write(async (tx) => {
    const [domain] = await tx
      .insert(domains)
      .values(input)
      .returning(domainFields);
    await auditCatalogue(tx, actor, "catalogue.create", "domain", domain.id);
    return domain;
  });
}

export function updateDomain(
  actor: AdminActor,
  id: string,
  input: z.output<typeof updateDomainInput>,
) {
  return write(async (tx) => {
    const [updated] = await tx
      .update(domains)
      .set(input)
      .where(eq(domains.id, id))
      .returning(domainFields);
    const domain = existing(updated, "DOMAIN_NOT_FOUND");
    await auditCatalogue(tx, actor, "catalogue.update", "domain", domain.id, {
      fields: Object.keys(input).sort(),
    });
    return domain;
  });
}

export function createProblem(
  actor: AdminActor,
  input: z.output<typeof createProblemInput>,
) {
  return write(async (tx) => {
    const [problem] = await tx
      .insert(problemStatements)
      .values(input)
      .returning(problemFields);
    await auditCatalogue(
      tx,
      actor,
      "catalogue.create",
      "problem_statement",
      problem.id,
    );
    return problem;
  });
}

export function updateProblem(
  actor: AdminActor,
  id: string,
  input: z.output<typeof updateProblemInput>,
) {
  return write(async (tx) => {
    const [updated] = await tx
      .update(problemStatements)
      .set(input)
      .where(eq(problemStatements.id, id))
      .returning(problemFields);
    const problem = existing(updated, "PROBLEM_NOT_FOUND");
    await auditCatalogue(
      tx,
      actor,
      "catalogue.update",
      "problem_statement",
      problem.id,
      {
        fields: Object.keys(input).sort(),
      },
    );
    return problem;
  });
}

export function importAimlCatalogue(actor: AdminActor) {
  return write(async (tx) => {
    const [storedDomain] = await tx
      .select(domainFields)
      .from(domains)
      .where(eq(domains.slug, aimlDomain.slug));
    let domainId: string;
    if (storedDomain) {
      domainId = storedDomain.id;
      if (!storedDomain.isPublished) {
        await tx
          .update(domains)
          .set({ isPublished: true })
          .where(eq(domains.id, domainId));
        await auditCatalogue(
          tx,
          actor,
          "catalogue.publish",
          "domain",
          domainId,
          {
            isPublished: true,
          },
        );
      }
    } else {
      const [domain] = await tx
        .insert(domains)
        .values({ ...aimlDomain, isPublished: true })
        .returning({ id: domains.id });
      domainId = domain.id;
      await auditCatalogue(tx, actor, "catalogue.create", "domain", domainId, {
        isPublished: true,
      });
    }

    const rows = await tx
      .select(problemFields)
      .from(problemStatements)
      .where(
        inArray(
          sql<string>`lower(${problemStatements.referenceCode})`,
          aimlProblems.map(({ referenceCode }) => referenceCode.toLowerCase()),
        ),
      );
    const byCode = new Map(
      rows.map((row) => [row.referenceCode.toLowerCase(), row]),
    );
    let created = 0;
    let published = 0;

    for (const problem of aimlProblems) {
      const current = byCode.get(problem.referenceCode.toLowerCase());
      if (current) {
        if (
          current.domainId !== domainId ||
          current.title !== problem.title ||
          current.description !== problem.description
        ) {
          // A number collision must not overwrite another team's challenge.
          throw new CatalogueMutationError("PROBLEM_CODE_IN_USE");
        }
        if (!current.isPublished) {
          await tx
            .update(problemStatements)
            .set({ isPublished: true })
            .where(eq(problemStatements.id, current.id));
          await auditCatalogue(
            tx,
            actor,
            "catalogue.publish",
            "problem_statement",
            current.id,
            { isPublished: true },
          );
          published++;
        }
        continue;
      }

      const [added] = await tx
        .insert(problemStatements)
        .values({ ...problem, domainId, isPublished: true })
        .returning({ id: problemStatements.id });
      await auditCatalogue(
        tx,
        actor,
        "catalogue.create",
        "problem_statement",
        added.id,
        { isPublished: true },
      );
      created++;
    }
    return {
      domainId,
      created,
      published,
      unchanged: aimlProblems.length - created - published,
    };
  });
}

export function setDomainPublication(
  actor: AdminActor,
  id: string,
  isPublished: boolean,
) {
  return write(async (tx) => {
    const [changed] = await tx
      .update(domains)
      .set({ isPublished })
      .where(and(eq(domains.id, id), ne(domains.isPublished, isPublished)))
      .returning(domainFields);

    if (!changed) {
      const [domain] = await tx
        .select(domainFields)
        .from(domains)
        .where(eq(domains.id, id));
      return existing(domain, "DOMAIN_NOT_FOUND");
    }

    await auditCatalogue(
      tx,
      actor,
      isPublished ? "catalogue.publish" : "catalogue.unpublish",
      "domain",
      id,
      { isPublished },
    );
    return changed;
  });
}

export function setProblemPublication(
  actor: AdminActor,
  id: string,
  isPublished: boolean,
) {
  return write(async (tx) => {
    const [changed] = await tx
      .update(problemStatements)
      .set({ isPublished })
      .where(
        and(
          eq(problemStatements.id, id),
          ne(problemStatements.isPublished, isPublished),
        ),
      )
      .returning(problemFields);

    if (!changed) {
      const [problem] = await tx
        .select(problemFields)
        .from(problemStatements)
        .where(eq(problemStatements.id, id));
      return existing(problem, "PROBLEM_NOT_FOUND");
    }

    await auditCatalogue(
      tx,
      actor,
      isPublished ? "catalogue.publish" : "catalogue.unpublish",
      "problem_statement",
      id,
      { isPublished },
    );
    return changed;
  });
}
