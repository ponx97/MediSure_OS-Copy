import { GoogleGenAI } from "@google/genai";
import { Claim, Member } from "../types";

// Always initialize with the named parameter `apiKey` and obtain it from `process.env.API_KEY`.
// Prohibited models like `gemini-2.5-flash` have been replaced with `gemini-3-flash-preview`.

export const analyzeClaim = async (claim: Claim, memberHistory: string): Promise<string> => {
  // Initialize GoogleGenAI with the required configuration right before making an API call.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const prompt = `
      You are an expert AI medical claims adjudicator. Analyze the following insurance claim.
      
      Claim Details:
      - Diagnosis: ${claim.diagnosisCode}
      - Procedure: ${claim.procedureCode}
      - Description: ${claim.description}
      - Amount: $${claim.amountBilled}
      
      Member Context: ${memberHistory}

      Please provide a brief assessment including:
      1. Consistency between diagnosis and procedure.
      2. Potential fraud flags (if any).
      3. Recommendation (Approve, Reject, or Request Info).
      4. A suggested explanation for the decision.
      
      Keep the response concise and professional.
    `;

    // Query GenAI using `ai.models.generateContent` with both the model name and prompt.
    // Use gemini-3-flash-preview for basic reasoning tasks.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    // Access the generated text using the `.text` property on the response object.
    return response.text || "No analysis could be generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error generating analysis. Please try again later.";
  }
};

export const chatWithPolicyAdvisor = async (query: string, policyDetails: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
     const prompt = `
      You are a helpful Health Insurance Policy Advisor. 
      Policy Details: ${policyDetails}

      User Question: "${query}"

      Answer the user's question based strictly on the policy details provided. 
      If the answer isn't clear from the policy, advise them to contact support.
      Keep it friendly and concise.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
    });
    
    // The `.text` property returns the extracted string output.
    return response.text || "I couldn't generate an answer.";
  } catch (e) {
    console.error(e);
    return "Service unavailable.";
  }
}
