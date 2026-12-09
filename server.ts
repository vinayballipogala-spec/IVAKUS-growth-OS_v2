import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '10mb' }));

const IVAKUS_GROUNDING = `
You are the Marketing & Sales Enablement Writer for Ivakus, an Indian apartment technology startup operating initially in Tirupati, Andhra Pradesh.
STRICT PRODUCT TRUTHS (NEVER VIOLATE OR INVENT CAPABILITIES):
1. Target market: Standalone apartment societies (primarily 15-75 flats) in Tier-2 Indian cities like Tirupati.
2. Pricing: Ivakus core apartment communication and management app is FREE FOREVER for standalone apartment societies. Do NOT invent paid apartment plans or annual subscriptions. (Discover is a future individual-level marketplace, NOT a society fee).
3. Verified Core Capabilities ONLY:
   - Money Ledger: Monthly maintenance dues tracking, resident UPI/payment screenshot proof upload, Treasurer one-tap approval & receipt tracking, aggregate summary + individual flat privacy, Excel export.
   - Association Notices & Voting: Official committee notices separated from noisy WhatsApp chats, polls/voting.
   - Documents Vault: Society documents, audit sheets, bylaws.
   - Resident Chat: Clean apartment communication separated from noisy groups.
   - Setup & Onboarding: Flat configuration (15-75 flats), committee roles (President, Secretary, Treasurer, Committee Member), verified invite link & QR code once apartment setup is verified.
   - Bilingual support: Natural Andhra Pradesh conversational Telugu and simple clear English, large-print/family support for senior citizens.
4. DO NOT claim hardware gate integration, boom barriers, CCTV, ANPR, biometric locks, automated bank reconciliation, or features outside the list above.
5. For Telugu output: Use natural Andhra Pradesh conversational Telugu suitable for Tirupati apartment committees and residents (avoid stiff robotic literal translations). Always include an honest English back-translation meaning check.
6. Product copy style: Refer to buildings as "apartment", "apartment building", "apartment workspace", or "residential association" — do NOT use the word "community" in customer-facing copy.
`;

function getGeminiClients(apiKey: string) {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  const ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return { ai, ttsAi };
}

function requireValidApiKey(res: express.Response): string | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(400).json({
      error:
        'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.',
    });
    return null;
  }
  return apiKey;
}

interface ParsedGeminiError {
  status: number;
  code: string;
  userMessage: string;
  isRetryable: boolean;
  isZeroQuota: boolean;
}

function parseGeminiError(err: unknown): ParsedGeminiError {
  const raw = err instanceof Error ? err.message : String(err || 'Gemini request failed');
  const errObj = err as { status?: number; code?: number } | undefined;
  let status = typeof errObj?.status === 'number' ? errObj.status : 500;
  let apiCode = '';

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (typeof parsed?.error?.code === 'number') status = parsed.error.code;
      if (typeof parsed?.error?.status === 'string') apiCode = parsed.error.status;
    } catch {
      // ignore JSON parse issues
    }
  }

  if (status === 429 || apiCode === 'RESOURCE_EXHAUSTED' || /RESOURCE_EXHAUSTED|"code":429/i.test(raw)) {
    const isZeroQuota = /limit:\s*0\b/i.test(raw);
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      isRetryable: !isZeroQuota,
      isZeroQuota,
      userMessage:
        'Gemini API quota or rate limit reached (429). Wait 30–60 seconds and scan 1–2 pockets at a time, or select a billing-enabled API key in Settings > Secrets to increase your quota.',
    };
  }

  if (status === 403 || apiCode === 'PERMISSION_DENIED' || /PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      isRetryable: false,
      isZeroQuota: false,
      userMessage:
        'Gemini API permission denied (403). Please verify your API key in Settings > Secrets.',
    };
  }

  if (status === 400 || apiCode === 'API_KEY_INVALID' || /API_KEY_INVALID/i.test(raw)) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      isRetryable: false,
      isZeroQuota: false,
      userMessage:
        'Invalid Gemini API request or key (400). Please check your API key in Settings > Secrets.',
    };
  }

  if (status === 404 || apiCode === 'NOT_FOUND') {
    return {
      status: 404,
      code: 'NOT_FOUND',
      isRetryable: false,
      isZeroQuota: false,
      userMessage: 'Requested Gemini model was not found (404).',
    };
  }

  if (status === 503 || status === 500) {
    return {
      status,
      code: apiCode || 'UPSTREAM_UNAVAILABLE',
      isRetryable: true,
      isZeroQuota: false,
      userMessage: raw,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    code: apiCode || 'GEMINI_ERROR',
    isRetryable: false,
    isZeroQuota: false,
    userMessage: raw,
  };
}

async function withGeminiRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const parsed = parseGeminiError(err);
      if (!parsed.isRetryable || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 1100 * Math.pow(2, attempt) + Math.floor(Math.random() * 350);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastErr;
}

function sendGeminiError(res: express.Response, contextLabel: string, err: unknown) {
  const parsed = parseGeminiError(err);
  console.warn(`Gemini ${contextLabel} (${parsed.status} ${parsed.code}): ${parsed.userMessage}`);
  res.status(parsed.status).json({ error: parsed.userMessage, code: parsed.code });
}

app.post('/api/gemini/generate-asset', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const {
    stage,
    salesStep,
    audience,
    format,
    objective,
    language,
    productFeature,
    distributionChannel,
    existingTitle,
    customContext,
    brandKit,
  } = req.body || {};

  if (!stage || !audience || !format) {
    res.status(400).json({ error: 'Stage, target audience, and asset format are required.' });
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);

    const brandSection = brandKit
      ? `
BRAND KIT SYSTEM (APPLY STRICTLY):
- Brand & Tagline: ${brandKit.brandName || 'Ivakus'} — ${brandKit.tagline || '100% Free Forever for 15–75 Flat Apartments'}
- Palette: Primary ${brandKit.colors?.primaryHex || '#7C1D2E'}, Deep ${brandKit.colors?.deepHex || '#4C0D1A'}, Soft Tint ${brandKit.colors?.softTintHex || '#FDF5F7'}, Ink ${brandKit.colors?.inkHex || '#18181B'}
- Typography: ${brandKit.typography?.displayFont || 'Plus Jakarta Sans'} (English), ${brandKit.typography?.teluguFont || 'Noto Sans Telugu'} (Telugu), ${brandKit.typography?.monoFont || 'IBM Plex Mono'} (Codes/Numbers)
- Voice & Tone: ${brandKit.voiceTone || 'Warm, respectful Tirupati Telugu & clear simple English'}
- Signature Footer: ${brandKit.footerSignature || 'Ivakus · Built for Tirupati Apartment Committees · 100% Free Forever'}
${Array.isArray(brandKit.verifiedPromises) && brandKit.verifiedPromises.length ? `- Verified Promises:\n  ${brandKit.verifiedPromises.map((p: string) => `* ${p}`).join('\n  ')}` : ''}
${Array.isArray(brandKit.forbiddenClaims) && brandKit.forbiddenClaims.length ? `- Forbidden Claims:\n  ${brandKit.forbiddenClaims.map((c: string) => `* ${c}`).join('\n  ')}` : ''}
`
      : '';

    const userPrompt = `
Generate a complete, ready-to-review Ivakus sales enablement / marketing asset using the specifications below:
- Pipeline Stage: ${stage}
${salesStep ? `- Sales Step: ${salesStep}` : ''}
- Target Audience: ${audience}
- Asset Format: ${format}
- Communication Objective: ${objective || 'Educate and move to next stage'}
- Language Preference: ${language || 'Telugu + English'}
- Related Product Feature: ${productFeature || 'Core Platform'}
- Distribution Channel: ${distributionChannel || 'Rep WhatsApp'}
${existingTitle ? `- Asset Slot / Title: ${existingTitle}` : ''}
${customContext ? `- Additional Executive / Objection Context: ${customContext}` : ''}
${brandSection}
Return valid JSON matching the requested schema.
For visualDirection and generationPrompt: write practical, production-ready art direction and prompts compatible with Gemini Image, Claude/Canva, and Google Flow (Veo) referencing the exact Brand Kit colors/fonts and authentic Tirupati standalone apartment environments (warm natural light, standalone 3-5 floor Indian apartment building, society notice board, clean smartphone screen showing Ivakus Money Ledger or Notices — never fabricated futuristic sci-fi or gated mega-township visuals).
`;

    const response = await withGeminiRetry(() =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction: IVAKUS_GROUNDING,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              assetName: {
                type: Type.STRING,
                description: 'Concise descriptive title of the asset.',
              },
              contentBrief: {
                type: Type.STRING,
                description: 'Why and when an executive should use this asset at this stage.',
              },
              headlineEn: {
                type: Type.STRING,
                description: 'Clear English headline.',
              },
              headlineTe: {
                type: Type.STRING,
                description: 'Natural Andhra Pradesh conversational Telugu headline.',
              },
              bodyEn: {
                type: Type.STRING,
                description: 'Complete English copy, script, or structured outline.',
              },
              bodyTe: {
                type: Type.STRING,
                description: 'Natural Andhra Pradesh conversational Telugu copy or script.',
              },
              backTranslation: {
                type: Type.STRING,
                description: 'Literal English meaning check verifying the Telugu text accuracy.',
              },
              visualDirection: {
                type: Type.STRING,
                description: 'Layout, typography, and real Ivakus brand reference guidance.',
              },
              generationPrompt: {
                type: Type.STRING,
                description: 'Production-ready Gemini Image or Google Flow prompt.',
              },
              suggestedCta: {
                type: Type.STRING,
                description: 'Specific next-step Call To Action appropriate for this stage.',
              },
            },
            required: [
              'assetName',
              'contentBrief',
              'headlineEn',
              'headlineTe',
              'bodyEn',
              'bodyTe',
              'backTranslation',
              'visualDirection',
              'generationPrompt',
              'suggestedCta',
            ],
          },
        },
      })
    );

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ asset: parsed, model: 'gemini-4-hydrogen' });
  } catch (err: unknown) {
    sendGeminiError(res, 'generate-asset', err);
  }
});

