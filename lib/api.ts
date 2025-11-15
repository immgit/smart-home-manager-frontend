/**
 * API client for interacting with the backend
 */

import { getToken } from './auth';
import type {
  User,
  Device,
  EnergyCurrent,
  EnergyReading,
  HueLight,
  DaikinStatus,
  AICommandResponse
} from './types';

// API_URL is now empty string for relative URLs
// All requests go to /api/* which are handled by Next.js API routes (proxy)
// The proxy then forwards to the internal GKE backend
const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

class APIClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Authentication
  async register(username: string, email: string, password: string): Promise<User> {
    return this.request<User>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
  }

  async login(email: string, password: string): Promise<{ access_token: string; token_type: string }> {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async getCurrentUser(): Promise<User> {
    return this.request<User>('/api/auth/me');
  }

  // Devices
  async getDevices(): Promise<Device[]> {
    return this.request<Device[]>('/api/devices');
  }

  async getDevice(id: string): Promise<Device> {
    return this.request<Device>(`/api/devices/${id}`);
  }

  async controlDevice(id: string, action: string, params?: Record<string, any>): Promise<{ success: boolean; message: string }> {
    return this.request(`/api/devices/${id}/control`, {
      method: 'PUT',
      body: JSON.stringify({ action, params }),
    });
  }

  // Energy
  async getCurrentEnergy(): Promise<EnergyCurrent> {
    return this.request<EnergyCurrent>('/api/energy/current');
  }

  async getEnergyHistory(range: 'day' | 'week' = 'day'): Promise<{
    readings: EnergyReading[];
    total_production: number;
    total_consumption: number;
    average_production: number;
    average_consumption: number;
  }> {
    return this.request(`/api/energy/history?range=${range}`);
  }

  // Hue Lights
  async getHueLights(): Promise<{ lights: HueLight[] }> {
    return this.request<{ lights: HueLight[] }>('/api/hue/lights');
  }

  async controlHueLight(
    lightId: number,
    params: { on?: boolean; brightness?: number; hue?: number; saturation?: number }
  ): Promise<{ success: boolean; message: string }> {
    const queryParams = new URLSearchParams();
    if (params.on !== undefined) queryParams.append('on', String(params.on));
    if (params.brightness !== undefined) queryParams.append('brightness', String(params.brightness));
    if (params.hue !== undefined) queryParams.append('hue', String(params.hue));
    if (params.saturation !== undefined) queryParams.append('saturation', String(params.saturation));

    return this.request(`/api/hue/lights/${lightId}?${queryParams}`, {
      method: 'PUT',
    });
  }

  // Daikin AC
  async getDaikinStatus(): Promise<DaikinStatus> {
    return this.request<DaikinStatus>('/api/daikin/status');
  }

  async controlDaikin(params: {
    power?: boolean;
    temperature?: number;
    mode?: string;
  }): Promise<{ success: boolean; message: string }> {
    const queryParams = new URLSearchParams();
    if (params.power !== undefined) queryParams.append('power', String(params.power));
    if (params.temperature !== undefined) queryParams.append('temperature', String(params.temperature));
    if (params.mode !== undefined) queryParams.append('mode', params.mode);

    return this.request(`/api/daikin/control?${queryParams}`, {
      method: 'PUT',
    });
  }

  // AI Commands
  async sendAICommand(command: string): Promise<AICommandResponse> {
    return this.request<AICommandResponse>('/api/ai/command', {
      method: 'POST',
      body: JSON.stringify({ command }),
    });
  }
}

export const api = new APIClient();

