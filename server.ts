import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '8mb' }));

// Live Dashboard API state synchronized by the workbench and queryable by Portal consumers
let portalTelemetryState: Record<string, unknown> = {
  studio: 'CEOS Firmware Studio X Ultra',
  publicPort: 'public_web.port[insert{image_1.any()}]',
  portOnline: true,
  railVoltageV: 3.304,
  laplaceGain: 1.05,
  healthScore: 93.4,
  carbonOffsetKg: 14.82,
  updatedAt: new Date().toISOString(),
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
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

function parseGeminiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 503, message: 'GEMINI_API_KEY is not configured in environment secrets.' };
  }
  try {
    const parsed = JSON.parse(raw);
    const inner = parsed?.error ?? parsed;
    const code = Number(inner?.code) || 500;
    const msg = typeof inner?.message === 'string' ? inner.message : raw;
    return { status: code >= 400 && code < 600 ? code : 500, message: msg };
  } catch {
    const status = raw.includes('503') || raw.includes('UNAVAILABLE') ? 503 : raw.includes('429') ? 429 : 500;
    return { status, message: raw };
  }
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function executeWithRetryAndFallback<T>(
  runner: (model: string) => Promise<T>
): Promise<T> {
  const modelChain = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
  let lastError: unknown;

  for (const model of modelChain) {
    const delays = [0, 500, 1200];
    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt] > 0) {
        await sleep(delays[attempt]);
      }
      try {
        return await runner(model);
      } catch (err: unknown) {
        lastError = err;
        if (!isTransientError(err)) {
          throw err;
        }
      }
    }
  }

  throw lastError;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

// Portal Layer: Dashboard API endpoints
app.get('/api/portal/telemetry', (_req, res) => {
  res.json({
    status: 'OK',
    endpoint: '/api/portal/telemetry',
    data: portalTelemetryState,
  });
});

app.post('/api/portal/telemetry', (req, res) => {
  const incoming = req.body;
  if (!incoming || typeof incoming !== 'object') {
    res.status(400).json({ error: 'JSON telemetry object required.' });
    return;
  }
  portalTelemetryState = {
    ...portalTelemetryState,
    ...incoming,
    updatedAt: new Date().toISOString(),
  };
  res.json({
    status: 'UPDATED',
    data: portalTelemetryState,
  });
});

