import { rm } from 'node:fs/promises';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function launchTestBrowser(engine) {
  let home, browser;
  try {
    if (engine.name() === 'firefox' && process.platform === 'darwin') {
      home = mkdtempSync(join(tmpdir(), 'ptds-firefox-'));
      mkdirSync(join(home, 'Downloads'));
      mkdirSync(join(home, 'Library/Application Support/Firefox/Profiles'), { recursive: true });
    }
    browser = await engine.launch(
      home ? { env: { ...process.env, HOME: home, CFFIXED_USER_HOME: home } } : {}
    );

    return {
      browser,
      close: async () => {
        try {
          await browser.close();
        } finally {
          await cleanup();
        }
      },
    };
  } catch (error) {
    await cleanup();
    throw error;
  }
  async function cleanup() {
    if (home) await rm(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 });
  }
}
