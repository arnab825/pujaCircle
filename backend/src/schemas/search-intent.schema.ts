import { z } from 'zod';

export const DetectedLanguageSchema = z.enum(['en', 'bn', 'roman_bn']);
export type DetectedLanguage = z.infer<typeof DetectedLanguageSchema>;

export const FieldConfidenceStatusSchema = z.enum(['detected', 'inferred', 'missing']);
export type FieldConfidenceStatus = z.infer<typeof FieldConfidenceStatusSchema>;

export const AvailabilityPreferenceSchema = z.enum([
  'morning',
  'afternoon',
  'evening',
  'specific_date',
  'flexible',
]);
export type AvailabilityPreference = z.infer<typeof AvailabilityPreferenceSchema>;

export const UnderstoodPreferenceSchema = z.object({
  key: z.enum([
    'language',
    'ceremony',
    'pincode',
    'location',
    'maxPrice',
    'minExperience',
    'date',
    'availability',
    'homeAddress',
  ]),
  label: z.string(),
  value: z.union([z.string(), z.number(), z.boolean()]),
  status: FieldConfidenceStatusSchema.default('detected'),
});
export type UnderstoodPreference = z.infer<typeof UnderstoodPreferenceSchema>;

export const ClarificationOptionSchema = z.object({
  label: z.string(),
  field: z.string(),
  value: z.string(),
});

export const ExtractedIntentFieldsSchema = z.object({
  catalogId: z.string().uuid().optional(),
  ceremonyName: z.string().optional(),
  priestLanguage: z.string().optional(),
  area: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  pincode: z.string().regex(/^\d{6}$/).optional(),
  maxBudget: z.number().int().positive().optional(),
  minExperience: z.number().int().min(0).max(80).optional(),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  availabilityPreference: AvailabilityPreferenceSchema.optional(),
  useSavedHomeAddress: z.boolean().default(false),
  additionalRequirements: z.array(z.string()).default([]),
  semanticQuery: z.string().optional(),
});

export const SearchIntentSchema = z.object({
  originalQuery: z.string(),
  normalizedQuery: z.string(),
  detectedLanguages: z.array(DetectedLanguageSchema),
  isMixedLanguage: z.boolean(),
  intent: ExtractedIntentFieldsSchema,
  fieldStatus: z.object({
    ceremony: FieldConfidenceStatusSchema,
    priestLanguage: FieldConfidenceStatusSchema,
    location: FieldConfidenceStatusSchema,
    maxBudget: FieldConfidenceStatusSchema,
    minExperience: FieldConfidenceStatusSchema,
    preferredDate: FieldConfidenceStatusSchema,
    availabilityPreference: FieldConfidenceStatusSchema,
  }),
  confidence: z.number().min(0).max(1),
  needsClarification: z.boolean(),
  clarificationPrompt: z.string().optional(),
  clarificationOptions: z.array(ClarificationOptionSchema).optional(),
  understoodPreferences: z.array(UnderstoodPreferenceSchema),
});

export type SearchIntent = z.infer<typeof SearchIntentSchema>;
