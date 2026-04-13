const fs = require("fs");
const path = require("path");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function validateType(value, type) {
  if (type === "string") return typeof value === "string";
  if (type === "number") return typeof value === "number" && Number.isFinite(value);
  if (type === "integer") return Number.isInteger(value);
  if (type === "boolean") return typeof value === "boolean";
  if (type === "array") return Array.isArray(value);
  if (type === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
  return true;
}

function validateValue(value, schema, currentPath, errors) {
  if (!schema) return;

  if (schema.type && !validateType(value, schema.type)) {
    errors.push(`${currentPath}: expected ${schema.type}`);
    return;
  }

  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${currentPath}: must be one of ${schema.enum.join(", ")}`);
  }

  if (schema.type === "string" && schema.minLength !== undefined && value.length < schema.minLength) {
    errors.push(`${currentPath}: must have at least ${schema.minLength} characters`);
  }

  if ((schema.type === "integer" || schema.type === "number") && schema.minimum !== undefined && value < schema.minimum) {
    errors.push(`${currentPath}: must be >= ${schema.minimum}`);
  }

  if (schema.type === "array" && schema.items) {
    value.forEach((item, index) => {
      validateValue(item, schema.items, `${currentPath}[${index}]`, errors);
    });
  }

  if (schema.type === "object") {
    const props = schema.properties || {};
    const required = schema.required || [];
    for (const key of required) {
      if (value[key] === undefined) {
        errors.push(`${currentPath}.${key}: is required`);
      }
    }
    for (const [key, propSchema] of Object.entries(props)) {
      if (value[key] !== undefined) {
        validateValue(value[key], propSchema, `${currentPath}.${key}`, errors);
      }
    }
  }
}

function validateFileWithSchema({ root, filePath, schemaPath }) {
  const errors = [];
  const schema = readJson(schemaPath);
  const value = readJson(filePath);
  validateValue(value, schema, path.relative(root, filePath), errors);
  return errors;
}

module.exports = {
  validateFileWithSchema
};
