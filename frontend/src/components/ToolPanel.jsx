import { useRef, useState } from "react";
import { uploadFile, fullUrl } from "../api";

function initialOptions(tool) {
  const values = {};
  tool.options.forEach((o) => (values[o.name] = o.default));
  return values;
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function fileBadge(name) {
  const ext = name.split(".").pop()?.toUpperCase() || "FILE";
  return ext.length > 4 ? "FILE" : ext;
}

// Matches dropped files against tool.accept like ".pdf" or ".jpg,.jpeg,.png"
function isAccepted(file, accept) {
  if (!accept) return true;
  const ext = "." + file.name.split(".").pop().toLowerCase();
  return accept
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .some((a) => a === ext || (a.endsWith("/*") && file.type.startsWith(a.slice(0, -1))) || a === file.type);
}

const Spinner = () => (
  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export default function ToolPanel({ tool }) {
  const [files, setFiles] = useState([]);
  const [options, setOptions] = useState(() => initialOptions(tool));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const addFiles = (incoming) => {
    const list = Array.from(incoming);
    const valid = list.filter((f) => isAccepted(f, tool.accept));
    setResult(null);
    if (valid.length < list.length) {
      setError(`Some files were skipped. Accepted types: ${tool.accept}`);
    } else {
      setError("");
    }
    if (valid.length === 0) return;
    setFiles((prev) => {
      if (!tool.multiple) return [valid[0]];
      const seen = new Set(prev.map((f) => f.name + f.size));
      return [...prev, ...valid.filter((f) => !seen.has(f.name + f.size))];
    });
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const reset = () => {
    setFiles([]);
    setResult(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const setOption = (name, value) => setOptions((o) => ({ ...o, [name]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (files.length === 0) {
      setError("Choose a file to continue.");
      return;
    }

    const formData = new FormData();
    files.forEach((f) => formData.append(tool.field, f));
    Object.entries(options).forEach(([k, v]) => formData.append(k, v));

    setLoading(true);
    setError("");
    setResult(null);
    try {
      const data = await uploadFile(tool.id, formData);
      setResult(data);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const hasFiles = files.length > 0;
  const showDropzone = !hasFiles || tool.multiple;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{tool.label}</h2>
      <p className="mb-6 mt-1 text-sm text-slate-500">{tool.hint}</p>

      {/* Dropzone */}
      {showDropzone && (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 text-center transition focus-within:ring-2 focus-within:ring-indigo-300 ${
            hasFiles ? "py-6" : "py-12"
          } ${
            dragging
              ? "border-indigo-500 bg-indigo-50"
              : "border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50/60"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            accept={tool.accept}
            multiple={tool.multiple}
            onChange={(e) => addFiles(e.target.files)}
          />
          <svg
            className="h-9 w-9 text-indigo-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 16V4m0 0L8 8m4-4 4 4" />
            <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
          </svg>
          <span className="mt-3 text-sm font-medium text-slate-800">
            {hasFiles ? "Add more files" : <>Drop {tool.multiple ? "files" : "a file"} here, or <span className="text-indigo-600 underline">browse</span></>}
          </span>
          <span className="mt-1 text-xs text-slate-500">Accepted: {tool.accept}</span>
        </label>
      )}

      {/* File list */}
      {hasFiles && (
        <ul className={`space-y-2 ${showDropzone ? "mt-3" : ""}`}>
          {files.map((f, i) => (
            <li
              key={f.name + f.size}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5"
            >
              <span className="grid h-10 w-9 shrink-0 place-items-center rounded-md bg-indigo-50 text-[10px] font-bold text-indigo-700">
                {fileBadge(f.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900" title={f.name}>
                  {f.name}
                </p>
                <p className="text-xs text-slate-500">{formatSize(f.size)}</p>
              </div>
              <button
                type="button"
                onClick={() => removeFile(i)}
                aria-label={`Remove ${f.name}`}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Options */}
      {tool.options.length > 0 && (
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {tool.options.map((opt) => (
            <div key={opt.name} className={opt.type === "range" ? "sm:col-span-2" : ""}>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor={`opt-${opt.name}`} className="text-sm font-medium text-slate-700">
                  {opt.label}
                </label>
                {opt.type === "range" && (
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                    {options[opt.name]}
                  </span>
                )}
              </div>

              {opt.type === "range" && (
                <input
                  id={`opt-${opt.name}`}
                  type="range"
                  min={opt.min}
                  max={opt.max}
                  value={options[opt.name]}
                  onChange={(e) => setOption(opt.name, e.target.value)}
                  className="w-full accent-indigo-600"
                />
              )}

              {opt.type === "select" && opt.choices.length <= 3 && (
                <div className="grid auto-cols-fr grid-flow-col rounded-lg bg-slate-100 p-1" role="group">
                  {opt.choices.map((c) => {
                    const active = options[opt.name] === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setOption(opt.name, c)}
                        className={`rounded-md px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${
                          active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        {String(c).toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              )}

              {opt.type === "select" && opt.choices.length > 3 && (
                <select
                  id={`opt-${opt.name}`}
                  value={options[opt.name]}
                  onChange={(e) => setOption(opt.name, e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                >
                  {opt.choices.map((c) => (
                    <option key={c} value={c}>
                      {String(c).toUpperCase()}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={loading || !hasFiles}
        className="mt-7 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {loading && <Spinner />}
        {loading ? "Processing. Large files can take a minute." : tool.label}
      </button>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <svg className="mt-0.5 h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4m0 4h.01" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12 5 5 9-10" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-emerald-900">Your file is ready</p>
                {result.message && <p className="text-xs text-emerald-800/80">{result.message}</p>}
              </div>
            </div>
            <a
              href={fullUrl(result.download_url)}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-center text-sm font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2"
            >
              Download
            </a>
          </div>
          <button
            type="button"
            onClick={reset}
            className="mt-3 text-xs font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
          >
            Start over with a new file
          </button>
        </div>
      )}
    </form>
  );
}