import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';

const requestBodySchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(3, 'Please describe the work you want to invoice.')
    .max(2000, 'Prompt must be 2000 characters or fewer.'),
});

const aiLineItemSchema = z.object({
  description: z.string().trim().min(1, 'Line item description is required'),
  quantity: z.number().finite().positive('Quantity must be greater than 0'),
  unitPrice: z.number().finite().nonnegative('Unit price must be 0 or greater'),
  total: z.number().finite().nonnegative().optional(),
});

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

const aiInvoiceResponseSchema = z.object({
  clientName: z.string().trim().min(1).nullable(),
  clientEmail: z.string().trim().min(1).nullable().optional().default(null),
  clientCompany: z.string().trim().min(1).nullable().optional().default(null),
  clientAddress: z.string().trim().min(1).nullable().optional().default(null),
  issueDate: z
    .string()
    .regex(isoDateRegex, 'issueDate must be YYYY-MM-DD')
    .nullable()
    .optional()
    .default(null),
  dueDate: z
    .string()
    .regex(isoDateRegex, 'dueDate must be YYYY-MM-DD')
    .nullable()
    .optional()
    .default(null),
  currency: z.enum(['USD', 'EUR']).nullable().optional().default(null),
  items: z.array(aiLineItemSchema).min(1, 'At least one line item is required'),
  subtotal: z.number().finite().nonnegative().optional(),
  taxRate: z.number().finite().min(0).max(100).nullable().optional().default(null),
  tax: z.number().finite().nonnegative().nullable().optional().default(null),
  total: z.number().finite().nonnegative().optional(),
  paymentTerms: z.string().trim().min(1).nullable().optional().default(null),
  notes: z.string().trim().min(1).nullable().optional().default(null),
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

function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function validateAndNormalizeAiPayload(raw: unknown) {
  const parsed = aiInvoiceResponseSchema.parse(raw);

  const normalizedItems = parsed.items.map((item) => {
    const quantity = roundCurrency(item.quantity);
    const unitPrice = roundCurrency(item.unitPrice);
    return {
      description: item.description,
      quantity,
      unitPrice,
      total: roundCurrency(quantity * unitPrice),
    };
  });

  const subtotal = roundCurrency(
    normalizedItems.reduce((sum, item) => sum + item.total, 0)
  );
  const taxRate =
    parsed.taxRate !== null && parsed.taxRate > 0 ? roundCurrency(parsed.taxRate) : null;
  const tax = taxRate !== null ? roundCurrency(subtotal * (taxRate / 100)) : null;
  const total = roundCurrency(subtotal + (tax ?? 0));

  const missingFields: string[] = [];
  if (!parsed.clientName && !parsed.clientCompany) missingFields.push('Client name');
  if (!parsed.clientEmail) missingFields.push('Client email');
  if (!parsed.dueDate) missingFields.push('Due date');
  if (!parsed.paymentTerms) missingFields.push('Payment terms');
  if (!parsed.currency) missingFields.push('Currency');

  return {
    clientName: parsed.clientName,
    clientEmail: parsed.clientEmail ?? null,
    clientCompany: parsed.clientCompany ?? null,
    clientAddress: parsed.clientAddress ?? null,
    issueDate: parsed.issueDate ?? null,
    dueDate: parsed.dueDate ?? null,
    currency: parsed.currency ?? null,
    items: normalizedItems,
    subtotal,
    taxRate,
    tax,
    total,
    paymentTerms: parsed.paymentTerms ?? null,
    notes: parsed.notes ?? null,
    missingFields,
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
  const endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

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
    const validatedDraft = validateAndNormalizeAiPayload(parsedJson);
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
        error:
          'AI response did not match the expected invoice structure. Please refine your prompt and try again.',
        code: 'VALIDATION_ERROR',
      },
    };
  }
}

type VercelRequest = IncomingMessage & {
  method?: string;
  body?: unknown;
};

type VercelResponse = ServerResponse & {
  status?: (code: number) => VercelResponse;
  json?: (body: unknown) => void;
};

function sendJson(res: VercelResponse, statusCode: number, body: Record<string, unknown>): void {
  if (typeof res.status === 'function') {
    const withStatus = res.status(statusCode);
    if (typeof withStatus?.json === 'function') {
      withStatus.json(body);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

function readRawBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      sendJson(res, 405, { error: 'Method not allowed. Use POST.', code: 'METHOD_NOT_ALLOWED' });
      return;
    }

    let parsedBody: unknown = req.body;
    if (parsedBody === undefined) {
      const raw = await readRawBody(req);
      if (raw.trim().length > 0) {
        try {
          parsedBody = JSON.parse(raw);
        } catch {
          sendJson(res, 400, { error: 'Invalid JSON request body.', code: 'INVALID_REQUEST' });
          return;
        }
      } else {
        parsedBody = {};
      }
    } else if (typeof parsedBody === 'string') {
      try {
        parsedBody = JSON.parse(parsedBody);
      } catch {
        sendJson(res, 400, { error: 'Invalid JSON request body.', code: 'INVALID_REQUEST' });
        return;
      }
    }

    const result = await handleGenerateInvoiceRequest(parsedBody, process.env.GEMINI_API_KEY);
    sendJson(res, result.status, result.body);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    sendJson(res, 500, { error: message, code: 'API_ERROR' });
  }
}
