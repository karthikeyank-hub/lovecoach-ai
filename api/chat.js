import { GoogleGenerativeAI } from "@google/generative-ai";

// Helper function for "Exponential Backoff" (waiting between retries)
const delay = (ms) => new Promise(res => setTimeout(res, ms));

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  let attempts = 0;
  const maxAttempts = 3;

  while (attempts < maxAttempts) {
    try {
      const { prompt, messages } = req.body;
      
      let result;
      if (messages && messages.length > 0) {
        // Trim history to prevent context overload
        const recentMessages = messages.slice(-8); 
        const chat = model.startChat({
          history: recentMessages.slice(0, -1).map(m => ({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: m.content }],
          })),
        });
        const chatResult = await chat.sendMessage(recentMessages[recentMessages.length - 1].content);
        result = chatResult.response.text();
      } else {
        const generateResult = await model.generateContent(prompt);
        result = generateResult.response.text();
      }

      return res.status(200).json({ result });

    } catch (error) {
      attempts++;
      console.error(`Attempt ${attempts} failed:`, error.message);

      // If it's a server error, wait and try again
      if (attempts < maxAttempts) {
        await delay(1000 * attempts); // Wait 1s, then 2s
      } else {
        return res.status(500).json({ error: "The AI is currently overloaded. Please try again in 10 seconds." });
      }
    }
  }
}