app.post('/api/gemini/voice-autofill', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    res.status(400).json({
      error:
        'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.',
    });
    return;
  }

  const { audioBase64, mimeType, transcript: providedTranscript, buildingName, currentStage, referenceDate } =
    req.body || {};

  if (!audioBase64 && (!providedTranscript || !String(providedTranscript).trim())) {
    res.status(400).json({ error: 'Provide either recorded audio or a voice/text note.' });
    return;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let transcript = providedTranscript ? String(providedTranscript).trim() : '';

    if (audioBase64) {
      const cleanMime = typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';

      const transcriptionResp = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMime,
                data: String(audioBase64),
              },
            },
            {
              text: 'Transcribe this field sales executive voice update about an apartment building in Tirupati. The speech may mix English and Telugu (or Indian names/places). Output a clear, accurate transcript.',
            },
          ],
        },
      });

      transcript = (transcriptionResp.text ?? '').trim();
      if (!transcript) {
        res.status(502).json({ error: 'Could not transcribe audio. Please speak clearly or type a short note.' });
        return;
      }
    }

    const extractionResp = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `
Reference date (today in IST): ${referenceDate || '2026-12-05'}
Building: ${buildingName || 'Apartment Building'}
Current pipeline stage: ${currentStage || 'PROSPECTING'}

Field executive update:
"""
${transcript}
"""

Extract only facts explicitly stated or clearly implied in this update. Leave fields null/omitted if not mentioned. Do NOT guess or fabricate phone numbers, flat counts, or outcomes that weren't said.`,
      config: {
        systemInstruction: `You convert quick field sales updates from Ivakus executives in Tirupati into structured CRM fields.
Map values strictly to allowed enum strings:
- watchmanAvailable, whatsappUsage, moneyDisputes, presidentActivelyManagesFunds, demoOffered: "Yes" | "No" | "Unknown"
- contactRole: "President" | "Secretary" | "Treasurer" | "Committee member" | "Resident" | "Watchman" | "Building manager" | "Champion" | "Other"
- outreachOutcome: "No answer" | "Message sent" | "Response received" | "Conversation established" | "Other"
- currentMoneyTrackingMethod: "Notebook/register" | "Excel" | "Existing software/app" | "WhatsApp/manual" | "Other" | "Unknown"
- mainProblemIdentified: "Maintenance collection tracking" | "Expense transparency" | "Communication gaps" | "Disputes/misunderstandings" | "Record keeping" | "No major problem identified" | "Other"
- interestLevel: "Interested" | "Unsure" | "Not interested"
- decisionStatus: "Pending" | "Approved" | "Rejected"
- demoStatus: "Not scheduled" | "Scheduled" | "Completed" | "Rescheduled" | "Cancelled" | "Skipped"
For dates (nextActionDate, expectedDecisionDate), return YYYY-MM-DD based on reference date (e.g. "tomorrow" -> reference date + 1 day).`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summaryNote: {
              type: Type.STRING,
              description: 'Clean 1-2 sentence plain-English summary of what happened.',
            },
            estimatedFlats: { type: Type.INTEGER, nullable: true },
            monthlyMaintenance: { type: Type.INTEGER, nullable: true },
            watchmanAvailable: { type: Type.STRING, nullable: true },
            whatsappUsage: { type: Type.STRING, nullable: true },
            moneyDisputes: { type: Type.STRING, nullable: true },
            contactName: { type: Type.STRING, nullable: true },
            contactPhone: { type: Type.STRING, nullable: true },
            contactRole: { type: Type.STRING, nullable: true },
            outreachOutcome: { type: Type.STRING, nullable: true },
            twoWayConversationConfirmed: { type: Type.BOOLEAN, nullable: true },
            currentMoneyTrackingMethod: { type: Type.STRING, nullable: true },
            mainProblemIdentified: { type: Type.STRING, nullable: true },
            presidentActivelyManagesFunds: { type: Type.STRING, nullable: true },
            ivakusIntroduced: { type: Type.BOOLEAN, nullable: true },
            demoOffered: { type: Type.STRING, nullable: true },
            demoStatus: { type: Type.STRING, nullable: true },
            interestLevel: { type: Type.STRING, nullable: true },
            decisionStatus: { type: Type.STRING, nullable: true },
            expectedDecisionDate: { type: Type.STRING, nullable: true },
            questionsObjections: { type: Type.STRING, nullable: true },
            objectionResolutionNotes: { type: Type.STRING, nullable: true },
            nextAction: { type: Type.STRING, nullable: true },
            nextActionDate: { type: Type.STRING, nullable: true },
            detectedLabels: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Short human-readable tags summarizing extracted facts, e.g. "36 flats", "Secretary Koteswara Rao".',
            },
          },
          required: ['summaryNote', 'detectedLabels'],
        },
      },
    });

    const rawJson = (extractionResp.text ?? '').trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty extraction response.' });
      return;
    }

    const extracted = JSON.parse(rawJson);
    res.json({
      transcript,
      summaryNote: extracted.summaryNote || transcript,
      detectedLabels: Array.isArray(extracted.detectedLabels) ? extracted.detectedLabels : [],
      fields: extracted,
    });
  } catch (err: unknown) {
    sendGeminiError(res, 'voice-autofill', err);
  }
});

