export const MAX_PROMPT_LENGTH = 500;

export function calculateCharCount(text: string): number {
  return text.length;
}

export function getCharCountDisplay(current: number, max: number): string {
  return `${current} / ${max}`;
}

export function getRemainingCharCount(current: number, max: number): number {
  return max - current;
}

export function isPromptWithinLimit(prompt: string): boolean {
  return prompt.length <= MAX_PROMPT_LENGTH;
}

export function isNearLimit(current: number, max: number): boolean {
  return current / max >= 0.9;
}
