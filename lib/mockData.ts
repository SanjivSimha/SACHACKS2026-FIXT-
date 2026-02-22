import { ChargingBay, BayLogEntry, TelemetryReading, BayStatus } from '@/types';

type TelemetryScenario = 'normal' | 'overheating' | 'power_degradation' | 'intermittent_fault' | 'session_interruption';

const connectorTypes = ['CCS', 'CHAdeMO', 'J1772', 'Tesla'];
const powerLevels = [7.2, 22, 50, 150, 250, 350];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600000).toISOString();
}

export function generateBayTelemetry(bayId: string, scenario: TelemetryScenario): TelemetryReading[] {
  const readings: TelemetryReading[] = [];
  const now = Date.now();

  switch (scenario) {
    case 'overheating':
      for (let i = 23; i >= 0; i--) {
        const baseTemp = 45 + (23 - i) * 1.3;
        readings.push({
          timestamp: new Date(now - i * 3600000).toISOString(),
          powerKw: 120 + Math.random() * 30,
          tempC: Math.round(baseTemp + Math.random() * 3),
          voltageV: 400 + Math.random() * 20,
          currentA: 300 + Math.random() * 50,
          errorCode: baseTemp > 60 ? 'TEMP_HIGH' : undefined,
        });
      }
      break;

    case 'power_degradation':
      for (let i = 23; i >= 0; i--) {
        const degradedPower = 150 - (23 - i) * 3.5;
        readings.push({
          timestamp: new Date(now - i * 3600000).toISOString(),
          powerKw: Math.max(40, Math.round(degradedPower + Math.random() * 10)),
          tempC: 35 + Math.random() * 8,
          voltageV: 380 + Math.random() * 30,
          currentA: Math.max(100, degradedPower * 0.75 + Math.random() * 20),
          errorCode: degradedPower < 90 ? 'PWR_LOW' : undefined,
        });
      }
      break;

    case 'intermittent_fault':
      for (let i = 47; i >= 0; i--) {
        const hasError = Math.random() < 0.15;
        readings.push({
          timestamp: new Date(now - i * 3600000).toISOString(),
          powerKw: hasError ? 0 : 100 + Math.random() * 50,
          tempC: 30 + Math.random() * 10,
          voltageV: hasError ? 0 : 390 + Math.random() * 20,
          currentA: hasError ? 0 : 250 + Math.random() * 50,
          errorCode: hasError ? randomFrom(['COMM_ERROR', 'GROUND_FAULT', 'PROTOCOL_FAULT']) : undefined,
        });
      }
      break;

    case 'session_interruption':
      for (let i = 23; i >= 0; i--) {
        const interrupted = i < 6 && Math.random() < 0.35;
        readings.push({
          timestamp: new Date(now - i * 3600000).toISOString(),
          powerKw: interrupted ? 0 : 100 + Math.random() * 50,
          tempC: 32 + Math.random() * 8,
          voltageV: interrupted ? 0 : 395 + Math.random() * 15,
          currentA: interrupted ? 0 : 250 + Math.random() * 40,
          errorCode: interrupted ? 'SESSION_ABORT' : undefined,
        });
      }
      break;

    default: // normal
      for (let i = 23; i >= 0; i--) {
        readings.push({
          timestamp: new Date(now - i * 3600000).toISOString(),
          powerKw: 100 + Math.random() * 50,
          tempC: 28 + Math.random() * 10,
          voltageV: 395 + Math.random() * 15,
          currentA: 250 + Math.random() * 50,
        });
      }
  }

  return readings;
}

