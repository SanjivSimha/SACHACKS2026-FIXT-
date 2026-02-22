export type BayStatus = 'operational' | 'occupied' | 'fault' | 'warning' | 'offline';
export type TicketStatus = 'open' | 'assigned' | 'in_progress' | 'resolved';
export type TicketPriority = 'low' | 'medium' | 'high' | 'critical';

export interface ChargingBay {
  id: string;
  stationId: string;
  bayNumber: number;
  connectorType: string;
  maxPowerKw: number;
  status: BayStatus;
  currentSessionKw?: number;
  currentTempC?: number;
  logs: BayLogEntry[];
  telemetry: TelemetryReading[];
}

export interface BayLogEntry {
  id: string;
  timestamp: string;
  type: 'charge_session' | 'error' | 'warning' | 'maintenance';
  message: string;
  data?: Record<string, unknown>;
}

export interface TelemetryReading {
  timestamp: string;
  powerKw: number;
  tempC: number;
  voltageV: number;
  currentA: number;
  errorCode?: string;
}

export interface OCMConnection {
  powerKw: number | null;
  quantity: number;
}

export interface ChargingStation {
  id: string;
  ocmId: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  operator: string;
  totalBays: number;
  bays: ChargingBay[];
  overallHealth: 'good' | 'warning' | 'critical';
  // OCM enrichment
  hours?: string;
  ocmConnections?: OCMConnection[];
  ocmUrl?: string;
  accessType?: string;
}

export interface Technician {
  id: string;
  name: string;
  lat: number;
  lng: number;
  phone: string;
  rating: number;
  hoursOpen: string;
  specialties: string[];
  available: boolean;
  distanceMiles?: number;
}

export interface Ticket {
  id: string;
  stationId: string;
  stationName: string;
  stationAddress: string;
  stationLat: number;
  stationLng: number;
  bayId: string;
  bayNumber: number;
  status: TicketStatus;
  priority: TicketPriority;
  title: string;
  description: string;
  predictedCause: string;
  suggestedFix: string;
  documentationLinks: { title: string; url: string }[];
  assignedTechnicianId?: string;
  assignedTechnicianName?: string;
  createdAt: string;
  updatedAt: string;
  additionalBaysToCheck?: string[];
}

export interface PredictiveAlert {
  bayId: string;
  stationId: string;
  severity: 'warning' | 'critical';
  faultType: string;
  confidence: number;
  recommendation: string;
  isPreventive?: boolean; // true = early trend detected, bay still operational
}

export interface OCMStation {
  ID: number;
  AddressInfo: {
    Title: string;
    AddressLine1: string;
    Town: string;
    StateOrProvince: string;
    Postcode: string;
    Latitude: number;
    Longitude: number;
  };
  OperatorInfo?: {
    Title: string;
  };
  NumberOfPoints?: number;
  Connections?: {
    ConnectionTypeID: number;
    ConnectionType?: { Title: string };
    PowerKW?: number;
  }[];
}
