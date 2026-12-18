// Downloads placeholder portraits (randomuser.me, free for demo use) into public/avatars/.
// Files already on disk are skipped, so the seed can run offline after the first time.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const AVATAR_DIR = new URL('../public/avatars/', import.meta.url).pathname;

export function avatarFor(gender, index) {
  const folder = gender === 'w' ? 'women' : 'men';
  return {
    path: `avatars/${gender}-${index}.jpg`,
    url: `https://randomuser.me/api/portraits/${folder}/${index}.jpg`,
  };
}

export async function fetchAvatars(list) {
  mkdirSync(AVATAR_DIR, { recursive: true });
  let fetched = 0, skipped = 0, failed = 0;
  for (const a of list) {
    const file = join(AVATAR_DIR, a.path.replace('avatars/', ''));
    if (existsSync(file)) { skipped++; continue; }
    try {
      const res = await fetch(a.url);
      if (!res.ok) throw new Error(res.status);
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      fetched++;
    } catch {
      failed++;
    }
  }
  return { fetched, skipped, failed };
}
