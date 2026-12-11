export interface AuthResponse {
  access_token: string;
  token_type?: string;
}

export interface GoogleAuthResponse {
  access_token: string;
  user: {
    email: string;
    name: string;
    picture?: string;
    sub: string;
  };
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function request<T>(url: string, options: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const message =
        data?.detail ||
        data?.error ||
        data?.message ||
        `Request failed with status ${res.status}`;
      throw new ApiError(message, res.status);
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("Request timed out. Please try again.", 408);
    }
    throw new ApiError(
      "Unable to reach the server. Please check your connection.",
      503
    );
  } finally {
    clearTimeout(timeout);
  }
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>(`${API_URL}/auth/login`, {
    method: "POST",
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
}

export async function signupUser(
  email: string,
  password: string
): Promise<AuthResponse> {
  return request<AuthResponse>(`${API_URL}/auth/signup`, {
    method: "POST",
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
}

export async function verifyGoogleCredential(
  credential: string
): Promise<GoogleAuthResponse> {
  return request<GoogleAuthResponse>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
}

export interface TicketResponse {
  id?: number;
  ticket_id?: number;
  category?: string;
  priority?: string;
  sentiment?: string;
  action?: string;
  response?: string;
  processing_time?: number;
  analysis?: {
    category?: string;
    urgency?: string;
    sentiment?: string;
    confidence?: number;
  };
  plan?: {
    complexity?: string;
    steps_count?: number;
    estimated_resolution?: string;
  };
  tools_used?: string[];
  evaluation?: {
    quality_score?: number;
    guardrails_passed?: boolean;
    iteration_count?: number;
  };
  metadata?: {
    category?: string;
    priority?: string;
    sentiment?: string;
    ai_confidence?: number;
  };
}

export interface TicketItem {
  id: number;
  content: string;
  response?: string | null;
  action?: string | null;
  category?: string | null;
  priority?: string | null;
  sentiment?: string | null;
  ai_confidence?: number | null;
  created_at?: string;
}

export interface TicketListResponse {
  items: TicketItem[];
  total: number;
  has_more: boolean;
}

export async function listTickets(
  skip = 0,
  limit = 12,
  token?: string | null
): Promise<TicketListResponse> {
  return request<TicketListResponse>(
    `${API_URL}/tickets/?skip=${skip}&limit=${limit}`,
    {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );
}

export async function createTicket(
  content: string,
  token?: string | null
): Promise<TicketResponse> {
  return request<TicketResponse>(`${API_URL}/tickets/`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: JSON.stringify({ content }),
  });
}
