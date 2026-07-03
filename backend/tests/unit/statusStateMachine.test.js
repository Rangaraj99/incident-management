const { assertValidTransition, ALLOWED_TRANSITIONS } = require('../../src/domain/statusStateMachine');
const { ConflictError } = require('../../src/errors/AppError');

describe('statusStateMachine.assertValidTransition', () => {
  const allowedPairs = [];
  const disallowedPairs = [];
  const allStatuses = Object.keys(ALLOWED_TRANSITIONS);

  for (const from of allStatuses) {
    for (const to of allStatuses) {
      if (from === to) continue;
      if (ALLOWED_TRANSITIONS[from].includes(to)) {
        allowedPairs.push([from, to]);
      } else {
        disallowedPairs.push([from, to]);
      }
    }
  }

  test.each(allowedPairs)('allows %s -> %s', (from, to) => {
    expect(() => assertValidTransition(from, to)).not.toThrow();
  });

  test.each(disallowedPairs)('rejects %s -> %s', (from, to) => {
    expect(() => assertValidTransition(from, to)).toThrow(ConflictError);
  });

  test.each(allStatuses)('treats %s -> itself as a no-op, not an error', (status) => {
    expect(() => assertValidTransition(status, status)).not.toThrow();
  });

  test('closed is a terminal state with no outbound transitions', () => {
    expect(ALLOWED_TRANSITIONS.closed).toEqual([]);
  });
});