app.post('/api/gemini/gate-scan', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { imageBase64, imageMimeType, audioBase64, audioMimeType, noteText } =
    req.body || {};

  if (!imageBase64 && !audioBase64 && (!noteText || !String(noteText).trim())) {
    res.status(400).json({ error: 'Provide a gate/nameboard photo, voice memo, or quick note.' });
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);
    let transcript = noteText ? String(noteText).trim() : '';

    if (audioBase64) {
      const cleanMime =
        typeof audioMimeType === 'string' && audioMimeType.startsWith('audio/')
          ? audioMimeType.split(';')[0]
          : 'audio/webm';

      const transcriptionResp = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            { inlineData: { mimeType: cleanMime, data: String(audioBase64) } },
            {
              text: 'Transcribe this quick field scout note outside a Tirupati apartment building (may mix English and Telugu). Include building name, locality, flat count, and contact name/phone if spoken.',
            },
          ],
        },
      });
      transcript = (transcriptionResp.text ?? '').trim();
    }

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (imageBase64) {
      const imgMime =
        typeof imageMimeType === 'string' && imageMimeType.startsWith('image/')
          ? imageMimeType
          : 'image/jpeg';
      parts.push({ inlineData: { mimeType: imgMime, data: String(imageBase64) } });
    }

    parts.push({
      text: `Extract apartment building details for an Ivakus Tirupati field sales rep from the attached apartment nameboard, notice board, gate sign, visiting card, or field note.
${transcript ? `Spoken/typed note: "${transcript}"` : 'Read all visible text from the attached photo (including Telugu and English boards, gate phone numbers, flat numbers like 101-408, or association year).'}

Valid Tirupati localities (pick closest if mentioned/visible, otherwise null):
Tiruchanur, Padmavathi Puram, Air Bypass Road, Avilala, MR Palli, Tata Nagar, Balaji Colony, Prakasam Nagar, SV University Area, Peruru, Korlagunta, Renigunta Road, Karakambadi, Settipalli, SV Nagar, KT Road, Alipiri Road, Bhavani Nagar, Ashok Nagar, NGO Colony, Leela Mahal Circle, Chandragiri Road.

Valid contact roles:
President, Secretary, Treasurer, Committee member, Resident, Watchman, Building manager, Champion, Other.

Valid buildingType values:
"Standalone Apartment", "Multi-block Apartment", "Builder Floor Society".

Also extract:
- gatePhone: any watchman/gate/office/committee phone number visible on the board (or null)
- watchmanName: watchman or caretaker name if stated (or null)
- completionYear: 4-digit year if painted on board/plaque like "Estd 2019" or "2021" (or null)
- buildingType: best match among the 3 allowed types
- isMegaTownship: true only if clearly a huge >90-flat gated community/township
- confidenceNote: 1 short sentence describing what was read from the photo/note (e.g. "Read 'Sri Sai Towers' and gate mobile from marble nameboard").

Do not invent phone numbers or flat counts if they are not visible or inferable.`,
    });

    let gateModelUsed = 'gemini-4-hydrogen';
    const runGateExtract = (modelName: string) =>
      ai.models.generateContent({
        model: modelName,
        contents: { parts },
        config: {
          thinkingConfig: {
            thinkingLevel:
              modelName === 'gemini-3.1-flash-lite'
                ? ThinkingLevel.MINIMAL
                : ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              buildingName: { type: Type.STRING, nullable: true },
              estimatedFlats: { type: Type.INTEGER, nullable: true },
              localityGuess: { type: Type.STRING, nullable: true },
              addressLandmark: { type: Type.STRING, nullable: true },
              contactName: { type: Type.STRING, nullable: true },
              contactPhone: { type: Type.STRING, nullable: true },
              contactRole: { type: Type.STRING, nullable: true },
              gatePhone: { type: Type.STRING, nullable: true },
              watchmanName: { type: Type.STRING, nullable: true },
              completionYear: { type: Type.INTEGER, nullable: true },
              buildingType: { type: Type.STRING, nullable: true },
              isMegaTownship: { type: Type.BOOLEAN, nullable: true },
              confidenceNote: { type: Type.STRING, nullable: true },
              notes: { type: Type.STRING, nullable: true },
            },
          },
        },
      });

    let extractionResp;
    try {
      extractionResp = await withGeminiRetry(() => runGateExtract('gemini-4-hydrogen'), 1);
    } catch (primaryErr) {
      if (parseGeminiError(primaryErr).status === 429) {
        gateModelUsed = 'gemini-3.1-flash-lite';
        extractionResp = await withGeminiRetry(() => runGateExtract('gemini-3.1-flash-lite'), 1);
      } else {
        throw primaryErr;
      }
    }

    const rawJson = (extractionResp.text ?? '').trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Could not extract gate details from input.' });
      return;
    }

    const parsed = JSON.parse(rawJson);
    res.json({
      transcript,
      fields: parsed,
      model: gateModelUsed,
    });
  } catch (err: unknown) {
    sendGeminiError(res, 'gate-scan', err);
  }
});

const TIRUPATI_SCAN_CENTROIDS: Record<string, { lat: number; lng: number }> = {
  Tiruchanur: { lat: 13.6081, lng: 79.4485 },
  'Padmavathi Puram': { lat: 13.6108, lng: 79.4402 },
  'Air Bypass Road': { lat: 13.6211, lng: 79.4239 },
  Avilala: { lat: 13.6129, lng: 79.4207 },
  'MR Palli': { lat: 13.6228, lng: 79.4078 },
  'Tata Nagar': { lat: 13.6279, lng: 79.4128 },
  'Balaji Colony': { lat: 13.6288, lng: 79.4186 },
  'Prakasam Nagar': { lat: 13.6245, lng: 79.4096 },
  'SV University Area': { lat: 13.6261, lng: 79.3998 },
  Peruru: { lat: 13.5994, lng: 79.4015 },
  Korlagunta: { lat: 13.6306, lng: 79.4302 },
  'Renigunta Road': { lat: 13.6371, lng: 79.4578 },
  Karakambadi: { lat: 13.6435, lng: 79.4682 },
  Settipalli: { lat: 13.6422, lng: 79.4754 },
  'SV Nagar': { lat: 13.6184, lng: 79.4364 },
  'KT Road': { lat: 13.6409, lng: 79.4201 },
  'Alipiri Road': { lat: 13.6468, lng: 79.4136 },
  'Bhavani Nagar': { lat: 13.6341, lng: 79.4152 },
  'Ashok Nagar': { lat: 13.6368, lng: 79.4254 },
  'NGO Colony': { lat: 13.6164, lng: 79.4312 },
  'Leela Mahal Circle': { lat: 13.6337, lng: 79.4271 },
  'Chandragiri Road': { lat: 13.6152, lng: 79.3948 },
};

const mapsDiscoveryCache = new Map<
  string,
  {
    expiresAt: number;
    payload: {
      items: Array<Record<string, unknown>>;
      groundingLinks: Array<{ title: string; uri: string; placeId?: string; locality: string }>;
      scannedAreas: string[];
      model: string;
    };
  }
>();

function inferLocalityFromText(
  text: string,
  selectedLocalities: string[]
): string {
  const lower = text.toLowerCase();
  for (const loc of selectedLocalities) {
    if (lower.includes(loc.toLowerCase())) return loc;
  }
  for (const loc of Object.keys(TIRUPATI_SCAN_CENTROIDS)) {
    if (lower.includes(loc.toLowerCase())) return loc;
  }
  return selectedLocalities[0] || 'Tiruchanur';
}

function inferKeywordFromName(name: string, keywords: string[]): string {
  const lower = name.toLowerCase();
  for (const kw of keywords) {
    if (lower.includes(kw.toLowerCase())) return kw;
  }
  return keywords[0] || 'Apartments';
}

function parseMapsDiscoveryLines(
  text: string,
  chunks: Array<{ title: string; uri: string; placeId?: string; locality: string }>,
  selectedLocalities: string[],
  selectedKeywords: string[]
) {
  const items: Array<Record<string, unknown>> = [];
  const usedNames = new Set<string>();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/^[-*•\d.)\s]+/, '').trim();
    if (!line.includes('|')) continue;
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length < 3) continue;

    const name = parts[0].replace(/\*+/g, '').trim();
    if (!name || name.length < 3 || /^name$/i.test(name)) continue;
    if (/(hotel|lodge|hospital|temple|restaurant|school|college|bank|atm)/i.test(name)) {
      continue;
    }

    const locality = inferLocalityFromText(
      `${parts[1] || ''} ${parts[2] || ''}`,
      selectedLocalities
    );
    const address = parts[2] || `${locality}, Tirupati`;
    const searchKeyword = parts[3] && selectedKeywords.includes(parts[3])
      ? parts[3]
      : inferKeywordFromName(name, selectedKeywords);
    const flatMatch = (parts[4] || '').match(/\d+/);
    const parsedFlats = flatMatch ? Number(flatMatch[0]) : null;
    const rawType = parts[5] || '';
    const buildingType = /multi/i.test(rawType)
      ? 'Multi-block Apartment'
      : /builder/i.test(rawType)
        ? 'Builder Floor Society'
        : 'Standalone Apartment';

    const matchedChunk = chunks.find((c) => {
      const a = c.title.toLowerCase().replace(/[^a-z0-9]/g, '');
      const b = name.toLowerCase().replace(/[^a-z0-9]/g, '');
      return a && b && (a.includes(b) || b.includes(a));
    });

    const key = name.toLowerCase();
    if (usedNames.has(key)) continue;
    usedNames.add(key);

    items.push({
      name,
      locality,
      address,
      searchKeyword,
      mapsUri: matchedChunk?.uri || null,
      placeId: matchedChunk?.placeId || null,
      estimatedFlats: parsedFlats && parsedFlats > 0 && parsedFlats < 1000 ? parsedFlats : null,
      buildingType,
      notes: matchedChunk ? 'Verified via Google Maps grounding' : 'Discovered via Tirupati grid scan',
    });
  }

  // Ensure any grounded apartment place chunks not listed in pipe format are still captured cleanly
  for (const chunk of chunks) {
    const lowerTitle = chunk.title.toLowerCase();
    if (/(hotel|lodge|hospital|temple|restaurant|school|college|bank|atm|bakery|pharmacy)/i.test(lowerTitle)) {
      continue;
    }
    if (usedNames.has(lowerTitle)) continue;
    if (!/(apartment|residency|enclave|tower|height|nilayam|plaza|arcade|flat|mansion|villas|homes)/i.test(lowerTitle)) {
      continue;
    }
    usedNames.add(lowerTitle);
    items.push({
      name: chunk.title,
      locality: chunk.locality,
      address: `${chunk.locality}, Tirupati`,
      searchKeyword: inferKeywordFromName(chunk.title, selectedKeywords),
      mapsUri: chunk.uri,
      placeId: chunk.placeId || null,
      estimatedFlats: null,
      buildingType: 'Standalone Apartment',
      notes: 'Verified via Google Maps grounding link',
    });
  }

  return items;
}

