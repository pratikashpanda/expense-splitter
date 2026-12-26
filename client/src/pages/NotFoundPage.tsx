import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-start justify-center gap-4 px-5 desktop:px-18">
      <title>Page not found | Expense Splitter</title>
      <h1 className="type-title">Page not found</h1>
      <p className="text-ink-muted">
        The link may be wrong, or the page may have moved.
      </p>
      <Link to="/" className="flex min-h-11 items-center font-bold">
        Go to the start page
      </Link>
    </main>
  );
}
