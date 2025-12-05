
import { GoogleGenAI, Type } from "@google/genai";
import type { AnswersResponse } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function fetchAnswers(language: 'en' | 'zh' | 'ms' | 'la'): Promise<string[]> {
  const languageMap: { [key: string]: string } = {
    en: 'English',
    zh: 'Simplified Chinese',
    ms: 'Malay',
    la: 'Latin'
  };
  const languageName = languageMap[language];

  try {
    const prompt = `Generate a JSON object with a single key 'answers'. The value of 'answers' should be an array of 50 short, cryptic, ambiguous, and thought-provoking phrases in ${languageName} suitable for a digital 'Book of Answers'. Each phrase should be a complete sentence and end with appropriate punctuation.`;
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answers: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
                description: "A cryptic, short answer."
              }
            }
          },
          required: ['answers']
        }
      }
    });

    const jsonString = response.text;
    if (!jsonString) {
        throw new Error("Empty response from API");
    }

    const cleanedJsonString = jsonString.replace(/```json\n?|\n?```/g, '').trim();

    const parsedResponse: AnswersResponse = JSON.parse(cleanedJsonString);
    if (parsedResponse.answers && Array.isArray(parsedResponse.answers)) {
      return parsedResponse.answers;
    } else {
      throw new Error("Invalid JSON structure received from API.");
    }
  } catch (error) {
    console.error(`Error fetching answers in ${languageName}:`, error);
    // Fallback answers are in English
    return [
      "Yes.",
      "No.",
      "Perhaps.",
      "The answer is unclear at this time.",
      "Focus and ask again.",
      "You already know the answer.",
      "Trust your intuition.",
      "The stars are not aligned for that.",
      "Without a doubt.",
      "It is decidedly so.",
      "Look for the signs.",
      "A new perspective is needed.",
      "Patience is a virtue.",
      "The timing is right.",
      "Proceed with caution.",
      "Let it go."
    ];
  }
}
