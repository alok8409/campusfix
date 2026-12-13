import { Link } from "react-router-dom";
import { Building2, ClipboardList, Eye, Radar, Wrench } from "lucide-react";
import { useApi } from "../../hooks/useApi";

const FEATURES = [[ClipboardList, "Easy Issue Reporting", "Describe the problem, add the location and up to three photos."],
  [Radar, "Real-Time Tracking", "Follow each complaint from submission to resolution."],
  [Building2, "Department Assignment", "Complaints reach the team responsible for fixing them."],
  [Eye, "Transparent Resolution", "See what was done, with notes and photographs."]];
const STEPS = [["Report", "Tell us what is broken and where."], ["Track", "Get updates as staff pick it up."], ["Resolve", "Check the fix, and reopen if it fails."]];

export default function Landing() {
  const { data } = useApi("/stats");
  return (
    <div className="bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 p-4">
        <Link to="/" className="flex items-center gap-2 font-bold"><Wrench className="size-5 text-indigo-600" />CampusFix</Link>
        <div className="flex gap-5 text-sm"><a href="#top">Home</a><a href="#features">Features</a><a href="#how">How It Works</a><Link to="/login">Login</Link></div>
      </nav>
      <header id="top" className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="!text-4xl">A Better Campus Starts With a Report.</h1>
        <p className="mt-4 text-slate-600">Report campus problems, track their progress and help create a better environment for everyone.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><Link className="btn" to="/student/report">Report an Issue</Link><a className="btn-light" href="#features">Explore Features</a></div>
      </header>
      <section id="features" className="mx-auto grid max-w-6xl gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(([Icon, title, text]) => <div key={title} className="card"><Icon className="mb-3 size-6 text-indigo-600" /><h2>{title}</h2><p className="mt-1 text-sm text-slate-600">{text}</p></div>)}
      </section>
      <section id="how" className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="mb-4 text-center">How It Works</h2>
        <ol className="grid gap-4 sm:grid-cols-3">{STEPS.map(([t, d], i) => <li key={t} className="card text-center"><span className="text-indigo-600">{i + 1}</span><h2>{t}</h2><p className="text-sm text-slate-600">{d}</p></li>)}</ol>
      </section>
      {data && (
        <section className="mx-auto grid max-w-3xl grid-cols-3 gap-4 px-4 pb-14 text-center" aria-label="Live statistics">
          {[["Issues reported", data.reported], ["Resolved", data.resolved], ["Students", data.students]].map(([l, v]) => <div key={l}><p className="text-3xl font-semibold text-indigo-600">{v}</p><p className="text-sm text-slate-500">{l}</p></div>)}
        </section>
      )}
      <footer className="border-t p-6 text-center text-sm text-slate-500">CampusFix · <Link to="/login">Login</Link> · <Link to="/register">Register</Link> · <a href="#features">Features</a></footer>
    </div>
  );
}
