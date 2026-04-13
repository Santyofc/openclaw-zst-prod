#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { validateFileWithSchema } = require("./lib/simple-schema-validator");

const root = process.cwd();
const cronSchemaPath = path.join(root, "scripts", "schemas", "cron.schema.json");
const errors = [];
const cronIds = new Set();
const agentIds = new Set();

function fail(message) {
  errors.push(message);
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    fail(`${path.relative(root, filePath)}: invalid JSON (${error.message})`);
    return null;
  }
}

function collectAgentIds() {
  function walk(currentDir) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const fullPath = path.join(currentDir, entry.name);
      const agentFile = path.join(fullPath, "agent.json");
      if (fs.existsSync(agentFile)) {
        const agent = readJson(agentFile);
        if (agent?.id) {
          agentIds.add(agent.id);
        }
      }
      walk(fullPath);
    }
  }
  walk(path.join(root, "agents"));
}

collectAgentIds();

function looksLikeCronExpression(schedule) {
  return typeof schedule === "string" && schedule.trim().split(/\s+/).length === 5;
}

function validateCronFile(filePath) {
  const cron = readJson(filePath);
  if (!cron) {
    return;
  }

  const relPath = path.relative(root, filePath);
  for (const schemaError of validateFileWithSchema({
    root,
    filePath,
    schemaPath: cronSchemaPath
  })) {
    fail(schemaError);
  }
  const requiredFields = [
    "id",
    "schedule",
    "owner",
    "agent",
    "prompt",
    "timeoutSeconds",
    "enabled",
    "notifyPolicy"
  ];

  for (const field of requiredFields) {
    if (cron[field] === undefined || cron[field] === null || cron[field] === "") {
      fail(`${relPath}: missing ${field}`);
    }
  }

  if (typeof cron.id !== "string") {
    fail(`${relPath}: id must be a string`);
  } else if (cronIds.has(cron.id)) {
    fail(`${relPath}: duplicate cron id ${cron.id}`);
  } else {
    cronIds.add(cron.id);
  }

  if (!looksLikeCronExpression(cron.schedule)) {
    fail(`${relPath}: schedule must look like a 5-part cron expression`);
  }

  if (!agentIds.has(cron.owner)) {
    fail(`${relPath}: owner must reference an existing agent (${cron.owner})`);
  }

  if (!agentIds.has(cron.agent)) {
    fail(`${relPath}: agent must reference an existing agent (${cron.agent})`);
  }

  if (typeof cron.prompt !== "string") {
    fail(`${relPath}: prompt must be a string`);
  }

  if (!Number.isInteger(cron.timeoutSeconds) || cron.timeoutSeconds <= 0) {
    fail(`${relPath}: timeoutSeconds must be a positive integer`);
  }

  if (typeof cron.enabled !== "boolean") {
    fail(`${relPath}: enabled must be a boolean`);
  }

  if (!["silent", "channel"].includes(cron.notifyPolicy)) {
    fail(`${relPath}: notifyPolicy must be silent or channel`);
  }
}

function walkForCron(currentDir) {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walkForCron(fullPath);
      continue;
    }
    if (entry.isFile() && entry.name.endsWith(".cron.json")) {
      validateCronFile(fullPath);
    }
  }
}

walkForCron(path.join(root, "config", "automation", "cron"));
walkForCron(path.join(root, "agents"));

if (errors.length > 0) {
  console.error("Cron validation failed:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log("Cron validation passed.");