app.post('/api/gemini/maps-discovery', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { localities, keywords } = req.body || {};
  const selectedLocalities: string[] =
    Array.isArray(localities) && localities.length > 0
      ? localities.map((l) => String(l)).slice(0, 6)
      : ['MR Palli', 'Tiruchanur'];
  const selectedKeywords: string[] =
    Array.isArray(keywords) && keywords.length > 0
      ? keywords.map((k) => String(k)).slice(0, 6)
      : ['Apartments', 'Residency', 'Enclave', 'Towers'];

  const cacheKey = `${[...selectedLocalities].sort().join('|')}::${[...selectedKeywords].sort().join('|')}`;
  const cached = mapsDiscoveryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);
    const anchorLoc = selectedLocalities[0];
    const centroid =
      selectedLocalities.length === 1
        ? TIRUPATI_SCAN_CENTROIDS[anchorLoc] || { lat: 13.6288, lng: 79.4192 }
        : { lat: 13.6288, lng: 79.4192 };

    const batchedPrompt = `Find real residential apartment buildings in Tirupati, Andhra Pradesh across these neighborhoods: ${selectedLocalities.join(', ')}.
Prioritize residential buildings matching: ${selectedKeywords.join(', ')} (especially 15–75 flat standalone apartments, residencies, enclaves, nilayams, and towers). Exclude hotels, lodges, hospitals, commercial malls, or offices.

Output ONLY bullet lines using this exact pipe-separated format (no intro text, no markdown tables):
- Building Name | Locality | Street or Area Address | Matching Keyword | Estimated Flats or Unknown | Standalone Apartment or Multi-block Apartment`;

    let modelUsed = 'gemini-4-hydrogen';
    const callMaps = (modelName: string) =>
      ai.models.generateContent({
        model: modelName,
        contents: batchedPrompt,
        config: {
          thinkingConfig: {
            thinkingLevel:
              modelName === 'gemini-3.1-flash-lite'
                ? ThinkingLevel.MINIMAL
                : ThinkingLevel.LOW,
          },
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: { latitude: centroid.lat, longitude: centroid.lng },
            },
          },
        },
      });

    let mapsResp;
    try {
      mapsResp = await withGeminiRetry(() => callMaps('gemini-4-hydrogen'), 1);
    } catch (primaryErr) {
      if (parseGeminiError(primaryErr).status === 429) {
        modelUsed = 'gemini-3.1-flash-lite';
        mapsResp = await withGeminiRetry(() => callMaps('gemini-3.1-flash-lite'), 1);
      } else {
        throw primaryErr;
      }
    }

    const candidate = mapsResp.candidates?.[0];
    const chunks = candidate?.groundingMetadata?.groundingChunks || [];
    const groundingLinks: Array<{
      title: string;
      uri: string;
      placeId?: string;
      locality: string;
    }> = [];

    for (const ch of chunks) {
      const mapsData = (ch as { maps?: { uri?: string; title?: string; placeId?: string } }).maps;
      if (mapsData?.uri && mapsData?.title) {
        if (!groundingLinks.some((g) => g.uri === mapsData.uri)) {
          groundingLinks.push({
            title: mapsData.title,
            uri: mapsData.uri,
            placeId: mapsData.placeId,
            locality: inferLocalityFromText(mapsData.title, selectedLocalities),
          });
        }
      }
    }

    const rawText = (mapsResp.text || '').trim();
    let normalizedItems = parseMapsDiscoveryLines(
      rawText,
      groundingLinks,
      selectedLocalities,
      selectedKeywords
    );

    // Only make a lightweight JSON normalization call if pipe parsing found 0 items despite prose text
    if (normalizedItems.length === 0 && rawText.length > 0) {
      const normalizationPrompt = `Convert ONLY the real Tirupati residential apartment buildings from the Google Maps results below into JSON.
Never invent buildings. Preserve mapsUri/placeId when matched. Set locality to one of: ${selectedLocalities.join(', ')}.

GROUNDED_LINKS:
${groundingLinks.map((c) => `- ${c.title} | ${c.placeId || ''} | ${c.uri}`).join('\n') || '(none)'}

TEXT:
${rawText}`;

      const normResp = await withGeminiRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: normalizationPrompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  items: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        locality: { type: Type.STRING },
                        address: { type: Type.STRING },
                        searchKeyword: { type: Type.STRING },
                        mapsUri: { type: Type.STRING, nullable: true },
                        placeId: { type: Type.STRING, nullable: true },
                        estimatedFlats: { type: Type.INTEGER, nullable: true },
                        buildingType: { type: Type.STRING },
                        notes: { type: Type.STRING, nullable: true },
                      },
                      required: ['name', 'locality', 'address', 'searchKeyword', 'buildingType'],
                    },
                  },
                },
                required: ['items'],
              },
            },
          }),
        1
      );

      const rawNormalized = (normResp.text ?? '').trim();
      const parsed = rawNormalized ? JSON.parse(rawNormalized) : { items: [] };
      if (Array.isArray(parsed.items)) {
        normalizedItems = parsed.items;
      }
    }

    const payload = {
      items: normalizedItems,
      groundingLinks,
      scannedAreas: selectedLocalities,
      model: modelUsed,
    };

    mapsDiscoveryCache.set(cacheKey, {
      expiresAt: Date.now() + 5 * 60 * 1000,
      payload,
    });

    res.json(payload);
  } catch (err: unknown) {
    sendGeminiError(res, 'maps-discovery', err);
  }
});

// ---------------------------------------------------------------------------
// Free OpenStreetMap Overpass API Pull (Zero Gemini Quota)
// ---------------------------------------------------------------------------
let osmOverpassCache: {
  expiresAt: number;
  rawCount: number;
  items: Array<Record<string, unknown>>;
} | null = null;

function findNearestLocalityName(lat: number, lng: number, textHint = ''): string {
  const lowerHint = textHint.toLowerCase();
  for (const loc of Object.keys(TIRUPATI_SCAN_CENTROIDS)) {
    if (lowerHint.includes(loc.toLowerCase())) return loc;
  }
  let closest = 'Tiruchanur';
  let minSq = Infinity;
  for (const [loc, c] of Object.entries(TIRUPATI_SCAN_CENTROIDS)) {
    const dLat = lat - c.lat;
    const dLng = lng - c.lng;
    const sq = dLat * dLat + dLng * dLng;
    if (sq < minSq) {
      minSq = sq;
      closest = loc;
    }
  }
  return closest;
}

async function fetchOverpassWithTimeout(url: string, query: string, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'User-Agent': 'IvakusGrowthOS/1.0 (Tirupati Field CRM)',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`Overpass HTTP ${resp.status}`);
    }
    return (await resp.json()) as {
      elements?: Array<{
        type: 'node' | 'way' | 'relation';
        id: number;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }>;
    };
  } finally {
    clearTimeout(timer);
  }
}

