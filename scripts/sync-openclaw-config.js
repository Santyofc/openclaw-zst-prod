#!/usr/bin/env node

const fs = require("fs");
const path = require("path");

const root = process.cwd();
const agentsDir = path.join(root, "agents");
const configFile = path.join(root, "config", "gateway", "openclaw.json");
const outputFile = path.join(root, "config", "gateway", "openclaw.generated.json");
const phaseDir = path.join(root, "config", "gateway");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

const config = readJson(configFile);
const agentIds = [];
let activeAgentIds = null;
let activeAgentOrder = [];

if (config.agents?.phase) {
  const phaseFile = path.join(phaseDir, `${config.agents.phase}.json`);
  if (fs.existsSync(phaseFile)) {
    const phaseConfig = readJson(phaseFile);
    if (Array.isArray(phaseConfig.activeAgents)) {
      activeAgentOrder = [...phaseConfig.activeAgents];
      activeAgentIds = new Set(phaseConfig.activeAgents);
    }
  }
}

const discoveredAgents = new Map();

for (const entry of fs.readdirSync(agentsDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const agentFile = path.join(agentsDir, entry.name, "agent.json");
  if (!fs.existsSync(agentFile)) continue;
  const agent = readJson(agentFile);
  if (activeAgentIds && !activeAgentIds.has(agent.id)) {
    continue;
  }
  discoveredAgents.set(agent.id, { id: agent.id, skills: agent.skills || [] });
}

if (activeAgentOrder.length > 0) {
  for (const agentId of activeAgentOrder) {
    if (discoveredAgents.has(agentId)) {
      agentIds.push(discoveredAgents.get(agentId));
    }
  }
} else {
  for (const agent of discoveredAgents.values()) {
    agentIds.push(agent);
  }
}

config.agents = config.agents || {};
config.agents.list = agentIds;

fs.writeFileSync(outputFile, `${JSON.stringify(config, null, 2)}\n`);
console.log(`Generated ${path.relative(root, outputFile)}`);
