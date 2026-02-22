import { ChargingBay, PredictiveAlert } from '@/types';

/**
 * analyzeRisk — detects early-stage trends BEFORE existing fault thresholds are breached.
 * Only call this when analyzeBay() returns null (a bay never gets two alerts).
 * Returns a PredictiveAlert with isPreventive: true, or null if no pre-fault signal found.
 */
export function analyzeRisk(bay: ChargingBay): PredictiveAlert | null {
  // Rule 1: Thermal trend risk — temps 48–58°C AND rising over last 6 readings
  const last6Temps = bay.telemetry.slice(-6);
  if (last6Temps.length >= 6) {
    const allWarm = last6Temps.every(r => r.tempC >= 48 && r.tempC < 58);
    const rising = last6Temps.every((r, i) => i === 0 || r.tempC > last6Temps[i - 1].tempC);
    if (allWarm && rising) {
      return {
        bayId: bay.id,
        stationId: bay.stationId,
        severity: 'warning',
        faultType: 'thermal_trend_risk',
        confidence: 63,
        recommendation: 'Temperature trending upward — inspect cooling before threshold breach',
        isPreventive: true,
      };
    }
  }

  // Rule 2: Early power decline — avg power 65–80% of rated for last 5 readings
  const last5 = bay.telemetry.slice(-5);
  if (last5.length >= 5 && bay.maxPowerKw > 20) {
    const avgPower = last5.reduce((sum, r) => sum + r.powerKw, 0) / last5.length;
    const ratio = avgPower / bay.maxPowerKw;
    if (ratio >= 0.65 && ratio < 0.80) {
      return {
        bayId: bay.id,
        stationId: bay.stationId,
        severity: 'warning',
        faultType: 'early_power_decline',
        confidence: 58,
        recommendation: 'Power output declining — schedule module inspection',
        isPreventive: true,
      };
    }
  }

  // Rule 3: Comm instability — 1–2 COMM_ERROR/GROUND_FAULT/PROTOCOL_FAULT in last 48h
  const last48h = bay.telemetry.filter(r => {
    const age = Date.now() - new Date(r.timestamp).getTime();
    return age < 48 * 3600000;
  });
  const errorCount = last48h.filter(
    r => r.errorCode && ['COMM_ERROR', 'GROUND_FAULT', 'PROTOCOL_FAULT'].includes(r.errorCode)
  ).length;
  if (errorCount >= 1 && errorCount <= 2) {
    return {
      bayId: bay.id,
      stationId: bay.stationId,
      severity: 'warning',
      faultType: 'comm_instability',
      confidence: 52,
      recommendation: 'Intermittent comm errors — check connections before escalation',
      isPreventive: true,
    };
  }

  // Rule 4: Session instability — exactly 1 SESSION_ABORT log in last 24h
  const last24hLogs = bay.logs.filter(l => {
    const age = Date.now() - new Date(l.timestamp).getTime();
    return age < 24 * 3600000;
  });
  const abortCount = last24hLogs.filter(
    l => l.type === 'error' && l.message.toLowerCase().includes('session stopped')
  ).length;
  if (abortCount === 1) {
    return {
      bayId: bay.id,
      stationId: bay.stationId,
      severity: 'warning',
      faultType: 'session_instability',
      confidence: 60,
      recommendation: 'First session abort detected — inspect connector pins proactively',
      isPreventive: true,
    };
  }

  return null;
}

/**
 * findRelatedBays — returns up to 5 bay IDs a technician should inspect alongside
 * the primary repair, based on adjacency, shared connector type, and early-risk signals.
 */
export function findRelatedBays(faultedBay: ChargingBay, allBays: ChargingBay[]): string[] {
  const related = new Set<string>();

  for (const bay of allBays) {
    if (bay.id === faultedBay.id) continue;

    // Adjacent bays (±1 and ±2) share the same power cabinet / coolant loop
    const diff = Math.abs(bay.bayNumber - faultedBay.bayNumber);
    if (diff <= 2) {
      related.add(bay.id);
      continue;
    }

    // Same connector type — may share supply circuit or exhibit same wear pattern
    if (bay.connectorType === faultedBay.connectorType) {
      related.add(bay.id);
      continue;
    }

    // Any bay showing early risk
    if (analyzeRisk(bay) !== null) {
      related.add(bay.id);
    }
  }

  return Array.from(related).slice(0, 5);
}

