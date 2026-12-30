"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en-IN">
      <body style={{ backgroundColor: "#080808", color: "#F5F5F7", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: "40rem", margin: "0 auto", padding: "6rem 1.5rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "2rem", marginBottom: "1rem" }}>Application error</h1>
          <p style={{ color: "#98989D", marginBottom: "2rem" }}>
            The application encountered an unexpected error. Please retry.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              backgroundColor: "#FFFFFF",
              color: "#080808",
              border: "none",
              padding: "0.75rem 1.5rem",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