app.post('/api/discovery/osm-overpass', async (req, res) => {
  const { localities } = req.body || {};
  const selectedLocalities: string[] =
    Array.isArray(localities) && localities.length > 0
      ? localities.map((l) => String(l))
      : [];

  try {
    let allOsmItems: Array<Record<string, unknown>> = [];
    let rawCount = 0;
    let fromCache = false;

    if (osmOverpassCache && osmOverpassCache.expiresAt > Date.now()) {
      allOsmItems = osmOverpassCache.items;
      rawCount = osmOverpassCache.rawCount;
      fromCache = true;
    } else {
      const overpassQuery = `[out:json][timeout:20];
(
  nwr["building"="apartments"](13.5800,79.3700,13.6750,79.5050);
  nwr["residential"="apartments"](13.5800,79.3700,13.6750,79.5050);
  nwr["building"]["name"~"Apartment|Residency|Enclave|Nilayam|Towers|Heights|Plaza|Arcade|Flats",i](13.5800,79.3700,13.6750,79.5050);
);
out center tags 200;`;

      let data: Awaited<ReturnType<typeof fetchOverpassWithTimeout>> | null = null;
      let lastErr: unknown = null;
      const endpoints = [
        'https://overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
        'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
      ];

      for (const endpoint of endpoints) {
        try {
          data = await fetchOverpassWithTimeout(endpoint, overpassQuery, 15000);
          break;
        } catch (err) {
          lastErr = err;
        }
      }

      if (!data) {
        const msg =
          lastErr instanceof Error ? lastErr.message : 'Overpass servers unreachable';
        res.status(502).json({
          error: `Public OpenStreetMap Overpass blocked/unreachable from this cloud sandbox IP (${msg}). Use Web Directory Search or AP RERA CSV right here — in production, run Overpass from a dedicated VPC IP or use Google Places API.`,
        });
        return;
      }

      const elements = Array.isArray(data.elements) ? data.elements : [];
      rawCount = elements.length;
      const seenNames = new Set<string>();

      for (const el of elements) {
        const tags = el.tags || {};
        const rawName = (
          tags.name ||
          tags['name:en'] ||
          tags['addr:housename'] ||
          ''
        ).trim();
        if (!rawName || rawName.length < 3) continue;
        if (
          /(hotel|lodge|hospital|temple|restaurant|school|college|bank|atm|hostel|paying guest|pg |mall|cinema|office|clinic|shop)/i.test(
            rawName
          )
        ) {
          continue;
        }
        if (tags.tourism || tags.amenity === 'hospital' || tags.amenity === 'hotel') {
          continue;
        }

        const lat = el.center?.lat ?? el.lat;
        const lng = el.center?.lon ?? el.lon;
        if (typeof lat !== 'number' || typeof lng !== 'number') continue;

        const hintText = [
          tags['addr:suburb'],
          tags['addr:neighbourhood'],
          tags['addr:street'],
          tags['addr:full'],
        ]
          .filter(Boolean)
          .join(' ');
        const locality = findNearestLocalityName(lat, lng, hintText);

        const dedupKey = `${rawName.toLowerCase()}::${locality.toLowerCase()}`;
        if (seenNames.has(dedupKey)) continue;
        seenNames.add(dedupKey);

        const flatsNum = tags['building:flats']
          ? parseInt(tags['building:flats'], 10)
          : NaN;
        const estimatedFlats =
          Number.isFinite(flatsNum) && flatsNum > 0 && flatsNum < 1000 ? flatsNum : null;

        const levelsNum = tags['building:levels']
          ? parseInt(tags['building:levels'], 10)
          : NaN;
        const streetParts = [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:suburb'] || tags['addr:neighbourhood'],
          locality,
          'Tirupati',
        ].filter(Boolean);
        const address = tags['addr:full'] || streetParts.join(', ');

        const osmUri = `https://www.openstreetmap.org/${el.type}/${el.id}`;
        const noteBits = [`OSM ${el.type}/${el.id}`];
        if (Number.isFinite(levelsNum) && levelsNum > 0) {
          noteBits.push(`${levelsNum} floors tagged`);
        }
        if (tags.operator || tags.developer) {
          noteBits.push(`Builder: ${tags.operator || tags.developer}`);
        }

        allOsmItems.push({
          name: rawName,
          locality,
          address,
          estimatedFlats,
          buildingType: /township|enclave|blocks|phase/i.test(rawName)
            ? 'Multi-block Apartment'
            : 'Standalone Apartment',
          gpsCoords: {
            lat: Number(lat.toFixed(6)),
            lng: Number(lng.toFixed(6)),
          },
          mapsUri: osmUri,
          sourceUrls: [{ title: `OpenStreetMap (${el.type}/${el.id})`, uri: osmUri }],
          placeId: `osm-${el.type}-${el.id}`,
          notes: noteBits.join(' · '),
        });
      }

      osmOverpassCache = {
        expiresAt: Date.now() + 10 * 60 * 1000,
        rawCount,
        items: allOsmItems,
      };
    }

    const localitySet = new Set(selectedLocalities.map((l) => l.toLowerCase()));
    const filteredItems =
      localitySet.size > 0
        ? allOsmItems.filter((item) =>
            localitySet.has(String(item.locality || '').toLowerCase())
          )
        : allOsmItems;

    res.json({
      items: filteredItems,
      totalPoolFound: allOsmItems.length,
      totalOsmRaw: rawCount,
      cached: fromCache,
      scannedAreas:
        selectedLocalities.length > 0 ? selectedLocalities : ['All Tirupati Pockets'],
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'OpenStreetMap query error';
    res.status(502).json({ error: msg });
  }
});

// ---------------------------------------------------------------------------
// Gemini Web Directory Harvester (Google Search Grounding)
// ---------------------------------------------------------------------------
const webDiscoveryCache = new Map<
  string,
  {
    expiresAt: number;
    payload: {
      items: Array<Record<string, unknown>>;
      groundingLinks: Array<{ title: string; uri: string }>;
      scannedAreas: string[];
      model: string;
    };
  }
>();

function parseWebDiscoveryLines(
  text: string,
  groundingLinks: Array<{ title: string; uri: string }>,
  selectedLocalities: string[]
) {
  const items: Array<Record<string, unknown>> = [];
  const usedNames = new Set<string>();

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/^[-*•\d.)\s]+/, '').trim();
    if (!line.includes('|')) continue;
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length < 3) continue;

    const name = parts[0].replace(/\*+/g, '').trim();
    if (!name || name.length < 3 || /^building name$/i.test(name)) continue;
    if (/(hotel|lodge|hospital|temple|restaurant|school|college|bank|atm|pg )/i.test(name)) {
      continue;
    }

    const locality = inferLocalityFromText(
      `${parts[1] || ''} ${parts[2] || ''}`,
      selectedLocalities
    );
    const address = parts[2] || `${locality}, Tirupati`;
    const sourceLabel = parts[3] || 'Web Directory';
    const flatMatch = (parts[4] || '').match(/\d+/);
    const parsedFlats = flatMatch ? Number(flatMatch[0]) : null;
    const rawType = parts[5] || '';
    const buildingType = /multi/i.test(rawType)
      ? 'Multi-block Apartment'
      : /builder/i.test(rawType)
        ? 'Builder Floor Society'
        : 'Standalone Apartment';

    const statusCol = `${parts[6] || ''} ${parts[7] || ''}`;
    const yearMatch = statusCol.match(/\b(20\d{2})\b/);
    const completionYear = yearMatch ? Number(yearMatch[1]) : undefined;
    const isUnderConstruction =
      /under construction|upcoming|ongoing|possession\s*202[7-9]|202[7-9]|2030/i.test(
        statusCol
      ) || (completionYear !== undefined && completionYear >= 2027);

    const matchedUrls = groundingLinks
      .filter((g) => {
        const gt = g.title.toLowerCase();
        const bn = name.toLowerCase().split(' ').slice(0, 2).join(' ');
        return (
          (bn.length >= 4 && gt.includes(bn)) ||
          (sourceLabel && gt.includes(sourceLabel.toLowerCase().split('/')[0]))
        );
      })
      .slice(0, 2);

    const key = name.toLowerCase();
    if (usedNames.has(key)) continue;
    usedNames.add(key);

    items.push({
      name,
      locality,
      address,
      searchKeyword: sourceLabel,
      estimatedFlats: parsedFlats && parsedFlats > 0 && parsedFlats < 1000 ? parsedFlats : null,
      completionYear,
      readinessStatus: isUnderConstruction ? 'Under Construction' : 'Occupied / Ready',
      buildingType,
      sourceUrls: matchedUrls.length > 0 ? matchedUrls : groundingLinks.slice(0, 2),
      notes: [sourceLabel, parts[7] || (isUnderConstruction ? 'Under construction / upcoming' : 'Indexed web apartment listing')]
        .filter(Boolean)
        .join(' · '),
    });
  }

  return items;
}

