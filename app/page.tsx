import { Mat } from "@/components/site/mat";

// Placeholder until Phase 3 builds the site shell and hero
export default function Home() {
  return (
    <>
      <Mat />
      <main className="wrap relative flex flex-col gap-6 py-16">
        <p className="lbl">reysanchez.dev · v2</p>
        <h1 className="h1">Rey Sanchez</h1>
        <div className="pt flex max-w-xl flex-wrap items-center gap-3 p-6">
          <span className="lamp on" />
          <span className="co on"><b>1</b>FOUNDATIONS</span>
          <button className="bt go">FEED IT</button>
          <button className="bt">PAUSE</button>
          <span className="chip on">NEXT.JS</span>
          <span className="stamp">SHIPPED</span>
          <span className="warn">UNDER CONSTRUCTION</span>
        </div>
      </main>
    </>
  );
}
