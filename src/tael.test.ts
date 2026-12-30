import { describe, expect, it } from 'vitest';
import { signal } from './tael';

describe('besøgstal', () => {
  it('sender kun stien, henviseren og første del af #', () => {
    const sted = { pathname: '/fordelingstraeneren/', hash: '#spilplan/bridgementor?x=1' };
    expect(signal(sted, 'google.com', true)).toEqual({ s: '/fordelingstraeneren/', r: 'google.com', h: 'spilplan' });
    expect(signal(sted, '', false)).toEqual({ s: '/fordelingstraeneren/', r: '' });
  });
});
