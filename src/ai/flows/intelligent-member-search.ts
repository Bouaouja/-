'use server';

/**
 * @fileOverview A Genkit flow for intelligent member search with autocomplete suggestions.
 *
 * - intelligentMemberSearch - A function that suggests member names based on partial input.
 * - IntelligentMemberSearchInput - The input type for the intelligentMemberSearch function.
 * - IntelligentMemberSearchOutput - The return type for the intelligentMemberSearch function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IntelligentMemberSearchInputSchema = z.object({
  searchTerm: z.string().describe('The partial name or search term entered by the user.'),
  existingMemberNames: z.array(z.string()).describe('A list of all available member names to search through.'),
});
export type IntelligentMemberSearchInput = z.infer<typeof IntelligentMemberSearchInputSchema>;

const IntelligentMemberSearchOutputSchema = z.object({
  suggestedNames: z.array(z.string()).describe('An array of suggested member names that match the search term.'),
});
export type IntelligentMemberSearchOutput = z.infer<typeof IntelligentMemberSearchOutputSchema>;


export async function intelligentMemberSearch(input: IntelligentMemberSearchInput): Promise<IntelligentMemberSearchOutput> {
  // For simplicity and reliability, we can perform the filtering directly here.
  // The AI model was proving inconsistent. A simple string filter is more robust.
  if (!input.searchTerm) {
    return { suggestedNames: [] };
  }
  const lowercasedSearchTerm = input.searchTerm.toLowerCase();
  const suggestedNames = input.existingMemberNames.filter(name => 
    name.toLowerCase().includes(lowercasedSearchTerm)
  );
  return { suggestedNames };
}
