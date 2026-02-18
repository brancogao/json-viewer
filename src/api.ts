/**
 * API handlers for JSON formatting and validation
 */

export interface FormatRequest {
  json: string;
  indent?: number;
}

export interface FormatResponse {
  formatted: string;
  size: number;
  originalSize: number;
}

export interface ValidateRequest {
  json: string;
}

export interface ValidateResponse {
  valid: boolean;
  error?: string;
  line?: number;
  column?: number;
}

/**
 * Format JSON with specified indentation
 */
export function formatJSON(input: string, indent: number = 2): FormatResponse | { error: string } {
  try {
    const parsed = JSON.parse(input);
    const formatted = JSON.stringify(parsed, null, indent);
    return {
      formatted,
      size: new Blob([formatted]).size,
      originalSize: new Blob([input]).size
    };
  } catch (e) {
    const error = e as SyntaxError;
    return { error: error.message };
  }
}

/**
 * Minify JSON (remove whitespace)
 */
export function minifyJSON(input: string): FormatResponse | { error: string } {
  try {
    const parsed = JSON.parse(input);
    const minified = JSON.stringify(parsed);
    return {
      formatted: minified,
      size: new Blob([minified]).size,
      originalSize: new Blob([input]).size
    };
  } catch (e) {
    const error = e as SyntaxError;
    return { error: error.message };
  }
}

/**
 * Validate JSON and return detailed error info
 */
export function validateJSON(input: string): ValidateResponse {
  try {
    JSON.parse(input);
    return { valid: true };
  } catch (e) {
    const error = e as SyntaxError;
    const match = error.message.match(/at position (\d+)/);
    let line = 1;
    let column = 1;

    if (match) {
      const position = parseInt(match[1], 10);
      const lines = input.substring(0, position).split('\n');
      line = lines.length;
      column = lines[lines.length - 1].length + 1;
    }

    return {
      valid: false,
      error: error.message,
      line,
      column
    };
  }
}

/**
 * Handle API requests
 */
export async function handleAPI(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  // CORS headers for API access
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  // Handle preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: corsHeaders }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({ error: 'Invalid JSON body' }),
      { status: 400, headers: corsHeaders }
    );
  }

  // Format endpoint
  if (path === '/api/format') {
    const { json, indent = 2, action = 'format' } = body as FormatRequest & { action?: string };

    if (!json || typeof json !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Missing or invalid "json" field' }),
        { status: 400, headers: corsHeaders }
      );
    }

    const result = action === 'minify'
      ? minifyJSON(json)
      : formatJSON(json, indent);

    if ('error' in result) {
      return new Response(
        JSON.stringify({ error: result.error }),
        { status: 400, headers: corsHeaders }
      );
    }

    return new Response(JSON.stringify(result), { headers: corsHeaders });
  }

  // Validate endpoint
  if (path === '/api/validate') {
    const { json } = body as ValidateRequest;

    if (!json || typeof json !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Missing or invalid "json" field' }),
        { status: 400, headers: corsHeaders }
      );
    }

    const result = validateJSON(json);
    return new Response(JSON.stringify(result), { headers: corsHeaders });
  }

  return new Response(
    JSON.stringify({ error: 'Not found' }),
    { status: 404, headers: corsHeaders }
  );
}
