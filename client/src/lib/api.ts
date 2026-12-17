/**
 * API CLIENT
 * ==========
 * The ONE place the UI talks to the server. Every request:
 *   - goes to /api/... on the local server
 *   - carries the X-Student-Hub header the server requires for writes
 *   - turns `{ error }` responses into a thrown Error with that message
 *
 *   const courses = await api.get<Course[]>("/courses");
 *   await api.patch(`/todos/${id}`, { isCompleted: true });
 */

const APP_HEADERS = { "X-Student-Hub": "1" };

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  const response = await fetch(`/api${path}`, {
    method,
    headers: isForm ? APP_HEADERS : { ...APP_HEADERS, "Content-Type": "application/json" },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  del: <T = { ok: true }>(path: string) => request<T>("DELETE", path),
  /** Upload files with extra form fields, e.g. upload("/files", files, { courseId: 3 }). */
  upload: <T>(path: string, files: File[], field = "files", extra: Record<string, unknown> = {}) => {
    const form = new FormData();
    for (const file of files) form.append(field, file);
    for (const [key, value] of Object.entries(extra)) {
      if (value !== null && value !== undefined && value !== "") form.append(key, String(value));
    }
    return request<T>("POST", path, form);
  },
  /** A plain URL for links and downloads (GET needs no header). */
  url: (path: string) => `/api${path}`,
};
