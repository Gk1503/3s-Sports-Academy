import fs from 'node:fs/promises';
import path from 'node:path';

/** Stores files on the local filesystem. Suitable for development or hosts with a persistent disk. */
export function createLocalDriver({ rootDir, publicBaseUrl }) {
  return {
    name: 'local',
    async put(key, buffer) {
      const root = path.resolve(rootDir);
      const dest = path.resolve(root, key);
      if (!dest.startsWith(root + path.sep)) throw new Error('Invalid storage key');
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, buffer);
      return `${publicBaseUrl.replace(/\/$/, '')}/${key}`;
    },
    async remove(key) {
      const root = path.resolve(rootDir);
      const dest = path.resolve(root, key);
      // Guard against path traversal (e.g. "../.env" or a sibling folder like "uploads-old/").
      if (!dest.startsWith(root + path.sep)) return;
      await fs.rm(dest, { force: true });
    },
  };
}
