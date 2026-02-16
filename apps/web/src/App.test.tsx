import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App scaffold', () => {
  it('exports a component', () => {
    expect(App).toBeTypeOf('function');
  });
});
