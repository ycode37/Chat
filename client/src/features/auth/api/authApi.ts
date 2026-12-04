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