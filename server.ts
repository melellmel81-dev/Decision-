import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getApiErrorStatus(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
  if (msg.includes('400') || msg.includes('API_KEY_INVALID')) return 400;
  return 500;
}

// 1. AI Brain-Dump Auto-Categorizer & Decision Autopilot
app.post('/api/ai/triage', async (req, res) => {
  try {
    const { brainDump, energyLevel = 'steady', activeRules = [] } = req.body ?? {};
    if (typeof brainDump !== 'string' || brainDump.trim().length < 2) {
      res.status(400).json({ error: 'Please share at least one task or decision to sort.' });
      return;
    }

    const ai = getGeminiClient();
    const rulesSummary = Array.isArray(activeRules) && activeRules.length > 0
      ? activeRules
          .slice(0, 10)
          .map((r: { triggerCondition?: string; defaultDecision?: string }) => `- If "${r.triggerCondition}" -> "${r.defaultDecision}"`)
          .join('\n')
      : 'None provided.';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `User's current mental energy: ${energyLevel}.\nActive personal If-Then autopilot rules:\n${rulesSummary}\n\nBrain dump to sort and lighten:\n"""\n${brainDump.slice(0, 2000)}\n"""`,
      config: {
        systemInstruction: `You are Buoyant's upbeat, science-backed cognitive load coach for busy working professionals and parents.
Break the user's messy brain dump into discrete items (max 8 items).
For each item:
- Classify domain: "work" | "family" | "self".
- Classify kind: "decision" if it involves choosing/figuring out something low-to-medium stakes (e.g. dinner, snacks, clothes, gift ideas, weekend activity), otherwise "task".
- Choose the smartest science-backed method:
  * "autopilot" when it's a low-priority decision you can effortlessly resolve right now (supply a warm, decisive "autopilotChoice" and set status to "autopiloted").
  * "drop-guilt-free" if energy is "fumes" and the item is perfectionism/low-impact (set status to "released" and explain why releasing it protects family/work sanity).
  * "two-minute" if it takes <= 3 minutes.
  * "do-first" if it's high-impact and belongs in Today's Top 3 (mark at most 2 items isTopThree: true).
  * "batch" if it belongs in a grouped admin/errand block.
- Keep title <= 120 chars, aiReasoning <= 220 chars (warm, zero-guilt, citing science like decision fatigue or Zeigarnik offloading), autopilotChoice <= 160 chars (empty string if not autopilot).`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              domain: { type: Type.STRING },
              method: { type: Type.STRING },
              kind: { type: Type.STRING },
              status: { type: Type.STRING },
              isTopThree: { type: Type.BOOLEAN },
              estimatedMinutes: { type: Type.INTEGER },
              aiReasoning: { type: Type.STRING },
              autopilotChoice: { type: Type.STRING },
            },
            required: ['title', 'domain', 'method', 'kind', 'status', 'isTopThree', 'estimatedMinutes', 'aiReasoning', 'autopilotChoice'],
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim());
    res.json({ items: Array.isArray(parsed) ? parsed : [] });
  } catch (err) {
    console.error('AI triage error:', err);
    res.status(getApiErrorStatus(err)).json({
      error: err instanceof Error ? err.message : 'Unable to sort tasks right now.',
    });
  }
});

// 2. AI Effortless Decision Resolver
app.post('/api/ai/decide', async (req, res) => {
  try {
    const { dilemma, energyLevel = 'steady', category = 'general' } = req.body ?? {};
    if (typeof dilemma !== 'string' || dilemma.trim().length < 2) {
      res.status(400).json({ error: 'Please describe the decision you want taken off your plate.' });
      return;
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Category: ${category}\nCurrent energy: ${energyLevel}\nDilemma: "${dilemma.slice(0, 600)}"`,
      config: {
        systemInstruction: `You are Buoyant's joyful, guilt-free Decision Autopilot for busy parents and professionals.
Your job is to eliminate decision fatigue by making ONE clear, confident, loving "satisficing" choice so the user doesn't have to burn prefrontal cortex fuel.
Return JSON with:
- choice: crisp 1-sentence decision they can follow right away.
- scienceReason: 1-2 upbeat sentences explaining the cognitive science (e.g. Herbert Simon's Satisficing, Baumeister's Decision Fatigue, Hick's Law) and why there is zero guilt.
- microSteps: 2 tiny, concrete 60-second next steps.
- permissionSlip: a short warm permission statement relieving parent/professional guilt.
- domain: "work" | "family" | "self".`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            choice: { type: Type.STRING },
            scienceReason: { type: Type.STRING },
            microSteps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            permissionSlip: { type: Type.STRING },
            domain: { type: Type.STRING },
          },
          required: ['choice', 'scienceReason', 'microSteps', 'permissionSlip', 'domain'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    console.error('AI decide error:', err);
    res.status(getApiErrorStatus(err)).json({
      error: err instanceof Error ? err.message : 'Unable to resolve decision right now.',
    });
  }
});

// 3. AI Daily Motivational Uplift
app.post('/api/ai/quote', async (req, res) => {
  try {
    const { energyLevel = 'steady', autopilotedCount = 0, completedCount = 0 } = req.body ?? {};
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Energy: ${energyLevel}. Decisions auto-piloted today: ${autopilotedCount}. Tasks completed: ${completedCount}. Generate one uplifting, fresh, non-cheesy motivational quote and a 1-sentence tailored encouragement.`,
      config: {
        systemInstruction: `Generate an authentic, energizing, guilt-free quote for busy working parents and professionals. Never invent fake attributions to famous historical figures—either quote a well-known verified proverb/thinker accurately OR attribute to "Buoyant Daily Uplift" for original behavioral-science wisdom.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            quoteText: { type: Type.STRING },
            author: { type: Type.STRING },
            theme: { type: Type.STRING },
            encouragement: { type: Type.STRING },
          },
          required: ['quoteText', 'author', 'theme', 'encouragement'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    console.error('AI quote error:', err);
    res.status(getApiErrorStatus(err)).json({
      error: err instanceof Error ? err.message : 'Unable to generate uplift right now.',
    });
  }
});

// 4. AI Convert E-Book Highlight/Note into Micro-Action
app.post('/api/ai/action-from-note', async (req, res) => {
  try {
    const { selectedText, note = '' } = req.body ?? {};
    if (typeof selectedText !== 'string' || selectedText.trim().length < 2) {
      res.status(400).json({ error: 'Highlight text is required.' });
      return;
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Highlighted passage: "${selectedText.slice(0, 1000)}"\nReader note: "${String(note).slice(0, 600)}"`,
      config: {
        systemInstruction: `Turn this book insight into one joyful, concrete 2-to-15-minute experiment or habit for a busy parent/professional.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            domain: { type: Type.STRING },
            method: { type: Type.STRING },
            estimatedMinutes: { type: Type.INTEGER },
            aiReasoning: { type: Type.STRING },
          },
          required: ['title', 'domain', 'method', 'estimatedMinutes', 'aiReasoning'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    console.error('AI action-from-note error:', err);
    res.status(getApiErrorStatus(err)).json({
      error: err instanceof Error ? err.message : 'Unable to convert note right now.',
    });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Buoyant server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
