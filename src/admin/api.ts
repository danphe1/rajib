import type { Role } from '../../shared/types';
import type { FieldError } from '../../shared/schema';

export type User = { id: string; email: string; name: string; role: Role };
let csrf = '';
export const setCsrf = (value: string) => { csrf = value; };

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors: FieldError[] = []) { super(message); }
}
export async function api<T = any>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { method, headers: { 'x-csrf-token': csrf, ...(body === undefined ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'The server cannot be reached. Check the connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/auth/login') window.dispatchEvent(new Event('admin:signed-out'));
  if (!res.ok) throw new ApiError(res.status, data.error || `The server answered with status ${res.status}.`, data.errors);
  return data;
}

/** XMLHttpRequest is used because fetch cannot report upload progress. */
export function upload(path: string, file: File, onProgress: (percent: number) => void): Promise<any> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api${path}`);
    xhr.setRequestHeader('x-csrf-token', csrf);
    xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name));
    xhr.setRequestHeader('content-type', 'application/octet-stream');
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onerror = () => reject(new ApiError(0, 'The upload was interrupted.'));
    xhr.onload = () => {
      let data: any = {};
      try { data = JSON.parse(xhr.responseText); } catch { /* handled below */ }
      if (xhr.status < 300) resolve(data);
      else reject(new ApiError(xhr.status, data.error || (xhr.status === 413 ? 'This file is too large.' : `The server answered with status ${xhr.status}.`)));
    };
    xhr.send(file);
  });
}
