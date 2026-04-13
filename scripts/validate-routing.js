#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const root = process.cwd();
const agentsDir = path.join(root, "agents");
const skillsDir = path.join(root, "skills");
const errors = [];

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

function collectAgentMaps() {
  const allAgents = new Map();
  const topLevelAgents = new Map();

  function walk(currentDir, relativeDir = "agents") {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const fullPath = path.join(currentDir, entry.name);
      const relPath = path.join(relativeDir, entry.name);
      const agentFile = path.join(fullPath, "agent.json");
      if (fs.existsSync(agentFile)) {
        const agent = readJson(agentFile);
        if (agent) {
          const meta = { dir: fullPath, relDir: relPath.replace(/\\/g, "/"), agent };
          allAgents.set(agent.id, meta);
          if (relativeDir === "agents") {
            topLevelAgents.set(agent.id, meta);
          }
        }
      }
      walk(fullPath, relPath);
    }
  }

  walk(agentsDir);
  return { allAgents, topLevelAgents };
}

function collectSkills() {
  const skills = new Set();
  function walk(currentDir) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".md")) {
        const rel = path.relative(skillsDir, fullPath).replace(/\\/g, "/");
        skills.add(rel.slice(0, -3));
      }
    }
  }
  walk(skillsDir);
  return skills;
}

const { allAgents, topLevelAgents } = collectAgentMaps();
const availableSkills = collectSkills();

const routing = readJson(path.join(root, "config", "models", "routing.json"));
const sessionDefaults = readJson(
  path.join(root, "config", "session", "defaults.json")
);
const subagentAllowlist = readJson(
  path.join(root, "tools", "allowlists", "subagents.json")
);
const gatewayConfig = readJson(path.join(root, "config", "gateway", "openclaw.json"));
const phaseConfig =
  gatewayConfig?.agents?.phase
    ? readJson(path.join(root, "config", "gateway", `${gatewayConfig.agents.phase}.json`))
    : null;
const activeGatewayAgents = new Set(
  (gatewayConfig?.agents?.list || []).map((agent) => agent.id)
);
const activePhaseAgents = new Set(phaseConfig?.activeAgents || []);
const activePhaseSubagents = new Set(phaseConfig?.activeSubagents || []);

if (routing) {
  for (const [routeName, route] of Object.entries(routing.routes || {})) {
    if (!topLevelAgents.has(route.agent)) {
      fail(`config/models/routing.json: route ${routeName} references missing agent ${route.agent}`);
      continue;
    }
    const parentAgent = topLevelAgents.get(route.agent).agent;
    if (!Array.isArray(parentAgent.subagents) || !parentAgent.subagents.includes(route.subagent)) {
      fail(`config/models/routing.json: route ${routeName} references subagent ${route.subagent} not declared by ${route.agent}`);
    }
    if (!allAgents.has(route.subagent)) {
      fail(`config/models/routing.json: route ${routeName} references missing subagent ${route.subagent}`);
    }
    if (!activeGatewayAgents.has(route.agent)) {
      fail(`config/models/routing.json: route ${routeName} references inactive gateway agent ${route.agent}`);
    }
    if (activePhaseAgents.size > 0 && !activePhaseAgents.has(route.agent)) {
      fail(`config/models/routing.json: route ${routeName} references inactive phase agent ${route.agent}`);
    }
    if (activePhaseSubagents.size > 0 && !activePhaseSubagents.has(route.subagent)) {
      fail(`config/models/routing.json: route ${routeName} references inactive phase subagent ${route.subagent}`);
    }
  }
}

if (sessionDefaults?.subagents?.allowAgents) {
  for (const subagentId of sessionDefaults.subagents.allowAgents) {
    const meta = allAgents.get(subagentId);
    if (!meta) {
      fail(`config/session/defaults.json: missing allowlisted subagent ${subagentId}`);
      continue;
    }
    if (!meta.relDir.includes("/subagents/")) {
      fail(`config/session/defaults.json: ${subagentId} is not a subagent`);
    }
  }
}

if (subagentAllowlist?.allowAgents) {
  for (const subagentId of subagentAllowlist.allowAgents) {
    const meta = allAgents.get(subagentId);
    if (!meta) {
      fail(`tools/allowlists/subagents.json: missing allowlisted subagent ${subagentId}`);
      continue;
    }
    if (!meta.relDir.includes("/subagents/")) {
      fail(`tools/allowlists/subagents.json: ${subagentId} is not a subagent`);
    }
  }
}

if (gatewayConfig?.agents?.defaults?.skills) {
  for (const skill of gatewayConfig.agents.defaults.skills) {
    if (!availableSkills.has(skill)) {
      fail(`config/gateway/openclaw.json: missing default skill ${skill}`);
    }
  }
}

if (gatewayConfig?.agents?.list) {
  for (const agentRef of gatewayConfig.agents.list) {
    if (!topLevelAgents.has(agentRef.id)) {
      fail(`config/gateway/openclaw.json: missing listed agent ${agentRef.id}`);
      continue;
    }
    for (const skill of agentRef.skills || []) {
      if (!availableSkills.has(skill)) {
        fail(`config/gateway/openclaw.json: agent ${agentRef.id} references missing skill ${skill}`);
      }
    }
  }
}

if (phaseConfig) {
  for (const agentId of activePhaseAgents) {
    if (!topLevelAgents.has(agentId)) {
      fail(`config/gateway/${gatewayConfig.agents.phase}.json: missing active agent ${agentId}`);
      continue;
    }
    if (!activeGatewayAgents.has(agentId)) {
      fail(`config/gateway/${gatewayConfig.agents.phase}.json: active agent ${agentId} is not enabled in openclaw.json`);
    }
  }

  for (const subagentId of activePhaseSubagents) {
    const meta = allAgents.get(subagentId);
    if (!meta) {
      fail(`config/gateway/${gatewayConfig.agents.phase}.json: missing active subagent ${subagentId}`);
      continue;
    }
    if (!meta.relDir.includes("/subagents/")) {
      fail(`config/gateway/${gatewayConfig.agents.phase}.json: ${subagentId} is not a subagent`);
    }
  }
}

if (errors.length > 0) {
  console.error("Routing validation failed:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log("Routing validation passed.");
