import { cookies } from 'next/headers';
import { unauthorized } from 'next/navigation';
import { NextResponse } from 'next/server';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:3001';


const ALLOWED_PREFIXES = [
  'works',
  'work-media',
  'exhibitions',
  'exhibition-media',
  'upload',
  'about',
  'cv',
  'press',
  'press-media',
  'home-media',
  'news',
   'projects',
  'project-media',
];

const ALLOWED_AUTH_PATH = 'auth/change-password';

async function proxyRequest(
  request: Request,
  context: {
    params: Promise<{ path: string[] }>;
  },
) {
  const { path } = await context.params;

  const firstSegment = path[0];

  
const isAllowed =
  ALLOWED_PREFIXES.includes(firstSegment) ||
  (
    path.join('/') === ALLOWED_AUTH_PATH &&
    request.method === 'PATCH'
  );

if (!isAllowed) {

    return NextResponse.json(
      { message: 'Not allowed.' },
      { status: 403 },
    );
  }

  const cookieStore = await cookies();

  const token = cookieStore.get(
    'admin_access_token',
  )?.value;

  if (!token) {
    return NextResponse.json(
      { message: 'Unauthorized.' },
      { status: 401 },
    );
  }

  const incomingUrl = new URL(request.url);

  const backendPath = path
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  const backendUrl =
    `${API_URL}/${backendPath}${incomingUrl.search}`;

  const headers = new Headers();

  const contentType = request.headers.get('content-type');

  if (contentType) {
    headers.set('Content-Type', contentType);
  }

  headers.set(
    'Authorization',
    `Bearer ${token}`,
  );

  const hasBody =
    request.method !== 'GET' &&
    request.method !== 'HEAD';

  const body = hasBody
    ? await request.arrayBuffer()
    : undefined;

  const response = await fetch(backendUrl, {
    method: request.method,
    headers,
    body,
    cache: 'no-store',
  });
  if (response.status === 401) {
    const unauthorizedResponse = NextResponse.json(
        {
            message:
                'Your session has expired. Please log in again.',
        },
        {
            status: 401,
        },
    );

    unauthorizedResponse.cookies.set({
        name: 'admin_access_token',
        value: '',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 0,
    });

    return unauthorizedResponse;
}

  const responseBody = await response.arrayBuffer();

  const responseContentType =
    response.headers.get('content-type');

  const responseHeaders = new Headers();

  if (responseContentType) {
    responseHeaders.set(
      'Content-Type',
      responseContentType,
    );
  }

  return new NextResponse(responseBody, {
    status: response.status,
    headers: responseHeaders,
  });
}

export async function GET(
  request: Request,
  context: {
    params: Promise<{ path: string[] }>;
  },
) {
  return proxyRequest(request, context);
}

export async function POST(
  request: Request,
  context: {
    params: Promise<{ path: string[] }>;
  },
) {
  return proxyRequest(request, context);
}

export async function PATCH(
  request: Request,
  context: {
    params: Promise<{ path: string[] }>;
  },
) {
  return proxyRequest(request, context);
}

export async function DELETE(
  request: Request,
  context: {
    params: Promise<{ path: string[] }>;
  },
) {
  return proxyRequest(request, context);
}