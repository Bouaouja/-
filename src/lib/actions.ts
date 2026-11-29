'use server';

import type { IntelligentMemberSearchInput, IntelligentMemberSearchOutput } from '@/ai/flows/intelligent-member-search';

export async function intelligentMemberSearch(
  input: IntelligentMemberSearchInput
): Promise<IntelligentMemberSearchOutput> {
  // This is a simple implementation that doesn't require a Genkit flow.
  // We can filter the names directly.
  if (!input.searchTerm) {
    return { suggestedNames: [] };
  }
  const lowercasedSearchTerm = input.searchTerm.toLowerCase();
  const suggestedNames = input.existingMemberNames.filter(name => 
    name.toLowerCase().includes(lowercasedSearchTerm)
  );
  return { suggestedNames: suggestedNames.slice(0, 10) }; // Limit suggestions
}
