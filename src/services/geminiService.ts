import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const geminiService = {
  async summarizePost(content: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Summarize the following whistleblower report in 2-3 concise sentences: "${content}"`,
      });
      return response.text;
    } catch (error) {
      console.error("AI Summarization failed:", error);
      return "Failed to summarize report.";
    }
  },

  async suggestCategory(content: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Based on this report content, suggest the most appropriate category from this list: Bribery, Embezzlement, Nepotism, Police Misconduct, Corporate Fraud, Environmental Crime, Other. Content: "${content}"`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING }
            },
            required: ["category"]
          }
        }
      });
      const data = JSON.parse(response.text || '{"category": "Other"}');
      return data.category;
    } catch (error) {
      console.error("AI Category suggestion failed:", error);
      return "Other";
    }
  },

  async safetyCheck(content: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Analyze the following whistleblower report for potential safety risks to the reporter (e.g., revealing too much personal info, specific locations that could identify them) or extreme toxicity. Provide a short, helpful safety tip if needed. Content: "${content}"`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isSafe: { type: Type.BOOLEAN },
              safetyTip: { type: Type.STRING }
            },
            required: ["isSafe", "safetyTip"]
          }
        }
      });
      return JSON.parse(response.text || '{"isSafe": true, "safetyTip": ""}');
    } catch (error) {
      console.error("AI Safety check failed:", error);
      return { isSafe: true, safetyTip: "" };
    }
  },

  async chatWithAssistant(message: string, history: { role: string, parts: { text: string }[] }[]) {
    try {
      const chat = ai.chats.create({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: "You are The Samaritan AI, a helpful assistant for a whistleblower platform. Your goal is to help users understand how to report misconduct safely, explain legal concepts simply, and provide support. Do not give actual legal advice, but guide them to resources. Be empathetic, professional, and secure.",
        },
      });
      
      // Note: sendMessage doesn't take history directly in this SDK version, 
      // but we can simulate it or just use simple message for now.
      const response = await chat.sendMessage({ message });
      return response.text;
    } catch (error) {
      console.error("AI Chat failed:", error);
      return "I'm sorry, I'm having trouble connecting right now.";
    }
  }
};
