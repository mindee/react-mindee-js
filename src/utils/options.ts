const isPlainContainer = (value: unknown): value is object => {
  if (Array.isArray(value)) {
    return true;
  }
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

/**
 * Compares plain objects and arrays by content and everything else
 * (functions, images, class instances) by reference. Safe against cycles.
 */
export const isSameOptionValue = (
  a: unknown,
  b: unknown,
  seen = new WeakMap<object, object>(),
): boolean => {
  if (Object.is(a, b)) {
    return true;
  }
  if (!isPlainContainer(a) || !isPlainContainer(b)) {
    return false;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  if (seen.get(a) === b) {
    return true;
  }
  seen.set(a, b);
  const aEntries = Object.entries(a);
  if (aEntries.length !== Object.keys(b).length) {
    return false;
  }
  return aEntries.every(
    ([key, value]) =>
      Object.hasOwn(b, key) &&
      isSameOptionValue(value, (b as Record<string, unknown>)[key], seen),
  );
};

/**
 * Whether two options objects draw the same shapes. The top-level keys in
 * `ignoredKeys` (callbacks read through a ref at call time) are skipped.
 */
export const areOptionsEqual = (
  a: object,
  b: object,
  ignoredKeys: readonly string[] = [],
): boolean => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every(
    (key) =>
      ignoredKeys.includes(key) ||
      isSameOptionValue(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
      ),
  );
};
