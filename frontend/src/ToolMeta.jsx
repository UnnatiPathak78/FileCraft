import { TOOLS } from "./tools";

const TONES = {
  "Organize PDF": "bg-rose-100 text-rose-700",
  Optimize: "bg-emerald-100 text-emerald-700",
  "Convert to PDF": "bg-amber-100 text-amber-700",
  "Convert from PDF": "bg-violet-100 text-violet-700",
  "Edit PDF": "bg-sky-100 text-sky-700",
  Security: "bg-slate-200 text-slate-700",
  "Image tools": "bg-cyan-100 text-cyan-700",
};

const FILE = (
  <>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
  </>
);

const ICONS = {
  file: FILE,
  pages: (
    <>
      <path d="m12 3 9 5-9 5-9-5z" />
      <path d="m3 13 9 5 9-5" />
    </>
  ),
  split: <path d="M12 3v18M5 8l-2 4 2 4M19 8l2 4-2 4" />,
  rotate: (
    <>
      <path d="M20 12a8 8 0 1 1-3-6.2" />
      <path d="M20 4v5h-5" />
    </>
  ),
  compress: (
    <>
      {FILE}
      <path d="m9.5 13.5 2.5 2.5 2.5-2.5" />
    </>
  ),
  convert: (
    <>
      <path d="M4 8h13m0 0-3-3m3 3-3 3" />
      <path d="M20 16H7m0 0 3-3m-3 3 3 3" />
    </>
  ),
  image: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="9" cy="9" r="1.5" />
      <path d="m21 15-4.5-4.5L6 21" />
    </>
  ),
  edit: <path d="M4 20h4L19 9l-4-4L4 16z" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 7.5-2" />
    </>
  ),
};

// Built automatically from tools.js, so adding a tool there is enough.
export const META = Object.fromEntries(
  TOOLS.map((t) => [
    t.id,
    {
      category: t.category,
      tone: TONES[t.category] || "bg-slate-100 text-slate-700",
      desc: t.hint,
      icon: ICONS[t.icon] || ICONS.file,
    },
  ])
);

export function ToolIcon({ id, size = "md" }) {
  const m = META[id];
  if (!m) return null;
  const box = size === "sm" ? "h-8 w-8 rounded-lg" : "h-12 w-12 rounded-xl";
  const ico = size === "sm" ? "h-4 w-4" : "h-6 w-6";
  return (
    <span className={`grid shrink-0 place-items-center ${box} ${m.tone}`}>
      <svg className={ico} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {m.icon}
      </svg>
    </span>
  );
}