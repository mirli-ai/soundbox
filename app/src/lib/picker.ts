/** Where a searchable picker's highlight starts, as an index into the list as
 *  filtered: the chosen item, or the first match once something is typed or
 *  the filters have hidden the chosen one. Tested from
 *  server/test/voiceAttributes.test.ts. */
export function homeIndex(shown: readonly string[], value: string | null, query: string): number {
  if (query.trim() || value === null) return 0;
  return Math.max(0, shown.indexOf(value));
}