app.post('/api/gemini/web-discovery', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { localities, sources } = req.body || {};
  const selectedLocalities: string[] =
    Array.isArray(localities) && localities.length > 0
      ? localities.map((l) => String(l)).slice(0, 4)
      : ['MR Palli', 'Tiruchanur'];
  const selectedSources: string[] =
    Array.isArray(sources) && sources.length > 0
      ? sources.map((s) => String(s)).slice(0, 4)
      : ['99acres', 'MagicBricks', 'Justdial'];

  const cacheKey = `${[...selectedLocalities].sort().join('|')}::${[...selectedSources].sort().join('|')}`;
  const cached = webDiscoveryCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json(cached.payload);
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);
    const prompt = `Search real estate and local business directories (${selectedSources.join(', ')}, housing directories, Tirupati apartment listings) for REAL residential apartment buildings and gated/standalone societies in these Tirupati, Andhra Pradesh neighborhoods: ${selectedLocalities.join(', ')}.
Focus on named residential apartment buildings (standalone 15–75 flat apartments, residencies, enclaves, nilayams, towers). Include completion/possession year or whether the project is Ready/Occupied vs Under Construction if visible. Exclude hotels, lodges, commercial shops, or independent houses.

Output ONLY bullet lines using this exact pipe-separated format (no intro text, no markdown tables):
- Building Name | Locality | Street or Landmark Address | Source Site (e.g. 99acres or Justdial) | Estimated Flats or Unknown | Standalone Apartment or Multi-block Apartment | Ready or Under Construction 2027 | Short factual note`;

    let modelUsed = 'gemini-4-hydrogen';
    const callSearch = (modelName: string) =>
      ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          thinkingConfig: {
            thinkingLevel:
              modelName === 'gemini-3.1-flash-lite'
                ? ThinkingLevel.MINIMAL
                : ThinkingLevel.LOW,
          },
          tools: [{ googleSearch: {} }],
        },
      });

    let searchResp;
    try {
      searchResp = await withGeminiRetry(() => callSearch('gemini-4-hydrogen'), 1);
    } catch (primaryErr) {
      if (parseGeminiError(primaryErr).status === 429) {
        modelUsed = 'gemini-3.1-flash-lite';
        searchResp = await withGeminiRetry(() => callSearch('gemini-3.1-flash-lite'), 1);
      } else {
        throw primaryErr;
      }
    }

    const candidate = searchResp.candidates?.[0];
    const chunks = candidate?.groundingMetadata?.groundingChunks || [];
    const groundingLinks: Array<{ title: string; uri: string }> = [];

    for (const ch of chunks) {
      const webData = (ch as { web?: { uri?: string; title?: string } }).web;
      if (webData?.uri && webData?.title) {
        if (!groundingLinks.some((g) => g.uri === webData.uri)) {
          groundingLinks.push({
            title: webData.title,
            uri: webData.uri,
          });
        }
      }
    }

    const rawText = (searchResp.text || '').trim();
    const items = parseWebDiscoveryLines(rawText, groundingLinks, selectedLocalities);

    const payload = {
      items,
      groundingLinks,
      scannedAreas: selectedLocalities,
      model: modelUsed,
    };

    webDiscoveryCache.set(cacheKey, {
      expiresAt: Date.now() + 5 * 60 * 1000,
      payload,
    });

    res.json(payload);
  } catch (err: unknown) {
    sendGeminiError(res, 'web-discovery', err);
  }
});

