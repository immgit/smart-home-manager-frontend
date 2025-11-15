/**
 * Next.js API Route Proxy
 * 
 * This catch-all route forwards all /api/* requests to the internal GKE backend.
 * This solves two problems:
 * 1. Mixed Content: Browser sees HTTPS to HTTPS (same domain)
 * 2. Private Network: Backend is on private IP, accessible only via VPC Connector
 * 
 * Flow: Browser (HTTPS) → Cloud Run API Route → VPC → GKE Backend (HTTP private)
 */

import { NextRequest, NextResponse } from 'next/server';

// Backend URL - this is the internal GKE service IP (private)
// Accessible only from Cloud Run via VPC Connector
const BACKEND_URL = process.env.BACKEND_URL || 'http://10.128.0.10';

// List of headers we should NOT forward to backend
const HEADERS_TO_SKIP = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'content-encoding',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
]);

/**
 * Handle GET requests
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ proxy: string[] }> }
) {
  const { proxy } = await params;
  return proxyRequest(request, proxy, 'GET');
}

/**
 * Handle POST requests
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ proxy: string[] }> }
) {
  const { proxy } = await params;
  return proxyRequest(request, proxy, 'POST');
}

/**
 * Handle PUT requests
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ proxy: string[] }> }
) {
  const { proxy } = await params;
  return proxyRequest(request, proxy, 'PUT');
}

/**
 * Handle DELETE requests
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ proxy: string[] }> }
) {
  const { proxy } = await params;
  return proxyRequest(request, proxy, 'DELETE');
}

/**
 * Handle PATCH requests
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ proxy: string[] }> }
) {
  const { proxy } = await params;
  return proxyRequest(request, proxy, 'PATCH');
}

/**
 * Main proxy function that forwards requests to backend
 */
async function proxyRequest(
  request: NextRequest,
  proxyPath: string[],
  method: string
): Promise<NextResponse> {
  try {
    // Construct backend URL
    const path = proxyPath.join('/');
    const searchParams = request.nextUrl.searchParams.toString();
    const backendUrl = `${BACKEND_URL}/api/${path}${searchParams ? `?${searchParams}` : ''}`;

    console.log(`[Proxy] ${method} ${backendUrl}`);

    // Prepare headers (filter out unwanted ones)
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      if (!HEADERS_TO_SKIP.has(key.toLowerCase())) {
        headers[key] = value;
      }
    });

    // Prepare request body (if applicable)
    let body: BodyInit | undefined = undefined;
    if (method !== 'GET' && method !== 'HEAD') {
      const contentType = request.headers.get('content-type');
      
      if (contentType?.includes('application/json')) {
        try {
          const jsonBody = await request.json();
          // Pass the stringified JSON as body
          body = JSON.stringify(jsonBody);
          console.log('[Proxy] Request body:', body);
        } catch (e) {
          console.error('[Proxy] Failed to parse JSON body:', e);
        }
      } else if (contentType?.includes('application/x-www-form-urlencoded')) {
        body = await request.text();
      } else if (contentType?.includes('multipart/form-data')) {
        // For multipart, we need to pass the raw body
        body = await request.text();
      }
    }

    // Prepare final headers
    const fetchHeaders: Record<string, string> = {};
    
    // Copy headers from original request (except skipped ones)
    Object.entries(headers).forEach(([key, value]) => {
      if (!HEADERS_TO_SKIP.has(key.toLowerCase()) && key.toLowerCase() !== 'content-type') {
        fetchHeaders[key] = value;
      }
    });
    
    // Always set Content-Type for JSON
    if (body && typeof body === 'string') {
      fetchHeaders['Content-Type'] = 'application/json';
    }

    console.log('[Proxy] Fetch headers:', fetchHeaders);

    // Make request to internal backend
    const backendResponse = await fetch(backendUrl, {
      method,
      headers: fetchHeaders,
      body,
      // Add timeout for safety
      signal: AbortSignal.timeout(30000), // 30 seconds
    });

    // Read response
    const responseContentType = backendResponse.headers.get('content-type');
    let responseBody: any;

    if (responseContentType?.includes('application/json')) {
      responseBody = await backendResponse.json().catch(() => ({}));
    } else {
      responseBody = await backendResponse.text();
    }

    // Prepare response headers
    const responseHeaders = new Headers();
    backendResponse.headers.forEach((value, key) => {
      // Skip some headers that shouldn't be forwarded
      if (!HEADERS_TO_SKIP.has(key.toLowerCase())) {
        responseHeaders.set(key, value);
      }
    });

    // Return proxied response
    return new NextResponse(
      typeof responseBody === 'string' ? responseBody : JSON.stringify(responseBody),
      {
        status: backendResponse.status,
        statusText: backendResponse.statusText,
        headers: responseHeaders,
      }
    );

  } catch (error) {
    console.error('[Proxy] Error:', error);
    
    // Check if it's a timeout
    if (error instanceof Error && error.name === 'TimeoutError') {
      return NextResponse.json(
        { error: 'Backend request timeout' },
        { status: 504 }
      );
    }

    // Check if it's a network error
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return NextResponse.json(
        { error: 'Cannot reach backend service' },
        { status: 503 }
      );
    }

    // Generic error
    return NextResponse.json(
      { 
        error: 'Internal proxy error',
        detail: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}


