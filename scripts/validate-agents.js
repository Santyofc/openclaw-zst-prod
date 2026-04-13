#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const { validateFileWithSchema } = require("./lib/simple-schema-validator");

const root = process.cwd();
const agentsDir = path.join(root, "agents");
const toolsProfilesDir = path.join(root, "tools", "profiles");
const skillsDir = path.join(root, "skills");
const agentSchemaPath = path.join(root, "scripts", "schemas", "agent.schema.json");
const errors = [];
const topLevelAgents = new Map();
const allAgents = new Map();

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

function listSkillIds() {
  const result = new Set();

  function walk(currentDir) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (entry.isFile() && entry.name.endsWith(".md")) {
        const rel = path.relative(skillsDir, fullPath).replace(/\\/g, "/");
        result.add(rel.slice(0, -3));
      }
    }
  }

  walk(skillsDir);
  return result;
}

function collectToolProfiles() {
  const result = new Set();
  for (const entry of fs.readdirSync(toolsProfilesDir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".json")) {
      result.add(entry.name.replace(/\.json$/, ""));
    }
  }
  return result;
}

const availableSkills = listSkillIds();
const availableToolProfiles = collectToolProfiles();

function validateSkills(agentFile, skills) {
  if (skills === undefined) {
    return;
  }
  if (!Array.isArray(skills)) {
    fail(`${agentFile}: skills must be an array`);
    return;
  }
  for (const skill of skills) {
    if (typeof skill !== "string" || skill.length === 0) {
      fail(`${agentFile}: skills must contain non-empty strings`);
      continue;
    }
    if (!availableSkills.has(skill)) {
      fail(`${agentFile}: missing referenced skill ${skill}`);
    }
  }
}

function collectAgents(currentDir, relativeDir = "agents") {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const fullPath = path.join(currentDir, entry.name);
    const relPath = path.join(relativeDir, entry.name);
    const agentFile = path.join(fullPath, "agent.json");
    if (fs.existsSync(agentFile)) {
      const agent = readJson(agentFile);
      if (agent) {
        allAgents.set(agent.id, {
          dir: fullPath,
          relDir: relPath.replace(/\\/g, "/"),
          agent
        });
        if (relativeDir === "agents") {
          topLevelAgents.set(agent.id, {
            dir: fullPath,
            relDir: relPath.replace(/\\/g, "/"),
            agent
          });
        }
      }
    }
    collectAgents(fullPath, relPath);
  }
}

collectAgents(agentsDir);

function validateAgentDir(dirPath) {
  const agentFile = path.join(dirPath, "agent.json");
  if (!fs.existsSync(agentFile)) {
    return;
  }

  const agent = readJson(agentFile);
  if (!agent) {
    return;
  }

  const relAgentFile = path.relative(root, agentFile);
  for (const schemaError of validateFileWithSchema({
    root,
    filePath: agentFile,
    schemaPath: agentSchemaPath
  })) {
    fail(schemaError);
  }

  ["id", "role", "model", "allowedToolsProfile"].forEach((field) => {
    if (!agent[field]) {
      fail(`${relAgentFile}: missing ${field}`);
    }
  });

  const dirName = path.basename(dirPath);
  if (agent.id && agent.id !== dirName) {
    fail(`${relAgentFile}: id must match folder name (${dirName})`);
  }

  if (
    agent.allowedToolsProfile &&
    !availableToolProfiles.has(agent.allowedToolsProfile)
  ) {
    fail(
      `${relAgentFile}: unknown allowedToolsProfile ${agent.allowedToolsProfile}`
    );
  }

  validateSkills(relAgentFile, agent.skills);

  if (agent.subagents !== undefined && !Array.isArray(agent.subagents)) {
    fail(`${relAgentFile}: subagents must be an array`);
  }

  const promptFile = path.join(dirPath, "prompt.md");
  if (!fs.existsSync(promptFile)) {
    fail(`${relAgentFile}: missing prompt.md`);
  }

  const toolsFile = path.join(dirPath, "tools.json");
  if (fs.existsSync(toolsFile)) {
    const toolsConfig = readJson(toolsFile);
    if (toolsConfig && toolsConfig.profile !== agent.allowedToolsProfile) {
      fail(
        `${path.relative(root, toolsFile)}: profile must match allowedToolsProfile ${agent.allowedToolsProfile}`
      );
    }
  }

  if (agent.memoryFile) {
    const memoryFile = path.join(dirPath, agent.memoryFile);
    if (!fs.existsSync(memoryFile)) {
      fail(`${relAgentFile}: missing memory file ${agent.memoryFile}`);
    }
  }

  if (Array.isArray(agent.subagents)) {
    for (const subagentId of agent.subagents) {
      if (typeof subagentId !== "string" || subagentId.length === 0) {
        fail(`${relAgentFile}: subagents must contain non-empty strings`);
        continue;
      }
      const subagentDir = path.join(dirPath, "subagents", subagentId);
      if (!fs.existsSync(subagentDir)) {
        fail(`${relAgentFile}: missing subagent directory ${subagentId}`);
        continue;
      }
      const subagentMeta = allAgents.get(subagentId);
      if (!subagentMeta) {
        fail(`${relAgentFile}: subagent ${subagentId} is missing agent.json`);
      }
    }
  }
}

function walk(currentDir) {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      validateAgentDir(fullPath);
      walk(fullPath);
    }
  }
}

walk(agentsDir);

if (errors.length > 0) {
  console.error("Agent validation failed:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log("Agent validation passed.");