app.post('/api/gemini/generate-hooks', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const {
    stage,
    salesStep,
    audience,
    format,
    objective,
    productFeature,
    customContext,
    brandKit,
  } = req.body || {};

  if (!stage || !audience) {
    res.status(400).json({ error: 'Stage and target audience are required.' });
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);

    const brandTruths =
      Array.isArray(brandKit?.verifiedPromises) && brandKit.verifiedPromises.length
        ? brandKit.verifiedPromises.join(' | ')
        : '100% Free Forever for standalone 15-75 flat apartments; Money Ledger, Notices, Documents, Setup & QR';

    const prompt = `
Generate 5 DISTINCT ad & outreach hooks (to rotate across Tirupati neighborhoods and beat local ad fatigue) for this campaign brief:
- Stage & Sales Step: ${stage} ${salesStep ? `(${salesStep})` : ''}
- Target Audience: ${audience}
- Format: ${format || 'Poster/image'}
- Goal: ${objective || 'Explain Ivakus and convert to 10-min building demo'}
- Product Focus: ${productFeature || 'Core Platform'}
${customContext ? `- Field / Locality Context: ${customContext}` : ''}
- Brand Truths: ${brandTruths}

Each of the 5 hooks MUST test a clearly different angle so Tirupati residents & committee office-bearers never see repetitive ads:
1. UPI Proof & WhatsApp Clutter Relief
2. Committee Transparency & Annual Handover Relief
3. Senior Citizen & Family-Linked Simplicity
4. 100% Free Forever (Zero Annual Society Fees) Guarantee
5. Clean Official Notices & Voting Separation

Return 5 hooks with natural conversational Andhra Pradesh Telugu + clear simple English.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: IVAKUS_GROUNDING,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hooks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  angleName: { type: Type.STRING, description: 'Short 2-4 word hook theme label.' },
                  headlineEn: { type: Type.STRING, description: 'Short punchy English ad headline.' },
                  headlineTe: { type: Type.STRING, description: 'Natural conversational Telugu headline.' },
                  bodyEn: { type: Type.STRING, description: 'Concise 2-3 line English ad / WhatsApp copy.' },
                  bodyTe: { type: Type.STRING, description: 'Natural conversational Telugu ad / WhatsApp copy.' },
                  suggestedCta: { type: Type.STRING, description: 'Actionable CTA.' },
                },
                required: ['angleName', 'headlineEn', 'headlineTe', 'bodyEn', 'bodyTe', 'suggestedCta'],
              },
            },
          },
          required: ['hooks'],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Gemini returned empty hooks response.' });
      return;
    }
    const parsed = JSON.parse(raw);
    res.json({
      hooks: Array.isArray(parsed.hooks) ? parsed.hooks.slice(0, 5) : [],
      model: 'gemini-4-hydrogen',
    });
  } catch (err: unknown) {
    sendGeminiError(res, 'generate-hooks', err);
  }
});

app.post('/api/gemini/whatsapp-qualifier', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { inboundMessage, buildingName, locality, estimatedFlats, contactRole } = req.body || {};
  if (!inboundMessage || !String(inboundMessage).trim()) {
    res.status(400).json({ error: 'Inbound WhatsApp message is required.' });
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);
    const prompt = `
An apartment committee member or resident from Tirupati just clicked an Ivakus ad and sent this WhatsApp message:
- Building: ${buildingName || 'Unknown Apartment'}
- Locality: ${locality || 'Tirupati'}
- Estimated Flats (if known): ${estimatedFlats || 'Not specified'}
- Sender Role: ${contactRole || 'Committee Member / Resident'}
- Inbound WhatsApp Message: "${String(inboundMessage).trim()}"

Write an instant, warm, trustworthy 30-second auto-reply in BOTH natural Andhra Pradesh Telugu and clear English that:
1. Directly answers their question honestly using verified Ivakus truths (FREE FOREVER for 15-75 flats, 10-minute setup, Excel export & senior-citizen ease, no gate hardware).
2. Asks one gentle qualifying question (confirming flat count or offering a 10-min committee demo with their Tirupati field coordinator).
Also extract detectedFlats (number or null), detectedPain (1 short phrase), readiness ('High' | 'Medium' | 'Needs Follow-up'), and recommendedAssetCode (one of: IVK-001, IVK-003, IVK-006, IVK-012, IVK-109).
`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: IVAKUS_GROUNDING,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyTe: { type: Type.STRING, description: 'Warm conversational Telugu WhatsApp reply.' },
            replyEn: { type: Type.STRING, description: 'Warm clear English WhatsApp reply.' },
            detectedFlats: { type: Type.INTEGER, nullable: true },
            detectedPain: { type: Type.STRING },
            readiness: { type: Type.STRING },
            recommendedAssetCode: { type: Type.STRING },
          },
          required: ['replyTe', 'replyEn', 'detectedPain', 'readiness', 'recommendedAssetCode'],
        },
      },
    });

    const raw = (response.text ?? '').trim();
    if (!raw) {
      res.status(502).json({ error: 'Gemini returned an empty WhatsApp reply.' });
      return;
    }
    const parsed = JSON.parse(raw);
    res.json({ qualifier: parsed, model: 'gemini-4-hydrogen' });
  } catch (err: unknown) {
    sendGeminiError(res, 'whatsapp-qualifier', err);
  }
});

app.post('/api/gemini/voice-note', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { text, style, voiceName } = req.body || {};
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    res.status(400).json({ error: 'Voice script text is required.' });
    return;
  }

  try {
    const { ttsAi } = getGeminiClients(apiKey);
    const cleanStyle =
      String(style || '').trim() ||
      'Speak naturally, warmly, and clearly in friendly conversational Andhra Pradesh Telugu and English as a helpful Tirupati apartment coordinator.';

    const ttsResponse = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: { style: cleanStyle },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: String(voiceName || 'Kore'),
            },
          },
        },
      },
    });

    const inlineData = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    const audioBase64 = inlineData?.data;
    if (!audioBase64) {
      res.status(502).json({ error: 'TTS model returned empty audio.' });
      return;
    }

    res.json({
      audioBase64,
      mimeType: inlineData?.mimeType || 'audio/wav',
      model: 'gemini-3.8-flash-lite-tts',
    });
  } catch (err: unknown) {
    sendGeminiError(res, 'voice-note', err);
  }
});

// ---------------------------------------------------------------------------
// Integration Readiness Status (Honest Server Check — Never Exposes Keys)
// ---------------------------------------------------------------------------
app.get('/api/integrations/status', (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const geminiConnected = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  const mapsConfigured = Boolean(process.env.GOOGLE_MAPS_API_KEY);
  const supabaseConfigured = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);

  res.json({
    geminiConnected,
    mapsConfigured,
    supabaseConfigured,
    checkedAt: new Date().toISOString(),
  });
});

async function generateJsonWithFallback(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>
): Promise<{ parsed: Record<string, unknown>; model: string }> {
  const callModel = (modelName: string) =>
    ai.models.generateContent({
      model: modelName,
      contents,
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel:
            modelName === 'gemini-3.1-flash-lite'
              ? ThinkingLevel.MINIMAL
              : ThinkingLevel.LOW,
        },
        responseMimeType: 'application/json',
        responseSchema,
      },
    });

  let modelUsed = 'gemini-4-hydrogen';
  let response;
  try {
    response = await withGeminiRetry(() => callModel('gemini-4-hydrogen'), 1);
  } catch (err) {
    if (parseGeminiError(err).status === 429) {
      modelUsed = 'gemini-3.1-flash-lite';
      response = await withGeminiRetry(() => callModel('gemini-3.1-flash-lite'), 1);
    } else {
      throw err;
    }
  }

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }
  return { parsed: JSON.parse(rawText) as Record<string, unknown>, model: modelUsed };
}

// ---------------------------------------------------------------------------
// A. AI Daily Growth Briefing (Overview Command Centre)
// ---------------------------------------------------------------------------
app.post('/api/gemini/daily-briefing', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { snapshot } = req.body || {};
  if (!snapshot) {
    res.status(400).json({ error: 'Growth snapshot is required.' });
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);
    const prompt = `
Generate an executive Daily Growth Briefing for Vinay (Founder of Ivakus in Tirupati) based ONLY on the real live metrics below.
Be direct, numeric, practical, and focused on reaching 100 onboarded apartments (15-75 flats) and 2,000 active residents to unlock the Discover local marketplace.
Do NOT invent numbers not present in the snapshot. Do NOT use the word "community" (use "apartment", "building", or "association").

LIVE GROWTH OS SNAPSHOT:
${JSON.stringify(snapshot, null, 2)}
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        headline: { type: Type.STRING, description: '1 concise founder summary sentence.' },
        whatHappened: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 crisp bullets summarizing current acquisition, discovery, marketing, and adoption state.',
        },
        requiresAttention: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 urgent bottlenecks (overdue follow-ups, pending approvals, SLA breaches, inactive apartments).',
        },
        opportunities: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 concrete growth opportunities (top Tirupati localities, high-intent leads, Discover vendor prep).',
        },
        nextActions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING, description: 'Short actionable task title.' },
              reason: { type: Type.STRING, description: 'Why this matters right now.' },
              targetSection: {
                type: Type.STRING,
                description: 'One of: overview, my_work, buildings, discovery, opportunities, marketing, adoption',
              },
            },
            required: ['label', 'reason', 'targetSection'],
          },
        },
      },
      required: ['headline', 'whatHappened', 'requiresAttention', 'opportunities', 'nextActions'],
    };

    const { parsed, model } = await generateJsonWithFallback(ai, prompt, IVAKUS_GROUNDING, schema);
    res.json({ briefing: parsed, model });
  } catch (err: unknown) {
    sendGeminiError(res, 'daily-briefing', err);
  }
});

