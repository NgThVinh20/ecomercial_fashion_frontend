import "server-only";

// Chỉ dùng phía server (route handler, Server Component): gọi thẳng backend Express.
export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3000";

export function backendUrl(path: string) {
  return `${BACKEND_URL}/api/v1${path}`;
}
