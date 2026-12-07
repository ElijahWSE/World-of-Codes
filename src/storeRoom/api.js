// Calls to the Store Room endpoints (/api/store-room*), shared by scroll mode
// (StoreRoomScene) and game mode (StoreRoomGameScene). The server takes the
// player's uid from the ID token, never from the request.
import { apiUrl } from '../engine/serverUrl.js';
import { getFreshIdToken } from '../auth/session.js';

export async function storeRoomApi(method, path, body) {
  const token = await getFreshIdToken();
  if (!token) throw new Error('You are signed out. Please sign in again.');
  const res = await fetch(apiUrl(path), {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* non-JSON error page */ }
  if (!res.ok) throw new Error(data.error ?? `Something went wrong (${res.status}).`);
  return data;
}
