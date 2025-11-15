/**
 * TypeScript types for the Smart Home Manager application
 */

export interface User {
  id: string;
  username: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface Device {
  id: string;
  name: string;
  type: 'hue_light' | 'daikin_ac' | 'solar_inverter';
  device_id: string;
  status: 'online' | 'offline';
  config: Record<string, any>;
  created_at: string;
}

export interface EnergyReading {
  id: string;
  timestamp: string;
  production_kw: number;
  consumption_kw: number;
  source: string;
}

export interface EnergyCurrent {
  production_kw: number;
  consumption_kw: number;
  balance_kw: number;
  timestamp: string;
}

export interface HueLight {
  id: number;
  name: string;
  on: boolean;
  brightness: number;
  reachable: boolean;
  type: string;
}

export interface DaikinStatus {
  connected: boolean;
  power: string;
  mode: string;
  temperature: number;
  inside_temperature: number;
  outside_temperature?: number;
  fan_rate?: string;
}

export interface AICommandResponse {
  success: boolean;
  message: string;
  actions: string[];
}