export function analyzeBay(bay: ChargingBay): PredictiveAlert | null {
  // Rule 1: Thermal Runaway Warning
  const recentTemps = bay.telemetry.slice(-3);
  if (recentTemps.length >= 3) {
    const allHot = recentTemps.every(r => r.tempC > 58);
    const trending = recentTemps[1].tempC > recentTemps[0].tempC && recentTemps[2].tempC > recentTemps[1].tempC;
    if (allHot && trending) {
      return {
        bayId: bay.id,
        stationId: bay.stationId,
        severity: 'critical',
        faultType: 'thermal_runaway_risk',
        confidence: 91,
        recommendation: 'Immediately reduce load and inspect cooling system. Check thermal paste, fan operation, and ambient ventilation.',
      };
    }
  }

  // Rule 2: Power Degradation
  const last5 = bay.telemetry.slice(-5);
  if (last5.length >= 5) {
    const avgPower = last5.reduce((sum, r) => sum + r.powerKw, 0) / last5.length;
    if (avgPower < bay.maxPowerKw * 0.65 && bay.maxPowerKw > 20) {
      return {
        bayId: bay.id,
        stationId: bay.stationId,
        severity: 'warning',
        faultType: 'power_degradation',
        confidence: 78,
        recommendation: 'Power output is significantly below rated capacity. Inspect power modules, contactors, and DC bus voltage.',
      };
    }
  }

  // Rule 3: Communication / Intermittent Faults
  const last48h = bay.telemetry.filter(r => {
    const age = Date.now() - new Date(r.timestamp).getTime();
    return age < 48 * 3600000;
  });
  const errorCount = last48h.filter(r => r.errorCode && ['COMM_ERROR', 'GROUND_FAULT', 'PROTOCOL_FAULT'].includes(r.errorCode)).length;
  if (errorCount >= 3) {
    return {
      bayId: bay.id,
      stationId: bay.stationId,
      severity: 'warning',
      faultType: 'communication_fault',
      confidence: 72,
      recommendation: 'Multiple communication errors detected. Check network cables, controller firmware, and ground connections.',
    };
  }

  // Rule 4: Session Interruption Pattern
  const last24hLogs = bay.logs.filter(l => {
    const age = Date.now() - new Date(l.timestamp).getTime();
    return age < 24 * 3600000;
  });
  const abortCount = last24hLogs.filter(l => l.type === 'error' && l.message.toLowerCase().includes('session stopped')).length;
  if (abortCount >= 2) {
    return {
      bayId: bay.id,
      stationId: bay.stationId,
      severity: 'warning',
      faultType: 'session_interruption',
      confidence: 85,
      recommendation: 'Repeated charging session failures. Inspect connector pins, cable integrity, and vehicle communication module.',
    };
  }

  return null;
}

