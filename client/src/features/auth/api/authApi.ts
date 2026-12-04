export interface RegisterPayload {
  name: string;
  phone: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface VerifyRegistrationOtpPayload {
  email: string;
  code: string;
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
}

interface ResendRegistrationOtpPayload {
  email: string;
}

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

async function postAuthRequest(
  path: string,
  payload: RegisterPayload | LoginPayload | VerifyRegistrationOtpPayload | ResendRegistrationOtpPayload
): Promise<string> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(payload),
  });

  const responseText = await response.text();
  let body: unknown;

  try {
    body = JSON.parse(responseText);
  } catch {
    throw new Error(response.ok ? 'The server returned an invalid response.' : `Request failed (${response.status})`);
  }

  const message =
    typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string'
      ? body.message
      : null;
  const error =
    typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
      ? body.error
      : null;

  if (!response.ok) {
    throw new Error(message ?? error ?? `Request failed (${response.status})`);
  }

  if (!message) {
    throw new Error('The server response did not include a message.');
  }

  return message;
}

export function registerUser(payload: RegisterPayload): Promise<string> {
  return postAuthRequest('/api/auth/register', payload);
}

export function loginUser(payload: LoginPayload): Promise<string> {
  return postAuthRequest('/api/auth/login', payload);
}

export function verifyRegistrationOtp(payload: VerifyRegistrationOtpPayload): Promise<string> {
  return postAuthRequest('/api/auth/verify-otp', payload);
}

export function resendRegistrationOtp(payload: ResendRegistrationOtpPayload): Promise<string> {
  return postAuthRequest('/api/auth/resend-otp', payload);
}

export async function getCurrentSession(): Promise<AuthenticatedUser | null> {
  const response = await fetch(`${API_BASE_URL}/api/auth/session`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  });

  if (response.status === 401) {
    return null;
  }

  const responseText = await response.text();
  let body: unknown;
  try {
    body = JSON.parse(responseText);
  } catch {
    throw new Error(response.ok ? 'The server returned an invalid response.' : `Request failed (${response.status})`);
  }

  if (!response.ok) {
    const message =
      typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string'
        ? body.message
        : `Request failed (${response.status})`;
    throw new Error(message);
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('user' in body) ||
    typeof body.user !== 'object' ||
    body.user === null ||
    !('id' in body.user) ||
    typeof body.user.id !== 'string' ||
    !('name' in body.user) ||
    typeof body.user.name !== 'string' ||
    !('email' in body.user) ||
    typeof body.user.email !== 'string'
  ) {
    throw new Error('The server response did not include a valid user session.');
  }

  return {
    id: body.user.id,
    name: body.user.name,
    email: body.user.email,
  };
}