/** Same lettering as the in-game menu. */
export default function Logo() {
  const L = (t: string, d: number) => [...t].map((c, i) => <span key={i} className="ch" style={{ '--d': `${(d + i * 0.07).toFixed(2)}s` } as React.CSSProperties}>{c}</span>);
  return <div className="logo"><h1 aria-label="Wild Frontier"><span className="w" aria-hidden="true">{L('Wild', 0.4)}</span><span className="w" aria-hidden="true">{L('Frontier', 0.65)}</span></h1>
    <p className="sub"><span>The Mystery of</span><span className="blank known"><span className="name">Sinwan</span></span></p></div>;
}
