export interface GameState {
  story: string;
  choices: string[];
  inventory: string[];
  currentQuest: string;
  imagePrompt: string;
  currentImage: string | null;
  history: { story: string; choice: string }[];
  artStyle: string;
  characterDescription: string;
}

export interface AIResponse {
  story: string;
  choices: string[];
  inventory: string[];
  currentQuest: string;
  imagePrompt: string;
}

export type ImageSize = "1K" | "2K" | "4K";

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}
