const fs = require('fs');
const path = require('path');

function removeMdFiles(packageNames) {
  const base = path.resolve(process.cwd(), 'node_modules');
  for (const pkg of packageNames) {
    const pkgPath = path.join(base, pkg);
    if (!fs.existsSync(pkgPath)) continue;
    const files = fs.readdirSync(pkgPath);
    for (const f of files) {
      if (f.toLowerCase().endsWith('.md')) {
        const fp = path.join(pkgPath, f);
        try {
          fs.unlinkSync(fp);
          console.log('Removed', fp);
        } catch (e) {
          console.warn('Failed to remove', fp, e.message);
        }
      }
    }
  }
}

// Add any packages that cause Turbopack/webpack to choke on .md files
removeMdFiles(['@ai-sdk/google']);

console.log('cleanup-md done');
