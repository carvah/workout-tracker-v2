import { describe, expect, it } from 'vitest';
import { API_HOST, API_PORT } from './main';

describe('API bootstrap config', () => {
  it('binds to 0.0.0.0 by default', () => {
    expect(API_HOST).toBe('0.0.0.0');
  });

  it('uses port 3000 by default', () => {
    expect(API_PORT).toBe(3000);
  });
});
