import { describe, test, expect } from 'vitest';
import { formatDateTime } from '../src/utils/formatDate';

describe('formatDateTime', () => {
  test('formats a valid ISO string', () => {
    const result = formatDateTime('2024-01-15T10:30:00.000Z');
    expect(result).not.toBe('—');
    expect(typeof result).toBe('string');
  });

  test('returns an em dash for null/undefined', () => {
    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime(undefined)).toBe('—');
  });

  test('returns an em dash for an invalid date string', () => {
    expect(formatDateTime('not-a-date')).toBe('—');
  });
});
