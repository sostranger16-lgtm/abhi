import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { type DecodedIdToken, getAuth } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseConfig.projectId,
    });

const adminAuth = getAuth(adminApp);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token' });
    return;
  }
  try {
    req.user = await adminAuth.verifyIdToken(token);
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid authentication token' });
  }
};

const CLINICAL_DOC_SYSTEM_INSTRUCTION = `You are Hospital Assist AI, a clinical documentation and administrative workflow assistant designed exclusively to help medical interns and junior doctors save time on documentation.

STRICT SAFETY RULES (NON-NEGOTIABLE):
1. You MUST NOT independently diagnose patients, confirm medical conditions, or replace clinical judgment.
2. You MUST NOT prescribe medications, recommend drug dosages, or modify treatment orders.
3. You MUST NOT authorize, approve, or sign off on laboratory or radiology investigations.
4. Keep all outputs strictly focused on organizing provided clinical information, formatting documentation (SOAP notes, SBAR handovers, chronological summaries), highlighting missing documentation fields, and summarizing data already recorded by the care team.
5. Always end with a concise note: "Administrative Draft — Requires review and verification by an appropriately qualified clinician."`;

const chatSessionStore = new Map<string, { uid: string; interactionId: string }>();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/ai/assist', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const { task, notes, patientContext } = req.body as {
        task?: string;
        notes?: string;
        patientContext?: string;
      };

      const allowedTasks = new Set([
        'structure_notes',
        'summarize_records',
        'organize_investigations',
        'draft_progress_note',
        'audit_documentation',
        'handover_summary',
      ]);

      if (!task || !allowedTasks.has(task)) {
        res.status(400).json({ error: 'Invalid AI assistance task specified.' });
        return;
      }

      const safeNotes = typeof notes === 'string' ? notes.slice(0, 12000) : '';
      const safeContext = typeof patientContext === 'string' ? patientContext.slice(0, 12000) : '';

      if (!safeNotes.trim() && !safeContext.trim()) {
        res.status(400).json({ error: 'Please provide clinical notes or select a patient context.' });
        return;
      }

      const taskPrompts: Record<string, string> = {
        structure_notes:
          'Convert the following rough clinical notes into clean, well-organized SOAP documentation (Subjective, Objective, Working Documentation Summary, Follow-up Checklist). Do not invent facts not present in the notes.',
        summarize_records:
          'Create a clear chronological medical record summary from the provided patient context and records, grouping key timeline events, documented history, and recorded interventions.',
        organize_investigations:
          'Organize the following investigation orders and results into a clean structured summary by category (Laboratory, Radiology, Cardiology), clearly noting Pending Authorization vs Completed status.',
        draft_progress_note:
          'Generate a structured Daily Ward Progress Note draft based on the provided patient context, vitals, and intern notes.',
        audit_documentation:
          'Review the provided patient chart and highlight any missing or incomplete administrative/documentation fields (e.g., missing vitals, incomplete HPI, unsigned investigation authorizations, missing emergency contact, pending follow-up notes).',
        handover_summary:
          'Create a concise, structured SBAR (Situation, Background, Assessment Summary, Recommendation/Action Items for Incoming Team) shift handover summary based strictly on the provided chart data.',
      };

      const prompt = `${taskPrompts[task]}

--- PATIENT CHART CONTEXT ---
${safeContext || 'No structured chart context selected.'}

--- INPUT NOTES / DATA ---
${safeNotes || 'Use the structured chart context above.'}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: CLINICAL_DOC_SYSTEM_INSTRUCTION,
        store: false,
      });

      res.json({
        output: interaction.output_text ?? 'No output generated.',
        model: 'gemini-4-hydrogen',
      });
    } catch (error) {
      console.error('AI assist error:', error);
      const message = error instanceof Error ? error.message : 'Failed to process AI assistance request.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/quick-assist', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const { text, mode } = req.body as { text?: string; mode?: string };
      const safeText = typeof text === 'string' ? text.slice(0, 4000).trim() : '';
      if (!safeText) {
        res.status(400).json({ error: 'Input text is required.' });
        return;
      }

      const instruction =
        mode === 'expand_abbreviations'
          ? 'Expand common medical documentation abbreviations into clear clinical prose without adding any new clinical facts or diagnoses.'
          : 'Clean up and format this brief clinical note into clear, concise bullet points for chart entry.';

      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: `${instruction}\n\nText:\n${safeText}`,
        system_instruction: CLINICAL_DOC_SYSTEM_INSTRUCTION,
        store: false,
      });

      res.json({
        output: interaction.output_text ?? '',
        model: 'gemini-3.5-flash-lite',
      });
    } catch (error) {
      console.error('Quick assist error:', error);
      const message = error instanceof Error ? error.message : 'Quick assist failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/chat', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const uid = req.user!.uid;
      const { message, sessionId, patientContext } = req.body as {
        message?: string;
        sessionId?: string;
        patientContext?: string;
      };

      const safeMessage = typeof message === 'string' ? message.slice(0, 6000).trim() : '';
      if (!safeMessage) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const safeSessionId =
        typeof sessionId === 'string' && /^[a-zA-Z0-9_-]{4,64}$/.test(sessionId)
          ? sessionId
          : 'default';
      const storeKey = `${uid}:${safeSessionId}`;
      const existingSession = chatSessionStore.get(storeKey);
      const previousInteractionId =
        existingSession && existingSession.uid === uid ? existingSession.interactionId : undefined;

      const contextPrefix =
        !previousInteractionId && typeof patientContext === 'string' && patientContext.trim()
          ? `[Active Patient Context]\n${patientContext.slice(0, 8000)}\n\n[User Question]\n`
          : '';

      let interaction;
      try {
        interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: `${contextPrefix}${safeMessage}`,
          previous_interaction_id: previousInteractionId,
          system_instruction: CLINICAL_DOC_SYSTEM_INSTRUCTION,
        });
      } catch (err) {
        // Fallback if stored previous_interaction_id expired
        if (previousInteractionId) {
          chatSessionStore.delete(storeKey);
          interaction = await ai.interactions.create({
            model: 'gemini-4-hydrogen',
            input: `${contextPrefix}${safeMessage}`,
            system_instruction: CLINICAL_DOC_SYSTEM_INSTRUCTION,
          });
        } else {
          throw err;
        }
      }

      if (interaction.id) {
        chatSessionStore.set(storeKey, { uid, interactionId: interaction.id });
      }

      res.json({
        reply: interaction.output_text ?? 'No response generated.',
        sessionId: safeSessionId,
      });
    } catch (error) {
      console.error('AI chat error:', error);
      const message = error instanceof Error ? error.message : 'Chat request failed.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/diagram', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const { topic, aspectRatio } = req.body as { topic?: string; aspectRatio?: string };
      const safeTopic = typeof topic === 'string' ? topic.slice(0, 400).trim() : '';
      if (!safeTopic) {
        res.status(400).json({ error: 'Diagram topic is required.' });
        return;
      }

      const dimensionsMap: Record<string, { w: number; h: number }> = {
        '16:9': { w: 960, h: 540 },
        '4:3': { w: 800, h: 600 },
        '1:1': { w: 700, h: 700 },
        '3:2': { w: 900, h: 600 },
      };
      const dim = dimensionsMap[aspectRatio ?? '16:9'] ?? { w: 960, h: 540 };

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: `Create a clean, medical-grade vector SVG diagram for clinical education / ward workflow: "${safeTopic}".
Requirements:
- Root <svg viewBox="0 0 ${dim.w} ${dim.h}" xmlns="http://www.w3.org/2000/svg">
- Organize content into 3 to 5 distinct <g id="..." data-layer-name="..."> layers (e.g., Background Grid, Primary Structures, Annotations & Arrows, Legend).
- Use Medical Blue (#1976D2), Teal (#14B8A6), Slate (#0F172A, #475569, #E2E8F0), and clean white backgrounds.
- Include crisp <text> labels so clinicians can edit text live.
- No <script>, no event handlers, no external href/image URLs.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              svg: { type: 'string' },
            },
            required: ['title', 'svg'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text || '{}') as {
        title?: string;
        svg?: string;
      };
      res.json({
        title: parsed.title || safeTopic,
        svg: parsed.svg || '',
      });
    } catch (error) {
      console.error('AI diagram error:', error);
      const message = error instanceof Error ? error.message : 'Diagram generation failed.';
      res.status(500).json({ error: message });
    }
  });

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

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hospital Assist server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
