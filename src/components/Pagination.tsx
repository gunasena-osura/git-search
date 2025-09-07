import { clamp } from "../utils";

export function Pagination({
  page,
  setPage,
  totalPages,
  windowPages,
}: {
  page: number;
  setPage: (n: number) => void;
  totalPages: number;
  windowPages: number[];
}) {
  if (totalPages <= 1) return null;
  const goto = (n: number) => setPage(clamp(1, n, totalPages));

  return (
    <nav className="ghs-pager" aria-label="Pagination">
      <button className="ghs-btn" onClick={() => goto(1)} disabled={page === 1}>
        «
      </button>
      <button className="ghs-btn" onClick={() => goto(page - 1)} disabled={page === 1}>
        ‹
      </button>

      <div className="ghs-pagewindow">
        {windowPages[0] > 1 && <span className="ghs-ellipsis">…</span>}
        {windowPages.map((n) => (
          <button
            key={n}
            className={"ghs-btn " + (n === page ? "ghs-active" : "")}
            onClick={() => goto(n)}
            aria-current={n === page ? "page" : undefined}
          >
            {n}
          </button>
        ))}
        {windowPages[windowPages.length - 1] < totalPages && (
          <span className="ghs-ellipsis">…</span>
        )}
      </div>

      <button
        className="ghs-btn"
        onClick={() => goto(page + 1)}
        disabled={page === totalPages}
      >
        ›
      </button>
      <button
        className="ghs-btn"
        onClick={() => goto(totalPages)}
        disabled={page === totalPages}
      >
        »
      </button>

      <span className="ghs-pager-hint">Page {page} of {totalPages}</span>
    </nav>
  );
}
