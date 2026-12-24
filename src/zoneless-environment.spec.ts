describe('Zoneless test environment', () => {
  it('does not load Zone.js into the test browser', () => {
    expect(typeof (globalThis as typeof globalThis & { Zone?: unknown }).Zone).toBe('undefined');
  });
});
