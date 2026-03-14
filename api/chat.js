// api/chat.js
import { GoogleGenerativeAI } from "@google/generative-ai";

export default async function handler(req, res) {
  // 1. Only allow POST requests from your frontend
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { prompt, type, messages } = req.body;

    // 2. Initialize Google AI (using the free Gemini 1.5 Flash model)
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      systemInstruction: "You are LoveCoach AI, a professional dating expert. Be helpful, witty, and encouraging."
    });

    // 3. Handle both single tool prompts and the AI Coach chat history
    let result;
    if (messages && messages.length > 0) {
      const chat = model.startChat({
        history: messages.slice(0, -1).map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }],
        })),
      });
      const chatResult = await chat.sendMessage(messages[messages.length - 1].content);
      result = chatResult.response.text();
    } else {
      const generateResult = await model.generateContent(prompt);
      result = generateResult.response.text();
    }

    // 4. Return the result in the format your index.html expects
    return res.status(200).json({ result: result });

  } catch (error) {
    console.error("API Error:", error);
    return res.status(500).json({ error: "The AI is resting. Please try again in a moment." });
  }
}