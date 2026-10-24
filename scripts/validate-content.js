#!/usr/bin/env node
// Checks game/content against the v3 schema (design §7).
// Exit code 1 with readable errors when something is wrong.

const { validateContent } = require('../game/validateContent');

function main() {
  let content;
  try {
    content = require('../game/content');
  } catch (error) {
    console.error(`✗ Could not load game/content: ${error.message}`);
    return 1;
  }

  const { errors, warnings } = validateContent(content);
  for (const warning of warnings) console.warn(`! ${warning}`);
  for (const error of errors) console.error(`✗ ${error}`);

  if (errors.length > 0) {
    console.error(`\n${errors.length} error(s), ${warnings.length} warning(s).`);
    return 1;
  }
  console.log(`Content OK: ${content.chapters.length} chapters, ${content.sides.length} sides, ${content.files.length} files, ${warnings.length} warning(s).`);
  return 0;
}

process.exitCode = main();
