import { readFileSync } from 'node:fs';

const schema = JSON.parse(readFileSync(new URL('./architecture.schema.json', import.meta.url), 'utf8'));

function matches(value, rule) {
  if ('const' in rule && value !== rule.const) return false;
  if (rule.enum && !rule.enum.includes(value)) return false;
  if (rule.type === 'boolean' && typeof value !== 'boolean') return false;
  if (rule.type === 'string' && typeof value !== 'string') return false;
  if (rule.type === 'integer' && !Number.isInteger(value)) return false;
  if ('maxLength' in rule && value.length > rule.maxLength) return false;
  if (rule.pattern && new RegExp(rule.pattern, 'u').exec(value)?.[0] !== value) return false;
  return !('minimum' in rule && value < rule.minimum) && !('maximum' in rule && value > rule.maximum);
}

function checkPropertyTokens(source) {
  // JSON.parse checks the grammar first. Scan its string and container tokens
  // to preserve key duplication and the original spelling of integer fields.
  const keys = new Set();
  let depth = 0;
  for (const { 0: token, index } of source.matchAll(/"(?:[^"\\]|\\[\s\S])*"|[{}\[\]]/g)) {
    if (token === '{' || token === '[') {
      depth++;
    } else if (token === '}' || token === ']') {
      depth--;
    } else if (depth === 1) {
      const separator = /^[\t\r\n ]*:[\t\r\n ]*/.exec(source.slice(index + token.length));
      if (!separator) continue;
      const key = JSON.parse(token);
      if (keys.has(key)) throw new Error(`Duplicate field: ${key}`);
      keys.add(key);
      if (schema.properties[key]?.type === 'integer') {
        const start = index + token.length + separator[0].length;
        if (!/^(?:0|[1-9]\d*)[\t\r\n ]*[,}]/.test(source.slice(start))) {
          throw new Error(`Field ${key} must use a nonnegative integer literal, such as 0 or 1.`);
        }
      }
    }
  }
}

export function validateProfile(source, file) {
  const profile = JSON.parse(source);
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) {
    throw new Error('Expected a JSON object.');
  }
  checkPropertyTokens(source);

  for (const field of Object.keys(profile)) {
    if (!Object.hasOwn(schema.properties, field)) throw new Error(`Unknown field: ${field}`);
  }
  for (const field of schema.required) {
    if (!Object.hasOwn(profile, field) || !matches(profile[field], schema.properties[field])) {
      throw new Error(`Invalid or missing field: ${field}`);
    }
  }
  if (file !== `${profile.architecture}.json`) throw new Error('Filename must match the architecture ID.');
  for (const rule of schema.allOf) {
    if (!Object.entries(rule.if.properties).every(([field, condition]) => matches(profile[field], condition))) continue;
    for (const [field, condition] of Object.entries(rule.then.properties)) {
      if (!matches(profile[field], condition)) {
        throw new Error(`Field ${field} must be ${JSON.stringify(condition.const)} for this profile.`);
      }
    }
  }
}
