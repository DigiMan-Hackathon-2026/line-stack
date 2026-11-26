export interface Deduper {
  /** Returns true if the id was seen before; otherwise remembers it and returns false. */
  isDuplicate(id: string): boolean;
}

/** In-memory deduper that remembers at most `capacity` recent ids. */
export function createDeduper(capacity: number): Deduper {
  const seen = new Set<string>();

  return {
    isDuplicate(id) {
      if (seen.has(id)) return true;
      seen.add(id);
      if (seen.size > capacity) {
        const oldest = seen.values().next().value;
        if (oldest !== undefined) seen.delete(oldest);
      }
      return false;
    },
  };
}
