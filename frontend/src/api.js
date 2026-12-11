const API = "http://127.0.0.1:8000";

async function parse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data.detail;
    throw new Error(typeof detail === "string" ? detail : "Request failed");
  }
  return data;
}

export async function uploadFile(endpoint, formData) {
  const res = await fetch(`${API}/api/${endpoint}`, {
    method: "POST",
    body: formData,
  });
  return parse(res);
}

export async function getFiles() {
  const res = await fetch(`${API}/api/files`);
  return parse(res);
}

export const fullUrl = (path) => `${API}${path}`;