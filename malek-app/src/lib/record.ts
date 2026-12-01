/**
 * Narrow an unknown value (an RPC or JSON payload) to a plain object.
 * Arrays, primitives and null become an empty record, so callers can read
 * fields without crashing on an unexpected server shape.
 */
export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