function generateLogs(bayId: string, scenario: TelemetryScenario): BayLogEntry[] {
  const logs: BayLogEntry[] = [];

  if (scenario === 'overheating') {
    logs.push(
      { id: `${bayId}-log-1`, timestamp: hoursAgo(6), type: 'warning', message: 'Temperature exceeding threshold: 62°C' },
      { id: `${bayId}-log-2`, timestamp: hoursAgo(3), type: 'error', message: 'Thermal protection activated — TEMP_HIGH', data: { errorCode: 'TEMP_HIGH', tempC: 68 } },
      { id: `${bayId}-log-3`, timestamp: hoursAgo(1), type: 'error', message: 'Critical temperature: 74°C — Bay throttled', data: { errorCode: 'TEMP_CRITICAL', tempC: 74 } },
    );
  } else if (scenario === 'power_degradation') {
    logs.push(
      { id: `${bayId}-log-1`, timestamp: hoursAgo(18), type: 'charge_session', message: 'Session completed: 120kW average (rated 150kW)' },
      { id: `${bayId}-log-2`, timestamp: hoursAgo(10), type: 'warning', message: 'Power output below 70% rated capacity' },
      { id: `${bayId}-log-3`, timestamp: hoursAgo(4), type: 'charge_session', message: 'Session completed: 68kW average (rated 150kW)' },
      { id: `${bayId}-log-4`, timestamp: hoursAgo(1), type: 'error', message: 'Power module degradation detected — PWR_LOW', data: { errorCode: 'PWR_LOW' } },
    );
  } else if (scenario === 'intermittent_fault') {
    logs.push(
      { id: `${bayId}-log-1`, timestamp: hoursAgo(36), type: 'error', message: 'Communication error — COMM_ERROR', data: { errorCode: 'COMM_ERROR' } },
      { id: `${bayId}-log-2`, timestamp: hoursAgo(24), type: 'error', message: 'Ground fault detected — GROUND_FAULT', data: { errorCode: 'GROUND_FAULT' } },
      { id: `${bayId}-log-3`, timestamp: hoursAgo(12), type: 'error', message: 'Protocol fault — PROTOCOL_FAULT', data: { errorCode: 'PROTOCOL_FAULT' } },
      { id: `${bayId}-log-4`, timestamp: hoursAgo(6), type: 'error', message: 'Communication error — COMM_ERROR', data: { errorCode: 'COMM_ERROR' } },
    );
  } else if (scenario === 'session_interruption') {
    logs.push(
      { id: `${bayId}-log-1`, timestamp: hoursAgo(5), type: 'error', message: 'Charging session stopped abruptly after 3 min', data: { errorCode: 'SESSION_ABORT' } },
      { id: `${bayId}-log-2`, timestamp: hoursAgo(3), type: 'charge_session', message: 'Session completed normally: 45 min' },
      { id: `${bayId}-log-3`, timestamp: hoursAgo(2), type: 'error', message: 'Charging session stopped abruptly after 2 min', data: { errorCode: 'SESSION_ABORT' } },
      { id: `${bayId}-log-4`, timestamp: hoursAgo(1), type: 'error', message: 'Charging session stopped abruptly after 4 min', data: { errorCode: 'SESSION_ABORT' } },
    );
  } else {
    logs.push(
      { id: `${bayId}-log-1`, timestamp: hoursAgo(8), type: 'charge_session', message: 'Session completed: 142kW average, 45 min' },
      { id: `${bayId}-log-2`, timestamp: hoursAgo(4), type: 'charge_session', message: 'Session completed: 138kW average, 32 min' },
      { id: `${bayId}-log-3`, timestamp: hoursAgo(1), type: 'maintenance', message: 'Routine diagnostic check passed' },
    );
  }

  return logs;
}

const scenarioPool: TelemetryScenario[] = ['normal', 'normal', 'normal', 'overheating', 'power_degradation', 'intermittent_fault', 'session_interruption', 'normal'];

// Use a seeded random so station data is consistent across requests
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return s / 2147483647;
  };
}

export function generateBaysForStation(
  stationId: string,
  numBays: number,
  forceNormal = false,
  stationPowerKw?: number,
  stationConnector?: string,
  hotBayNumber?: number,
): ChargingBay[] {
  const seed = stationId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const rand = seededRandom(seed);

  const bays: ChargingBay[] = [];
  for (let i = 1; i <= numBays; i++) {
    const scenarioIdx = Math.floor(rand() * scenarioPool.length);
    const isHotBay = hotBayNumber != null && i === hotBayNumber;
    const scenario: TelemetryScenario = isHotBay ? 'overheating' : (forceNormal || hotBayNumber != null) ? 'normal' : scenarioPool[scenarioIdx];
    const bayId = `${stationId}-bay-${i}`;
    const connector = stationConnector ?? connectorTypes[Math.floor(rand() * connectorTypes.length)];
    const power = stationPowerKw ?? powerLevels[Math.floor(rand() * powerLevels.length)];
    const telemetry = generateBayTelemetry(bayId, scenario);
    const logs = generateLogs(bayId, scenario);

    let status: BayStatus = 'operational';
    if (isHotBay) status = 'warning';                         // early-stage overheat: warning not yet fault
    else if (scenario === 'overheating') status = 'fault';
    else if (scenario === 'power_degradation') status = 'warning';
    else if (scenario === 'intermittent_fault') status = 'warning';
    else if (scenario === 'session_interruption') status = 'fault';
    else if (rand() < 0.2) status = 'occupied';

    const lastReading = telemetry[telemetry.length - 1];

    bays.push({
      id: bayId,
      stationId,
      bayNumber: i,
      connectorType: connector,
      maxPowerKw: power,
      status,
      currentSessionKw: status === 'occupied' ? Math.round(lastReading.powerKw) : undefined,
      currentTempC: Math.round(lastReading.tempC),
      logs,
      telemetry,
    });
  }

  return bays;
}
