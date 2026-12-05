// Every test gets a fresh, empty state dir — never the real ~/.harristeeter-mcp.
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { isolateStateDir, installHomeLeakGuard } from '@chrischall/mcp-utils/test';

// The env value is computed before EACH test, so each gets its own empty
// subdirectory of the per-file temp dir (removed after the file).
const { realHome } = isolateStateDir({
  prefix: 'ht-state-',
  env: { HARRISTEETER_STATE_DIR: (dir) => mkdtempSync(join(dir, 'test-')) },
});
installHomeLeakGuard({ home: realHome, stateDirs: ['.harristeeter-mcp'] });
