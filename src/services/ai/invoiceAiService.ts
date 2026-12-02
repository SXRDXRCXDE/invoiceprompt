import type { AIInvoiceDraft } from '../../types';
import { validateAndNormalizeAiResponse } from './invoiceSchema';

export type AiErrorCode =
  | 'MISSING_API_KEY'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'ABORTED'
  | 'API_ERROR'
  | 'INVALID_REQUEST';

export class AiServiceError extends Error {
  readonly code: AiErrorCode;

  constructor(message: string, code: AiErrorCode) {
    super(message);
    this.name = 'AiServiceError';
    this.code = code;
  }
}

interface ApiSuccessPayload {
  data: unknown;
  source?: 'gemini';
}

interface ApiErrorPayload {
  error?: string;
  code?: AiErrorCode;
}

export async function requestAiInvoice(
  prompt: string,
  signal?: AbortSignal
): Promise<{ data: AIInvoiceDraft; source: 'gemini' }> {
  let response: Response;
  try {
    response = await fetch('/api/generate-invoice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiServiceError('Invoice generation was cancelled.', 'ABORTED');
    }
    throw new AiServiceError(
      'Network error while connecting to /api/generate-invoice. Please try again.',
      'NETWORK_ERROR'
    );
  }

  let json: ApiSuccessPayload & ApiErrorPayload;
  try {
    json = (await response.json()) as ApiSuccessPayload & ApiErrorPayload;
  } catch {
    throw new AiServiceError('Invalid response received from the invoice API.', 'API_ERROR');
  }

  if (!response.ok) {
    throw new AiServiceError(
      json.error ?? 'Failed to generate invoice from prompt.',
      json.code ?? 'API_ERROR'
    );
  }

  try {
    const validated = validateAndNormalizeAiResponse(json.data);
    return {
      data: validated,
      source: 'gemini',
    };
  } catch {
    throw new AiServiceError(
      'Generated invoice failed client-side schema validation.',
      'VALIDATION_ERROR'
    );
  }
}
