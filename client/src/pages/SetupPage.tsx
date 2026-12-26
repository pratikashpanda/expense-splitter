import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";

// Temporary: proves the font, colours and API connection work.
// The Welcome page replaces it.

const people = [
  { colour: "Green", amount: "₹1,400.00", className: "grow-14 bg-person-green text-white" },
  { colour: "Blue", amount: "₹1,650.00", className: "grow-16 bg-person-blue text-white" },
  { colour: "Yellow", amount: "₹1,150.00", className: "grow-12 bg-person-yellow text-ink" },
  { colour: "Plum", amount: "₹1,050.00", className: "grow-10 bg-person-plum text-white" },
];

export function SetupPage() {
  const health = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => api<{ status: string }>("/health", { signal }),
  });

  return (
    <main className="flex min-h-dvh flex-col gap-8 p-5 desktop:flex-row desktop:p-4">
      <title>Setup check | Expense Splitter</title>

      <section className="flex flex-1 flex-col justify-center gap-6 desktop:px-14">
        <h1 className="type-title">Expense Splitter</h1>
        <p className="type-balance">₹5,250.00</p>

        <div className="flex max-w-105 flex-col items-start gap-3 rounded-xl bg-panel p-5">
          <h2 className="type-heading">API and database</h2>
          <p role="status">
            {health.isPending && "Checking the connection…"}
            {health.isSuccess && "Connected"}
            {health.isError && (
              <span className="text-error">{health.error.message}</span>
            )}
          </p>
          <button
            type="button"
            onClick={() => health.refetch()}
            disabled={health.isFetching}
            className="min-h-12 rounded-lg bg-primary px-5.5 font-bold text-white disabled:opacity-60"
          >
            Check again
          </button>
        </div>
      </section>

      <section
        aria-label="People colours"
        className="flex min-h-90 flex-1 flex-col gap-1.5"
      >
        {people.map((p) => (
          <div
            key={p.colour}
            className={`flex basis-0 items-center justify-between rounded-lg px-4 ${p.className}`}
          >
            <span className="font-semibold">{p.colour}</span>
            <strong className="type-heading tabular-nums">{p.amount}</strong>
          </div>
        ))}
      </section>
    </main>
  );
}