export function getFaultDocumentation(faultType: string): { title: string; url: string }[] {
  const docs: Record<string, { title: string; url: string }[]> = {
    thermal_runaway_risk: [
      { title: 'NEMA Cooling System Standards for EVSE', url: 'https://www.nema.org/standards/view/nema-evse-thermal-management' },
      { title: 'ChargePoint Thermal Management Guide', url: 'https://www.chargepoint.com/support/thermal-management' },
      { title: 'IEC 61851-1 Thermal Safety Requirements', url: 'https://webstore.iec.ch/publication/33644' },
    ],
    power_degradation: [
      { title: 'IEC 61851 Power Quality Standards', url: 'https://webstore.iec.ch/publication/33644' },
      { title: 'EVSE Power Module Troubleshooting', url: 'https://www.chargepoint.com/support/power-modules' },
      { title: 'DC Fast Charger Maintenance Best Practices', url: 'https://afdc.energy.gov/fuels/electricity-infrastructure-maintenance' },
    ],
    communication_fault: [
      { title: 'OCPP Communication Protocol Guide', url: 'https://www.openchargealliance.org/protocols/ocpp-201/' },
      { title: 'Ground Fault Troubleshooting for EVSE', url: 'https://www.nema.org/standards/view/ground-fault-evse' },
      { title: 'EV Charger Network Diagnostics', url: 'https://www.chargepoint.com/support/network-diagnostics' },
    ],
    session_interruption: [
      { title: 'CCS Connector Pin Inspection Guide', url: 'https://www.charinev.org/ccs-connector-maintenance' },
      { title: 'Vehicle-Charger Communication (ISO 15118)', url: 'https://www.iso.org/standard/69113.html' },
      { title: 'Charging Session Failure Analysis', url: 'https://afdc.energy.gov/fuels/electricity-infrastructure-maintenance' },
    ],
    thermal_trend_risk: [
      { title: 'NEMA Cooling System Standards for EVSE', url: 'https://www.nema.org/standards/view/nema-evse-thermal-management' },
      { title: 'ChargePoint Thermal Management Guide', url: 'https://www.chargepoint.com/support/thermal-management' },
      { title: 'IEC 61851-1 Thermal Safety Requirements', url: 'https://webstore.iec.ch/publication/33644' },
    ],
    early_power_decline: [
      { title: 'IEC 61851 Power Quality Standards', url: 'https://webstore.iec.ch/publication/33644' },
      { title: 'EVSE Power Module Troubleshooting', url: 'https://www.chargepoint.com/support/power-modules' },
      { title: 'DC Fast Charger Maintenance Best Practices', url: 'https://afdc.energy.gov/fuels/electricity-infrastructure-maintenance' },
    ],
    comm_instability: [
      { title: 'OCPP Communication Protocol Guide', url: 'https://www.openchargealliance.org/protocols/ocpp-201/' },
      { title: 'Ground Fault Troubleshooting for EVSE', url: 'https://www.nema.org/standards/view/ground-fault-evse' },
      { title: 'EV Charger Network Diagnostics', url: 'https://www.chargepoint.com/support/network-diagnostics' },
    ],
    session_instability: [
      { title: 'CCS Connector Pin Inspection Guide', url: 'https://www.charinev.org/ccs-connector-maintenance' },
      { title: 'Vehicle-Charger Communication (ISO 15118)', url: 'https://www.iso.org/standard/69113.html' },
      { title: 'Charging Session Failure Analysis', url: 'https://afdc.energy.gov/fuels/electricity-infrastructure-maintenance' },
    ],
  };

  return docs[faultType] || [
    { title: 'General EVSE Maintenance Guide', url: 'https://afdc.energy.gov/fuels/electricity-infrastructure-maintenance' },
  ];
}

