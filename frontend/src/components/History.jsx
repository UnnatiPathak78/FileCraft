import { useEffect, useState } from "react";
import { getFiles, fullUrl } from "../api";

export default function History() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getFiles()
      .then(setRows)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-semibold text-slate-900">History</h2>
      <p className="mb-5 mt-1 text-sm text-slate-500">Your last 50 operations</p>

      {loading && <p className="text-slate-500">Loading...</p>}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <p className="text-slate-500">No files processed yet.</p>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-2 py-3">Original</th>
                <th className="px-2 py-3">Operation</th>
                <th className="px-2 py-3">Date</th>
                <th className="px-2 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-slate-100 hover:bg-slate-50"
                >
                  <td className="max-w-[200px] truncate px-2 py-3 text-slate-800">
                    {r.original_name}
                  </td>
                  <td className="px-2 py-3">
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                      {r.operation}
                    </span>
                  </td>
                  <td className="px-2 py-3 text-slate-500">
                    {r.created_at ? new Date(r.created_at).toLocaleString() : ""}
                  </td>
                  <td className="px-2 py-3">
                    <a
                      href={fullUrl(`/api/download/${r.stored_name}`)}
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      Download
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}