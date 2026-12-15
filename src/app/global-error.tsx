'use client';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en-ZA">
      <body style={{ fontFamily: 'system-ui, sans-serif', background: '#fff7ea', color: '#04302f', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0 }}>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontWeight: 500 }}>Somer hit a snag</h1>
          <p style={{ color: '#8a4470' }}>Please refresh the page.</p>
          <button onClick={reset} style={{ marginTop: 16, padding: '10px 20px', borderRadius: 999, border: 0, background: '#d61f69', color: '#fff7ea' }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
