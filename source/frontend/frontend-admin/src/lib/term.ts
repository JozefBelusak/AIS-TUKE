import { getOrMock } from './api';
import { mockTerm } from './mock';
import type { Term } from './types';

export async function fetchActiveTerm(): Promise<Term> {
  return getOrMock<Term>('/terms/active', () => mockTerm);
}
