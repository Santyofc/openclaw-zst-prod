from __future__ import annotations

import json
from pathlib import Path
from typing import Any


def _validate_type(value: Any, schema_type: str) -> bool:
    if schema_type == "string":
        return isinstance(value, str)
    if schema_type == "number":
        return isinstance(value, (int, float)) and not isinstance(value, bool)
    if schema_type == "integer":
        return isinstance(value, int) and not isinstance(value, bool)
    if schema_type == "boolean":
        return isinstance(value, bool)
    if schema_type == "array":
        return isinstance(value, list)
    if schema_type == "object":
        return isinstance(value, dict)
    return True


def _validate_value(value: Any, schema: dict[str, Any], current_path: str, errors: list[str]) -> None:
    if not schema:
        return

    schema_type = schema.get("type")
    if schema_type and not _validate_type(value, schema_type):
        errors.append(f"{current_path}: expected {schema_type}")
        return

    enum_values = schema.get("enum")
    if enum_values and value not in enum_values:
        errors.append(f"{current_path}: must be one of {', '.join(map(str, enum_values))}")

    min_length = schema.get("minLength")
    if schema_type == "string" and isinstance(min_length, int) and isinstance(value, str):
        if len(value) < min_length:
            errors.append(f"{current_path}: must have at least {min_length} characters")

    minimum = schema.get("minimum")
    if schema_type in {"integer", "number"} and isinstance(minimum, (int, float)):
        if isinstance(value, (int, float)) and value < minimum:
            errors.append(f"{current_path}: must be >= {minimum}")

    if schema_type == "array" and isinstance(value, list) and "items" in schema:
        for index, item in enumerate(value):
            _validate_value(item, schema["items"], f"{current_path}[{index}]", errors)

    if schema_type == "object" and isinstance(value, dict):
        required = schema.get("required", [])
        for key in required:
            if key not in value:
                errors.append(f"{current_path}.{key}: is required")

        properties = schema.get("properties", {})
        for key, property_schema in properties.items():
            if key in value:
                _validate_value(value[key], property_schema, f"{current_path}.{key}", errors)


def validate_file_with_schema(root: Path, file_path: Path, schema_path: Path) -> list[str]:
    errors: list[str] = []
    schema = json.loads(schema_path.read_text(encoding="utf-8"))
    value = json.loads(file_path.read_text(encoding="utf-8"))
    _validate_value(value, schema, file_path.relative_to(root).as_posix(), errors)
    return errors