export function generateFixSuggestion(faultType: string, bay: ChargingBay): string {
  switch (faultType) {
    case 'thermal_runaway_risk': {
      const lastTemp = bay.telemetry[bay.telemetry.length - 1]?.tempC ?? 'N/A';
      return `URGENT: Bay ${bay.bayNumber} (${bay.connectorType}) is showing dangerous temperature trends (current: ${lastTemp}°C).

Steps:
1. Immediately power down the bay and disconnect from grid
2. Inspect cooling fans and heat sinks for dust/debris buildup
3. Check thermal paste on power module interfaces
4. Verify ambient ventilation — ensure no obstructions within 12 inches
5. Test thermal sensors with calibrated thermometer
6. If fans have failed, replace fan assembly (Part: FAN-${bay.connectorType}-150)
7. Conduct 30-min monitored test charge before returning to service

Tools needed: Thermal camera, multimeter, compressed air, thermal paste
Estimated repair time: 1-2 hours`;
    }

    case 'power_degradation': {
      const avgPower = bay.telemetry.slice(-5).reduce((s, r) => s + r.powerKw, 0) / 5;
      return `Bay ${bay.bayNumber} (${bay.connectorType}) rated at ${bay.maxPowerKw}kW is averaging only ${Math.round(avgPower)}kW.

Steps:
1. Check DC bus voltage at main contactor — should read within 5% of nominal
2. Inspect power module capacitors for bulging or discoloration
3. Measure individual IGBT module outputs
4. Test contactor resistance — replace if > 0.5mΩ
5. Check cable connections for heat damage or looseness
6. Run built-in diagnostics from controller menu
7. If power module failure confirmed, replace module (Part: PWR-MOD-${bay.maxPowerKw}KW)

Tools needed: DC clamp meter, insulation tester, multimeter
Estimated repair time: 2-3 hours`;
    }

    case 'communication_fault':
      return `Bay ${bay.bayNumber} (${bay.connectorType}) is experiencing intermittent communication failures.

Steps:
1. Inspect Ethernet/fiber connections at controller board
2. Check for water ingress in connector housing
3. Run OCPP connection test from maintenance terminal
4. Verify ground bonding — measure continuity to ground rod (should be < 5Ω)
5. Update controller firmware if version is below 3.2.1
6. Replace communication module if test fails (Part: COMM-MOD-V3)
7. Run 24-hour monitoring after repair to confirm stability

Tools needed: Network cable tester, multimeter, ground resistance tester, laptop with OCPP tool
Estimated repair time: 1-2 hours`;

    case 'session_interruption':
      return `Bay ${bay.bayNumber} (${bay.connectorType}) sessions are terminating prematurely.

Steps:
1. Inspect connector pins for carbon buildup, pitting, or bent pins
2. Check cable for cuts, kinks, or damage near connector head
3. Test proximity pilot (PP) and control pilot (CP) signals with oscilloscope
4. Clean connector contacts with electronic contact cleaner
5. Verify locking mechanism engages fully
6. Test with known-good vehicle to rule out vehicle-side issue
7. If pin damage found, replace connector assembly (Part: CONN-${bay.connectorType}-R1)

Tools needed: Inspection mirror, oscilloscope, contact cleaner, pin gauge set
Estimated repair time: 1-2 hours`;

    case 'thermal_trend_risk': {
      const lastTemp = bay.telemetry[bay.telemetry.length - 1]?.tempC ?? 'N/A';
      return `PROACTIVE: Bay ${bay.bayNumber} (${bay.connectorType}) temperature is trending upward (current: ${lastTemp}°C, range 48–58°C).

Steps:
1. Inspect cooling fans for dust buildup — clean with compressed air
2. Verify ambient ventilation is unobstructed within 12 inches
3. Check heat sink contact — re-apply thermal paste if dry
4. Monitor bay for next 2 hours; power down if temp exceeds 58°C
5. Schedule full thermal inspection before next peak usage window

Tools needed: Compressed air, thermal camera, thermal paste
Estimated inspection time: 30–45 min`;
    }

    case 'early_power_decline': {
      const avgPower = bay.telemetry.slice(-5).reduce((s, r) => s + r.powerKw, 0) / 5;
      return `PROACTIVE: Bay ${bay.bayNumber} (${bay.connectorType}) rated at ${bay.maxPowerKw}kW is averaging ${Math.round(avgPower)}kW (${Math.round((avgPower / bay.maxPowerKw) * 100)}% of rated).

Steps:
1. Run built-in diagnostics from controller menu to identify degraded module
2. Check DC bus voltage at main contactor — verify within 5% of nominal
3. Inspect contactor for early pitting or increased resistance
4. Schedule power module inspection before output drops below 65%

Tools needed: DC clamp meter, multimeter, controller access
Estimated inspection time: 45–60 min`;
    }

    case 'comm_instability':
      return `PROACTIVE: Bay ${bay.bayNumber} (${bay.connectorType}) has 1–2 intermittent communication errors in the last 48 hours.

Steps:
1. Inspect Ethernet/fiber connections at controller board for loose seating
2. Check connector housing for early moisture ingress
3. Verify ground bonding continuity to ground rod (should be < 5Ω)
4. Monitor OCPP logs over next 24 hours before escalating to module replacement

Tools needed: Network cable tester, multimeter, ground resistance tester
Estimated inspection time: 20–30 min`;

    case 'session_instability':
      return `PROACTIVE: Bay ${bay.bayNumber} (${bay.connectorType}) had its first session abort in the last 24 hours.

Steps:
1. Inspect connector pins for early carbon buildup or micro-pitting
2. Clean connector contacts with electronic contact cleaner
3. Verify locking mechanism engages fully under light force
4. Test with a known-good vehicle to rule out vehicle-side issue
5. Monitor for repeat aborts over next 24 hours

Tools needed: Inspection mirror, contact cleaner, pin gauge set
Estimated inspection time: 20–30 min`;

    default:
      return 'Run standard diagnostic procedure and inspect all connections.';
  }
}
