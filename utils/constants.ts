export const SUPPORTED_MODELS = [
  { id: 'gpt-4o', label: 'GPT-4o', description: 'Flagship: smart, fast, multimodal' },
  { id: 'gpt-4o-mini', label: 'GPT-4o mini', description: 'Fast & affordable' },
  { id: 'gpt-4-turbo', label: 'GPT-4 Turbo', description: 'Powerful reasoning' },
  { id: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo', description: 'Legacy budget model' },
] as const;

export const DEFAULT_SETTINGS: {
  model: string;
  temperature: number;
  topK: number;
} = {
  model: 'gpt-4o',
  temperature: 0.3,
  topK: 3,
};

export const MIN_TOP_K = 1;
export const MAX_TOP_K = 8;

export const SUGGESTED_PROMPTS = [
  'Summarize the uploaded documents in a few bullet points.',
  'What are the main topics or themes covered?',
  'List the key takeaways and any important dates or numbers.',
  'Compare and contrast the arguments presented in the documents.',
  'Create a short FAQ based on the documents.',
];
