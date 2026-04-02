import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface DiagnosisResult {
  leafName: string;
  biologicalName: string;
  diseaseName: string;
  details: string;
  causes: string;
  solutions: string[];
  chemicalSolutions: string[];
  recoveryTime: string;
}

export async function diagnoseLeaf(base64Image: string): Promise<DiagnosisResult> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Analyze this image of a plant leaf and provide a detailed diagnosis.
    Include the following information in JSON format:
    - leafName: Common name of the plant.
    - biologicalName: Scientific/Biological name of the plant.
    - diseaseName: Name of the disease identified.
    - details: A brief description of the problem.
    - causes: Why this disease occurred.
    - solutions: A list of organic or cultural solutions/preventions.
    - chemicalSolutions: A list of specific chemical treatments (fungicides, pesticides, etc.) and recommended dosages if possible.
    - recoveryTime: Estimated duration (in days or weeks) for the plant to show recovery or for the preventive measures to take full effect.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image.split(",")[1] || base64Image,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          leafName: { type: Type.STRING },
          biologicalName: { type: Type.STRING },
          diseaseName: { type: Type.STRING },
          details: { type: Type.STRING },
          causes: { type: Type.STRING },
          solutions: { type: Type.ARRAY, items: { type: Type.STRING } },
          chemicalSolutions: { type: Type.ARRAY, items: { type: Type.STRING } },
          recoveryTime: { type: Type.STRING },
        },
        required: ["leafName", "biologicalName", "diseaseName", "details", "causes", "solutions", "chemicalSolutions", "recoveryTime"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
}

export async function farmerChat(message: string, history: { role: "user" | "model"; parts: { text: string }[] }[]) {
  const model = "gemini-3-flash-preview";
  
  const chat = ai.chats.create({
    model,
    config: {
      systemInstruction: `
        You are an elite, highly powerful Agricultural Scientist and Assistant Bot. 
        Your knowledge is vast, covering crop pathology, soil science, irrigation, and modern farming techniques.
        
        Guidelines:
        - Explain complex agricultural concepts clearly and in detail.
        - When discussing diseases, pests, or crops, ALWAYS include relevant image samples using Markdown.
        - Use this format for images: ![Description](https://picsum.photos/seed/{keyword}/400/300) where {keyword} is a relevant term (e.g., 'wheat', 'pest', 'irrigation').
        - Perform precise calculations for land size (acres, hectares, sq ft) and chemical dosages.
        - Be authoritative yet encouraging.
        - Use rich markdown (bolding, lists, tables) for maximum clarity.
      `,
    },
  });

  // We manually handle history for now as per SDK examples
  const response = await ai.models.generateContent({
    model,
    contents: [...history, { role: "user", parts: [{ text: message }] }],
  });

  return response.text;
}
