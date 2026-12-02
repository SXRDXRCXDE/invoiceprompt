import { z } from 'zod';
import { validateAndNormalizeAiResponse } from '../src/services/ai/invoiceSchema';
import { getTodayIsoDate } from '../src/utils/invoiceCalculations';

const requestBodySchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, 'Please describe the work you want to invoice.')
    .max(2000, 'Prompt must be 2000 characters or fewer.'),
});

export interface ApiProxyResponse {
  status: number;
  body: Record<string, unknown>;
}

interface GeminiCandidateResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    message?: string;
    status?: string;
  };
}

function buildSystemInstruction(todayIso: string): string {
  return [
    'You are a strict financial invoice extraction assistant for PromptToInvoice.',
    `Today's ISO date is ${todayIso}.`,
    'Extract structured invoice JSON from the user description and return ONLY valid JSON matching this schema:',
    '{',
    '  "clientName": string | null,',
    '  "clientEmail": string | null,',
    '  "clientCompany": string | null,',
    '  "clientAddress": string | null,',
    '  "issueDate": "YYYY-MM-DD" | null,',
    '  "dueDate": "YYYY-MM-DD" | null,',
    '  "currency": "USD" | "EUR" | null,',
    '  "items": [{ "description": string, "quantity": number, "unitPrice": number, "total": number }],',
    '  "subtotal": number,',
    '  "taxRate": number | null,',
    '  "tax": number | null,',
    '  "total": number,',
    '  "paymentTerms": string | null,',
    '  "notes": string | null',
    '}',
    'Strict rules:',
    '1. NEVER invent or guess missing client details (clientEmail, clientAddress, clientCompany), tax rates, or payment terms. Return null for any field not explicitly stated.',
    '2. NEVER assume a tax rate. If no tax/VAT/GST percentage is specified, set "taxRate": null and "tax": null.',
    '3. Only set "currency" to "USD" or "EUR" when indicated (e.g. $, USD, €, EUR); otherwise return null.',
    '4. If a relative due timeframe is given (e.g. "due in 30 days" or "Net 14"), set "issueDate" to today, compute "dueDate" in YYYY-MM-DD, and set "paymentTerms" (e.g. "Net 30"). If no due date or terms are mentioned, set "dueDate": null and "paymentTerms": null.',
    '5. Calculate each item "total" = quantity * unitPrice, "subtotal" = sum of item totals, "tax" = subtotal * (taxRate / 100) if taxRate is present else null, and "total" = subtotal + (tax ?? 0).',
    '6. Always include at least one line item with a clear, professional description.',
  ].join('\n');
}

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fencedMatch ? fencedMatch[1].trim() : trimmed;
}

export async function handleGenerateInvoiceRequest(
  rawBody: unknown,
  apiKey: string | undefined
): Promise<ApiProxyResponse> {
  const bodyCheck = requestBodySchema.safeParse(rawBody);
  if (!bodyCheck.success) {
    return {
      status: 400,
      body: {
        error: bodyCheck.error.issues[0]?.message ?? 'Invalid request payload.',
        code: 'INVALID_REQUEST',
      },
    };
  }

  if (!apiKey || apiKey.trim().length === 0) {
    return {
      status: 503,
      body: {
        error:
          'GEMINI_API_KEY is not configured. Add it to your environment variables (or .env.local for local development) to enable live Gemini AI generation.',
        code: 'MISSING_API_KEY',
      },
    };
  }

  const todayIso = getTodayIsoDate();
  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

  let geminiResponse: Response;
  try {
    geminiResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey.trim(),
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemInstruction(todayIso) }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: bodyCheck.data.prompt }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    });
  } catch {
    return {
      status: 502,
      body: {
        error: 'Unable to reach Google Gemini API. Please check your network connection and try again.',
        code: 'API_ERROR',
      },
    };
  }

  let payload: GeminiCandidateResponse;
  try {
    payload = (await geminiResponse.json()) as GeminiCandidateResponse;
  } catch {
    return {
      status: 502,
      body: {
        error: 'Received an unreadable response from Google Gemini API.',
        code: 'API_ERROR',
      },
    };
  }

  if (!geminiResponse.ok) {
    return {
      status: geminiResponse.status >= 400 && geminiResponse.status < 600 ? geminiResponse.status : 502,
      body: {
        error: payload.error?.message || 'Google Gemini API rejected the generation request.',
        code: 'API_ERROR',
      },
    };
  }

  const candidateText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!candidateText) {
    return {
      status: 502,
      body: {
        error: 'Google Gemini API returned an empty response.',
        code: 'VALIDATION_ERROR',
      },
    };
  }

  try {
    const parsedJson = JSON.parse(extractJsonText(candidateText)) as unknown;
    const validatedDraft = validateAndNormalizeAiResponse(parsedJson);
    return {
      status: 200,
      body: {
        data: validatedDraft,
        source: 'gemini',
      },
    };
  } catch {
    return {
      status: 422,
      body: {
        error: 'AI response did not match the expected invoice structure. Please refine your prompt and try again.',
        code: 'VALIDATION_ERROR',
      },
    };
  }
}

interface VercelLikeRequest {
  method?: string;
  body?: unknown;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed. Use POST.', code: 'METHOD_NOT_ALLOWED' });
    return;
  }

  let parsedBody: unknown = req.body;
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body);
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.', code: 'INVALID_REQUEST' });
      return;
    }
  }

  const result = await handleGenerateInvoiceRequest(parsedBody, process.env.GEMINI_API_KEY);
  res.status(result.status).json(result.body);
}