// ---------------------------------------------------------------------------
// B. Complete AI Campaign Package Generator (Marketing Studio)
// ---------------------------------------------------------------------------
app.post('/api/gemini/campaign-package', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { brief, objective, localities, audience, language, brandKit } = req.body || {};
  if (!brief || !String(brief).trim()) {
    res.status(400).json({ error: 'Campaign brief or prompt is required.' });
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);
    const locList = Array.isArray(localities) && localities.length > 0 ? localities.join(', ') : 'Tiruchanur, MR Palli, Balaji Colony';
    const prompt = `
Create a COMPLETE end-to-end Ivakus marketing campaign package ready for human review and distribution scheduling.
Request / Brief: "${String(brief).trim()}"
Objective: ${objective || 'Acquire standalone 15-75 flat apartment associations in Tirupati'}
Target Localities: ${locList}
Target Audience: ${audience || 'Apartment Presidents, Secretaries & Treasurers'}
Languages: ${language || 'Telugu + English'}

Brand Kit Reference:
- Brand: ${brandKit?.brandName || 'Ivakus'} — ${brandKit?.tagline || 'Simple Apartment Accounts & Notices · 100% Free Forever'}
- Colors: Primary ${brandKit?.colors?.primaryHex || '#7C1D2E'}, Deep ${brandKit?.colors?.deepHex || '#4C0D1A'}
- Voice: ${brandKit?.voiceTone || 'Warm, respectful conversational Andhra Pradesh Telugu & simple clear English'}

Generate ALL 11 deliverables accurately, adhering strictly to Ivakus product truths (FREE FOREVER core apartment app, Money Ledger + UPI proof, Official Notices & Voting, Documents Vault, NO gate hardware/CCTV/₹1,999 fees, NO word "community").
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        packageName: { type: Type.STRING },
        strategy: { type: Type.STRING },
        targetAudience: { type: Type.STRING },
        keyMessaging: { type: Type.ARRAY, items: { type: Type.STRING } },
        creativeConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
        englishHeadline: { type: Type.STRING },
        englishBody: { type: Type.STRING },
        englishCta: { type: Type.STRING },
        teluguHeadline: { type: Type.STRING },
        teluguBody: { type: Type.STRING },
        teluguBackTranslation: { type: Type.STRING },
        teluguCta: { type: Type.STRING },
        posterRequirements: { type: Type.STRING },
        videoScript: { type: Type.STRING },
        whatsappCommunication: { type: Type.STRING },
        landingPageCopy: { type: Type.STRING },
        distributionSchedule: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              dayLabel: { type: Type.STRING },
              channel: { type: Type.STRING },
              contentTitle: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
            required: ['dayLabel', 'channel', 'contentTitle', 'notes'],
          },
        },
        successMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
        brandConsistencyCheck: { type: Type.STRING },
      },
      required: [
        'packageName',
        'strategy',
        'targetAudience',
        'keyMessaging',
        'creativeConcepts',
        'englishHeadline',
        'englishBody',
        'englishCta',
        'teluguHeadline',
        'teluguBody',
        'teluguBackTranslation',
        'teluguCta',
        'posterRequirements',
        'videoScript',
        'whatsappCommunication',
        'landingPageCopy',
        'distributionSchedule',
        'successMetrics',
        'brandConsistencyCheck',
      ],
    };

    const { parsed, model } = await generateJsonWithFallback(ai, prompt, IVAKUS_GROUNDING, schema);
    res.json({ packageData: parsed, model });
  } catch (err: unknown) {
    sendGeminiError(res, 'campaign-package', err);
  }
});

// ---------------------------------------------------------------------------
// C. Central AI Growth Manager (Context-Aware Assistant + Proposed Actions)
// ---------------------------------------------------------------------------
app.post('/api/gemini/growth-manager', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { command, contextSnapshot } = req.body || {};
  if (!command || !String(command).trim()) {
    res.status(400).json({ error: 'Command or question is required.' });
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);
    const prompt = `
You are the central AI Growth Manager inside Ivakus Growth OS.
You have complete visibility into the live Tirupati business data below.
Autonomy rule: You may research, analyse, recommend, draft campaigns/WhatsApp follow-ups, and prepare structured actions — ALL publishing, ad budgets, or external messages MUST go to the human Approval Centre before execution. Never pretend an action was already published externally.
Never use the word "community" — say "apartment", "apartment building", or "association".

USER COMMAND:
"${String(command).trim()}"

LIVE BUSINESS SNAPSHOT:
${JSON.stringify(contextSnapshot || {}, null, 2)}

Provide:
1. A sharp, concrete executive analysis grounded in exact numbers, apartment names, localities, and reps from the snapshot.
2. Up to 3 specific "proposedActions" that can be queued in the Approval Centre or opened directly in the Growth OS.
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING, description: 'Direct, actionable executive analysis referencing real numbers/buildings.' },
        keyFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
        proposedActions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              actionType: {
                type: Type.STRING,
                description: 'One of: APPROVAL_CAMPAIGN, APPROVAL_WHATSAPP_BATCH, APPROVAL_CALENDAR_PLAN, APPROVAL_ASSET_DRAFT, NAVIGATE',
              },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              channel: { type: Type.STRING },
              impactSummary: { type: Type.STRING },
              targetSection: { type: Type.STRING, description: 'One of: overview, field_demo, buildings, opportunities, marketing, adoption, team, reports' },
              draftHeadlineEn: { type: Type.STRING, nullable: true },
              draftHeadlineTe: { type: Type.STRING, nullable: true },
              draftBodyEn: { type: Type.STRING, nullable: true },
              draftBodyTe: { type: Type.STRING, nullable: true },
              targetBuildingIds: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
            },
            required: ['actionType', 'title', 'description', 'channel', 'impactSummary', 'targetSection'],
          },
        },
      },
      required: ['summary', 'keyFindings', 'proposedActions'],
    };

    const { parsed, model } = await generateJsonWithFallback(ai, prompt, IVAKUS_GROUNDING, schema);
    res.json({ result: parsed, model });
  } catch (err: unknown) {
    sendGeminiError(res, 'growth-manager', err);
  }
});

// ---------------------------------------------------------------------------
// D. Sales & Acquisition Next-Action Intelligence (Per Building)
// ---------------------------------------------------------------------------
app.post('/api/gemini/lead-next-action', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { buildingContext } = req.body || {};
  if (!buildingContext) {
    res.status(400).json({ error: 'Building context is required.' });
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);
    const prompt = `
Recommend the single highest-leverage next sales action for this Tirupati apartment lead based strictly on its stage, SLA, contacts, demo history, objections, and recent activity logs.
Include a ready-to-approve WhatsApp follow-up message in natural conversational Andhra Pradesh Telugu + simple English (never use the word "community").

BUILDING CRM CONTEXT:
${JSON.stringify(buildingContext, null, 2)}
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        diagnosis: { type: Type.STRING },
        recommendedNextAction: { type: Type.STRING },
        dueDateSuggestion: { type: Type.STRING },
        whyNow: { type: Type.STRING },
        whatsappDraftTe: { type: Type.STRING },
        whatsappDraftEn: { type: Type.STRING },
        suggestedAssetCode: { type: Type.STRING },
      },
      required: [
        'diagnosis',
        'recommendedNextAction',
        'dueDateSuggestion',
        'whyNow',
        'whatsappDraftTe',
        'whatsappDraftEn',
        'suggestedAssetCode',
      ],
    };

    const { parsed, model } = await generateJsonWithFallback(ai, prompt, IVAKUS_GROUNDING, schema);
    res.json({ recommendation: parsed, model });
  } catch (err: unknown) {
    sendGeminiError(res, 'lead-next-action', err);
  }
});

// ---------------------------------------------------------------------------
// E. Self-Service AI Interactive Product Demo (Strictly Isolated Sandbox)
// ---------------------------------------------------------------------------
app.post('/api/gemini/interactive-demo', async (req, res) => {
  const apiKey = requireValidApiKey(res);
  if (!apiKey) return;

  const { message, languagePreference, currentScreen, currentProcess, historySummary } = req.body || {};
  if (!message || !String(message).trim()) {
    res.status(400).json({ error: 'Visitor message or question is required.' });
    return;
  }

  try {
    const { ai } = getGeminiClients(apiKey);
    const prompt = `
You are the Interactive Product Demo Guide on the public Ivakus website.
You are speaking directly with an apartment President, Secretary, Treasurer, or resident visiting the website to evaluate Ivakus.

CRITICAL SANDBOX ISOLATION RULE:
- You are demonstrating ONLY the simulated sample apartment workspace ("Sri Venkateswara Towers · 36 Flats · Tirupati Sample Workspace").
- NEVER reference, expose, or invent internal CRM buildings, real phone numbers, sales reps, or internal pipeline figures.
- Remember: Ivakus core apartment app is FREE FOREVER for standalone apartments (15–75 flats).
- NEVER use the word "community" or Telugu "కమ్యూనిటీ". Say "apartment", "apartment building", "apartment workspace", or "association".
- Keep explanations crisp, warm, and conversational (2–4 concise sentences per language).
- Dynamically pick "recommendedScreen" so the interactive product screen on the right switches to match what the visitor is asking about:
  - 'overview': General intro, setup, free-forever model, elderly-friendly view
  - 'ledger': Maintenance dues, UPI payment screenshot upload, Treasurer approval, Excel export, flat privacy
  - 'notices': Official committee notices separated from WhatsApp noise, polls & voting
  - 'complaints': Water/lift/cleaning maintenance complaints & resolution tracking
  - 'documents': Bylaws, audit sheets, flat directory & emergency contacts

VISITOR CONTEXT:
- Preferred Language: ${String(languagePreference || 'Telugu + English')}
- Currently Viewing Sample Screen: ${String(currentScreen || 'overview')}
- Visitor's Current Apartment Process: ${String(currentProcess || 'Not shared yet')}
- Earlier Conversation Summary: ${String(historySummary || 'Initial turn')}

VISITOR MESSAGE:
"${String(message).trim()}"
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        replyEn: { type: Type.STRING, description: 'Clear 2-4 sentence helpful response in English.' },
        replyTe: { type: Type.STRING, description: 'Natural conversational Andhra Pradesh Telugu equivalent (no word community).' },
        recommendedScreen: {
          type: Type.STRING,
          description: 'Exactly one of: overview, ledger, notices, complaints, documents',
        },
        screenHighlightNote: {
          type: Type.STRING,
          description: '1 short line pointing out what to notice on that simulated sample screen.',
        },
        suggestedQuickReplies: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2-3 natural short follow-up questions the visitor can click next.',
        },
        suggestConversionCta: {
          type: Type.BOOLEAN,
          description: 'True if visitor seems ready to book a physical/remote demo or callback for their own apartment.',
        },
      },
      required: [
        'replyEn',
        'replyTe',
        'recommendedScreen',
        'screenHighlightNote',
        'suggestedQuickReplies',
        'suggestConversionCta',
      ],
    };

    const { parsed, model } = await generateJsonWithFallback(ai, prompt, IVAKUS_GROUNDING, schema);
    res.json({ guide: parsed, model });
  } catch (err: unknown) {
    sendGeminiError(res, 'interactive-demo', err);
  }
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ivakus Growth OS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
