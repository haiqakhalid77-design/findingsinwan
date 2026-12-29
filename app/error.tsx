'use client';

export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="lost"><h1>The road is closed.</h1><p>The server could not finish loading this page. If this site was just deployed, its database may not be connected yet.</p><button className="btn main" onClick={reset}>Try again</button></main>; }
