import { existsSync, linkSync, renameSync, rmSync, copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// The marker is written only after both rollback links exist. Recovery is idempotent.
export function publishPair(dir, files, replace = renameSync) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const paths = ['01-schema.sql', '02-data.sql'].map((name) => join(dir, name));
  const marker = join(dir, '.publishing');
  function recover() {
    if (existsSync(marker)) {
      for (const path of paths) {
        if (existsSync(path + '.old')) {
          rmSync(path + '.restore', { force: true });
          linkSync(path + '.old', path + '.restore');
          renameSync(path + '.restore', path);
        } else rmSync(path, { force: true });
      }
      rmSync(marker);
    }
    for (const path of paths)
      for (const suffix of ['.new', '.old', '.restore']) rmSync(path + suffix, { force: true });
  }
  recover();
  try {
    paths.forEach((path, i) => {
      copyFileSync(files[i], path + '.new');
      if (existsSync(path)) linkSync(path, path + '.old');
    });
    linkSync(paths[0] + '.new', marker);
    paths.forEach((path) => replace(path + '.new', path));
    rmSync(marker);
  } finally {
    recover();
  }
}
