const fs = require('fs');
const path = require('path');

function removeOpenAIPkg() {
  const pkgPath = path.resolve(process.cwd(), 'node_modules', '@ai-sdk', 'openai');
  if (!fs.existsSync(pkgPath)) {
    console.log('No @ai-sdk/openai package found at', pkgPath);
    return;
  }

  console.warn('Found local @ai-sdk/openai package at', pkgPath);
  try {
    fs.rmSync(pkgPath, { recursive: true, force: true });
    console.log('Removed local @ai-sdk/openai package to prevent accidental OpenAI usage.');
  } catch (err) {
    console.error('Failed to remove @ai-sdk/openai package:', err && err.message);
  }
}

removeOpenAIPkg();
console.log('remove-openai done');
