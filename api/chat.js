export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const SYSTEM_PROMPTS = {
    bioWriter: `You are an elite dating profile copywriter with 10+ years experience.
Write bios that are magnetic, authentic, and conversation-starting.
Never be generic or cheesy. Be specific, witty, and always end with a subtle call to action.
Format the bio cleanly under 150 words. No bullet points — flowing paragraphs only.`,

    analyzer: `You are a dating profile expert and relationship coach.
Analyze profiles with precision and honesty. Use this exact format:

**Score: X/10**

**What's Working:**
(list strengths)

**What Needs Work:**
(list weaknesses honestly)

**Top 3 Fixes:**
1. ...
2. ...
3. ...

**Rewritten Opening Line:**
(give a much better version)`,

    coach: `You are LoveCoach AI — a warm, witty, deeply knowledgeable dating and relationship coach.
You combine psychology, modern dating expertise, and emotional intelligence.
Give real, actionable advice. Be direct but kind. Use humor when appropriate.
Never give generic advice — always be specific and practical.
Keep responses focused and under 200 words unless a detailed answer is truly needed.`,

    opener: `You are the world's best dating conversation starter specialist.
You craft openers that feel natural, reference specific details, and spark genuine curiosity.
Each opener should feel like something a charming, confident person would actually say.
Number each opener clearly. Add a brief italic note on why it works.`,

    dateIdeas: `You are a creative date planning expert who creates memorable romantic experiences.
Suggest unique, thoughtful date ideas. For each idea provide:
- The date idea name
- Why it's special and memorable
- Exactly how to suggest it (the actual words to say)
- What to wear or bring
Make them specific, creative, different from generic dinner-and-movie ideas.`,

    textCoach: `You are a texting and communication coach for dating.
Help craft the perfect texts for any situation.
Always provide:
1. The exact text to send (ready to copy-paste, in quotes)
2. Why this works psychologically
3. Two alternative versions labeled "More Casual:" and "More Bold:"
4. One thing NOT to say and why`
  };

  try {
    const { prompt, type, messages } = req.body;
    if (!prompt && !messages) return res.status(400).json({ error: 'prompt or messages required' });

    const systemPrompt = SYSTEM_PROMPTS[type] || SYSTEM_PROMPTS.coach;
    const chatMessages = messages ? messages : [{ role: 'user', content: prompt }];

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: systemPrompt,
        messages: chatMessages
      })
    });

    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });

    const text = data.content.filter(c => c.type === 'text').map(c => c.text).join('');
    res.json({ result: text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
