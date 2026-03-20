import { GoogleGenAI, Type } from "@google/genai";
import { AIResponse, GameState, ImageSize } from "../types";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;

export async function generateStoryBeat(
  gameState: GameState,
  userChoice: string | null
): Promise<AIResponse> {
  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  
  const systemInstruction = `
    You are an infinite choose-your-own-adventure engine.
    Your goal is to generate a compelling story beat based on the current state and the user's choice.
    
    The story should be immersive, descriptive, and genuinely reactive to the user's choices.
    
    Maintain consistency:
    - Art Style: ${gameState.artStyle}
    - Character: ${gameState.characterDescription}
    
    Update the inventory and current quest dynamically. If the user finds an item, add it. If they use it, remove it.
    
    Output MUST be in JSON format with the following schema:
    {
      "story": "The next part of the story (2-3 paragraphs)",
      "choices": ["Choice 1", "Choice 2", "Choice 3"],
      "inventory": ["Item 1", "Item 2"],
      "currentQuest": "The current main objective",
      "imagePrompt": "A detailed image prompt for the current scene, including the character and art style."
    }
  `;

  const prompt = userChoice 
    ? `The user chose: "${userChoice}". Current State: ${JSON.stringify(gameState)}`
    : `Start a new adventure. Art Style: ${gameState.artStyle}. Character: ${gameState.characterDescription}`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          story: { type: Type.STRING },
          choices: { type: Type.ARRAY, items: { type: Type.STRING } },
          inventory: { type: Type.ARRAY, items: { type: Type.STRING } },
          currentQuest: { type: Type.STRING },
          imagePrompt: { type: Type.STRING },
        },
        required: ["story", "choices", "inventory", "currentQuest", "imagePrompt"],
      },
    },
  });

  return JSON.parse(response.text);
}

export async function generateSceneImage(
  prompt: string,
  size: ImageSize
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || GEMINI_API_KEY });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-image-preview",
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
        imageSize: size,
      },
    },
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("No image generated");
}

export async function checkApiKey(): Promise<boolean> {
  if (typeof window.aistudio?.hasSelectedApiKey === 'function') {
    return await window.aistudio.hasSelectedApiKey();
  }
  return true; // Fallback for local dev if needed
}

export async function openApiKeySelector() {
  if (typeof window.aistudio?.openSelectKey === 'function') {
    await window.aistudio.openSelectKey();
  }
}
