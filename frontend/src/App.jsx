import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { TOOLS } from "./tools";
import { META, ToolIcon } from "./toolMeta";
import ToolPanel from "./components/ToolPanel";
import History from "./components/History";

const IMAGE_IDS = ["compress-image", "convert-image"];
const PDF_IDS = ["compress-pdf", "images-to-pdf", "pdf-to-images"];
const CATEGORIES = [...new Set(Object.values(META).map((m) => m.category))];
const byIds = (ids) => ids.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);

function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} – FileCraft` : "FileCraft – Compress, convert and combine files";
  }, [title]);
}

const Chevron = ({ open }) => (
  <svg className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

function Logo() {
  return (
    <Link to="/" className="text-xl font-bold tracking-tight text-slate-900">
      File<span className="text-indigo-600">Craft</span>
    </Link>
  );
}

function MenuItem({ tool, onClick }) {
  return (
    <NavLink
      to={`/${tool.id}`}
      onClick={onClick}
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
    >
      <ToolIcon id={tool.id} size="sm" />
      {tool.label}
    </NavLink>
  );
}

function Dropdown({ name, label, openName, setOpenName, children }) {
  const open = openName === name;
  return (
    <div className="relative" onMouseEnter={() => setOpenName(name)} onMouseLeave={() => setOpenName(null)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpenName(open ? null : name)}
        className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${
          open ? "text-indigo-600" : "text-slate-700 hover:text-indigo-600"
        }`}
      >
        {label}
        <Chevron open={open} />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 pt-2">
          <div className="min-w-[14rem] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">{children}</div>
        </div>
      )}
    </div>
  );
}

function Navbar() {
  const [openName, setOpenName] = useState(null);
  const [mobile, setMobile] = useState(false);
  const { pathname } = useLocation();
  const close = () => setOpenName(null);

  useEffect(() => {
    setOpenName(null);
    setMobile(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpenName(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          <Dropdown name="image" label="Image tools" openName={openName} setOpenName={setOpenName}>
            {byIds(IMAGE_IDS).map((t) => <MenuItem key={t.id} tool={t} onClick={close} />)}
          </Dropdown>
          <Dropdown name="pdf" label="PDF tools" openName={openName} setOpenName={setOpenName}>
            {byIds(PDF_IDS).map((t) => <MenuItem key={t.id} tool={t} onClick={close} />)}
          </Dropdown>
          <Dropdown name="all" label="All tools" openName={openName} setOpenName={setOpenName}>
            <div className="grid min-w-[30rem] grid-cols-2 gap-4 p-1">
              {CATEGORIES.map((c) => (
                <div key={c}>
                  <p className="mb-1 px-3 text-xs font-semibold text-slate-400">{c}</p>
                  {TOOLS.filter((t) => META[t.id]?.category === c).map((t) => (
                    <MenuItem key={t.id} tool={t} onClick={close} />
                  ))}
                </div>
              ))}
            </div>
          </Dropdown>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <NavLink
            to="/history"
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? "text-indigo-600" : "text-slate-700 hover:text-indigo-600"}`
            }
          >
            History
          </NavLink>
          <button
            type="button"
            onClick={() => setMobile((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={mobile}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 md:hidden"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {mobile ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </div>

      {mobile && (
        <div className="border-t border-slate-100 bg-white px-3 py-3 md:hidden">
          {[["Image tools", IMAGE_IDS], ["PDF tools", PDF_IDS]].map(([title, ids]) => (
            <div key={title} className="mb-2">
              <p className="px-3 py-1 text-xs font-semibold text-slate-400">{title}</p>
              {byIds(ids).map((t) => <MenuItem key={t.id} tool={t} />)}
            </div>
          ))}
        </div>
      )}
    </header>
  );
}

function Home() {
  useTitle("");
  const [cat, setCat] = useState("All");
  const list = TOOLS.filter((t) => cat === "All" || META[t.id]?.category === cat);

  return (
    <>
      <section className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Every file tool you need, in one place
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-500">
          Compress, convert and combine images and PDFs in a few clicks.
        </p>
      </section>

      <div className="mt-8 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter tools">
        {["All", ...CATEGORIES].map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={cat === c}
            onClick={() => setCat(c)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${
              cat === c
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((t) => (
          <Link
            key={t.id}
            to={`/${t.id}`}
            className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-indigo-300 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
          >
            <ToolIcon id={t.id} />
            <h2 className="mt-5 text-lg font-semibold text-slate-900 group-hover:text-indigo-700">{t.label}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{META[t.id]?.desc || t.hint}</p>
          </Link>
        ))}
      </div>
    </>
  );
}

function ToolPage() {
  const { toolId } = useParams();
  const tool = TOOLS.find((t) => t.id === toolId);
  useTitle(tool ? tool.label : "");
  if (!tool) return <Navigate to="/" replace />;

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/" className="mb-5 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
        All tools
      </Link>
      <ToolPanel key={tool.id} tool={tool} />
    </div>
  );
}

function HistoryPage() {
  useTitle("History");
  return (
    <div className="mx-auto max-w-4xl">
      <History />
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-6xl px-5 py-12 sm:py-16">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/:toolId" element={<ToolPage />} />
        </Routes>
      </main>
    </div>
  );
}