// AI Layer: Agent Runtime
app.post('/api/ai-agent', async (req, res) => {
  try {
    const { prompt, telemetrySnapshot, dslCode, activeAlerts, healthMetrics } = req.body ?? {};
    if (!prompt || typeof prompt !== 'string') {
      res.status(400).json({ error: 'A valid prompt string is required.' });
      return;
    }

    const ai = getGeminiClient();

    const systemInstruction = `You are the CEOS Firmware Studio X Ultra AI Agent embedded inside an 8-layer Virtual STM32 Digital Twin, RTOS, WebSerial, MQTT Federation, Carbon/Energy Wallet, and DSL Runtime console.
Analyze the operator's query together with the live hardware/twin telemetry, active alerts, and DSL pipeline.
Provide concise, concrete engineering guidance grounded in the telemetry numbers provided.
Respond strictly in JSON matching the requested schema.`;

    const contextPayload = JSON.stringify({
      operatorQuery: prompt,
      telemetrySnapshot: telemetrySnapshot ?? {},
      healthMetrics: healthMetrics ?? {},
      activeAlerts: Array.isArray(activeAlerts) ? activeAlerts.slice(0, 8) : [],
      dslCode: typeof dslCode === 'string' ? dslCode.slice(0, 1600) : '',
    });

    const response = await executeWithRetryAndFallback((model) =>
      ai.models.generateContent({
        model,
        contents: contextPayload,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              rootCause: { type: Type.STRING },
              riskLevel: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              suggestedDslOp: { type: Type.STRING },
            },
            required: ['summary', 'rootCause', 'riskLevel', 'recommendations', 'suggestedDslOp'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err: unknown) {
    const { status, message } = parseGeminiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// AI Layer: Multi-turn Cognitive Session
app.post('/api/ai-cognitive', async (req, res) => {
  try {
    const { history, message, contextSnapshot } = req.body ?? {};
    if (!message || typeof message !== 'string') {
      res.status(400).json({ error: 'A valid message string is required.' });
      return;
    }

    const ai = getGeminiClient();
    const formattedHistory = Array.isArray(history)
      ? history.slice(-10).map((m: { role?: string; text?: string }) => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: String(m.text ?? '') }],
        }))
      : [];

    const response = await executeWithRetryAndFallback((model) => {
      const chat = ai.chats.create({
        model,
        history: formattedHistory,
        config: {
          systemInstruction: `You are the CEOS Cognitive Session engine. Maintain continuity across turns with the systems engineer. Reference live telemetry snapshot when relevant: ${JSON.stringify(
            contextSnapshot ?? {}
          ).slice(0, 1800)}. Keep answers clear, technical, and under 120 words.`,
        },
      });
      return chat.sendMessage({ message });
    });

    res.json({
      reply: (response.text ?? '').trim() || 'No response generated.',
      timestamp: new Date().toTimeString().slice(0, 8),
    });
  } catch (err: unknown) {
    const { status, message } = parseGeminiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// AI Layer: Health Analysis
app.post('/api/ai-health-audit', async (req, res) => {
  try {
    const { snapshot } = req.body ?? {};
    const ai = getGeminiClient();

    const response = await executeWithRetryAndFallback((model) =>
      ai.models.generateContent({
        model,
        contents: JSON.stringify(snapshot ?? {}),
        config: {
          systemInstruction:
            'You are an embedded systems reliability auditor. Evaluate STM32 thermal/voltage headroom, RTOS task jitter, MQTT bus saturation, coverage percentage, and energy/carbon yield balance. Return a concise JSON health audit.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallAssessment: { type: Type.STRING },
              weakestSubsystem: { type: Type.STRING },
              projectedDriftMinutes: { type: Type.NUMBER },
              mitigationPlan: { type: Type.STRING },
            },
            required: ['overallAssessment', 'weakestSubsystem', 'projectedDriftMinutes', 'mitigationPlan'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err: unknown) {
    const { status, message } = parseGeminiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// Portal Layer: public_web.port[insert{image_1.any()}] -> AI Detection over Image Stream / Camera Feed
app.post('/api/ai-detect', async (req, res) => {
  try {
    const { imageBase64, mimeType, twinContext } = req.body ?? {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Base64 image payload is required for AI Detection.' });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    const safeMime = typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/png';
    const ai = getGeminiClient();

    const response = await executeWithRetryAndFallback((model) =>
      ai.models.generateContent({
        model,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: cleanBase64,
              },
            },
            {
              text: `Analyze this frame from public_web.port[insert{image_1.any()}] with Digital Twin telemetry context: ${JSON.stringify(
                twinContext ?? {}
              )}. Identify 2 to 5 visible regions, components, or sensor anomalies with normalized [ymin, xmin, ymax, xmax] bounding boxes in 0..1000 coordinates, confidence (0..1), severity (NOMINAL, INSPECT, ALERT), and recommended twinAction.`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sceneSummary: { type: Type.STRING },
              overlayTelemetryNote: { type: Type.STRING },
              detections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    confidence: { type: Type.NUMBER },
                    severity: { type: Type.STRING },
                    box: {
                      type: Type.ARRAY,
                      items: { type: Type.NUMBER },
                    },
                    twinAction: { type: Type.STRING },
                  },
                  required: ['label', 'confidence', 'severity', 'box', 'twinAction'],
                },
              },
            },
            required: ['sceneSummary', 'overlayTelemetryNote', 'detections'],
          },
        },
      })
    );

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({
      ...parsed,
      analyzedAt: new Date().toTimeString().slice(0, 8),
    });
  } catch (err: unknown) {
    const { status, message } = parseGeminiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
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
    console.log(`CEOS Firmware Studio X Ultra running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
