"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { domainPage, problemPage } from "@/modules/catalogue/schema";
import { errorMessage } from "./api";
import { useResource } from "./resource";

export function Catalogue() {
  const [selected, setSelected] = useState<string | null>(null);
  const [domainNumber, setDomainNumber] = useState(1);
  const [problemNumber, setProblemNumber] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [expandedProblem, setExpandedProblem] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const domains = useResource(
    `/api/domains?page=${domainNumber}&limit=12`,
    domainPage,
    { refresh },
  );
  const activeDomain = domains.data?.items.find(
    (domain) => domain.id === selected,
  );
  const filters = new URLSearchParams({
    page: String(problemNumber),
    limit: "6",
  });
  if (activeDomain) filters.set("domainId", activeDomain.id);
  if (search) filters.set("q", search);
  const problems = useResource(`/api/problems?${filters}`, problemPage, {
    refresh,
  });
  const failure = domains.error ?? problems.error;

  function changeProblemPage(page: number) {
    setProblemNumber(page);
    setExpandedProblem(null);
  }

  function selectDomain(id: string | null) {
    setSelected(id);
    changeProblemPage(1);
  }

  function changeDomainPage(page: number) {
    setDomainNumber(page);
    selectDomain(null);
  }

  function searchProblems(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim().replace(/\s+/g, " "));
    changeProblemPage(1);
  }

  function clearSearch() {
    setSearchInput("");
    setSearch("");
    changeProblemPage(1);
  }

  return (
    <main id="portal-content" className="portal-main" tabIndex={-1}>
      <section className="portal-hero">
        <div className="portal-hero-content">
          <h1>Find your challenge.</h1>
          <p>
            Explore the published domains and problem statements for the
            InnoFusion idea submission round.
          </p>
          <Link href="/submission" className="portal-button primary">
            Submit your idea <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
      <section className="portal-catalogue" aria-label="Challenge browser">
        <aside className="portal-panel portal-domain-list">
          <h2>Domains</h2>
          <button
            type="button"
            className="portal-domain"
            aria-pressed={!activeDomain}
            onClick={() => selectDomain(null)}
          >
            All domains <span aria-hidden="true">→</span>
          </button>
          {!domains.data && !domains.error && (
            <p role="status">Loading domains…</p>
          )}
          {domains.data?.items.length === 0 && (
            <p>No domains are published yet.</p>
          )}
          {domains.data?.items.map((domain) => (
            <button
              type="button"
              className="portal-domain"
              key={domain.id}
              aria-pressed={selected === domain.id}
              onClick={() => selectDomain(domain.id)}
            >
              <span>{domain.name}</span>
              <span aria-hidden="true">→</span>
            </button>
          ))}
          {(domainNumber > 1 || domains.data?.hasMore) && (
            <div className="portal-actions">
              <button
                className="portal-button"
                type="button"
                disabled={domainNumber === 1}
                onClick={() => changeDomainPage(domainNumber - 1)}
              >
                Previous
              </button>
              <button
                className="portal-button"
                type="button"
                disabled={!domains.data?.hasMore}
                onClick={() => changeDomainPage(domainNumber + 1)}
              >
                Next
              </button>
            </div>
          )}
        </aside>
        <div className="portal-stack">
          {failure != null && (
            <div className="portal-notice" role="alert">
              <p>{errorMessage(failure)}</p>
              <button
                className="portal-button"
                type="button"
                onClick={() => setRefresh(refresh + 1)}
              >
                Try again
              </button>
            </div>
          )}
          <div className="portal-panel portal-domain-intro">
            <h2>{activeDomain?.name ?? "All problem statements"}</h2>
            {activeDomain && <p>{activeDomain.description}</p>}
            <search>
              <form className="portal-problem-search" onSubmit={searchProblems}>
                <label htmlFor="problem-search">
                  Search problem statements
                </label>
                <input
                  id="problem-search"
                  type="search"
                  name="q"
                  value={searchInput}
                  maxLength={120}
                  placeholder="Title, keyword, or problem number"
                  onChange={(event) => setSearchInput(event.target.value)}
                />
                <div className="portal-actions">
                  <button className="portal-button primary" type="submit">
                    Search
                  </button>
                  {(searchInput || search) && (
                    <button
                      className="portal-button"
                      type="button"
                      onClick={clearSearch}
                    >
                      Clear search
                    </button>
                  )}
                </div>
              </form>
            </search>
          </div>
          {!problems.data && !problems.error && (
            <p role="status">Loading problem statements…</p>
          )}
          {problems.data?.items.length === 0 && (
            <p className="portal-panel" role="status">
              {search
                ? "No problem statements match your search."
                : "No problem statements are published here yet."}
            </p>
          )}
          {problems.data?.items.map((problem) => {
            const expanded = problem.id === expandedProblem;
            const descriptionId = `problem-description-${problem.id}`;

            return (
              <article key={problem.id} className="portal-panel portal-problem">
                <div className="portal-problem-summary">
                  <div>
                    <p className="portal-kicker">{problem.referenceCode}</p>
                    <h3>{problem.title}</h3>
                  </div>
                  <button
                    className="portal-button"
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={descriptionId}
                    aria-label={`${expanded ? "Hide description" : "Description"} for ${problem.referenceCode}`}
                    onClick={() =>
                      setExpandedProblem(expanded ? null : problem.id)
                    }
                  >
                    {expanded ? "Hide description" : "Description"}
                  </button>
                </div>
                <div
                  className="portal-problem-description"
                  id={descriptionId}
                  hidden={!expanded}
                >
                  {expanded && <p>{problem.description}</p>}
                </div>
              </article>
            );
          })}
          {(problemNumber > 1 || problems.data?.hasMore) && (
            <nav
              className="portal-actions portal-problem-pagination"
              aria-label="Problem statement pages"
            >
              <button
                className="portal-button"
                type="button"
                disabled={problemNumber === 1}
                onClick={() => changeProblemPage(problemNumber - 1)}
              >
                Previous problems
              </button>
              <span aria-live="polite">Page {problemNumber}</span>
              <button
                className="portal-button"
                type="button"
                disabled={!problems.data?.hasMore}
                onClick={() => changeProblemPage(problemNumber + 1)}
              >
                More problems
              </button>
            </nav>
          )}
        </div>
      </section>
    </main>
  );
}
