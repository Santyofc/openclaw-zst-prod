#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const root = process.cwd();
const searchRoots = [
  path.join(root, "config", "automation", "cron"),
  path.join(root, "agents")
];

const bundle = [];

function collectCronFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectCronFiles(fullPath);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".cron.json")) {
      const payload = JSON.parse(fs.readFileSync(fullPath, "utf8"));
      bundle.push(payload);
    }
  }
}

for (const dir of searchRoots) {
  collectCronFiles(dir);
}

console.log(JSON.stringify({ cronJobs: bundle }, null, 2));
