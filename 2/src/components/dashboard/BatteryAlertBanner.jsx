import React, { useState, useEffect } from 'react';
import {
  BatteryWarning,
  Zap,
  Phone,
  Radio,
  MapPin,
  X,
  Volume2,
  VolumeX,
  Send,
  CheckCircle2,
  AlertOctagon,
  Sparkles,
  ChevronDown,
  ChevronUp,
  RefreshCw
} from 'lucide-react';
import {
  subscribeToBatteryAlerts,
  dismissBatteryAlert,
  dispatchPowerBankAssistance,
  markVolunteerContacted,
  simulateBatteryDrop,
  clearAllBatteryAlerts,
  isBatteryAlertSoundEnabled,
  setBatteryAlertSoundEnabled,
  playCriticalBatteryChime,
  CRITICAL_BATTERY_THRESHOLD
} from '../../services/batteryNotificationService.js';
import { VolunteerBatteryBadge } from '../volunteers/VolunteerStatusBadge.jsx';

export function BatteryAlertBanner({ setActiveView, compact = false }) {
  const [alerts, setAlerts] = useState([]);
  const [soundOn, setSoundOn] = useState(isBatteryAlertSoundEnabled());
  const [isExpanded, setIsExpanded] = useState(true);
  const [actionSuccessMsg, setActionSuccessMsg] = useState(null);

  useEffect(() => {
    const unsubscribe = subscribeToBatteryAlerts((currentAlerts) => {
      setAlerts(currentAlerts);
    });
    return () => unsubscribe();
  }, []);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setBatteryAlertSoundEnabled(next);
    if (next) {
      playCriticalBatteryChime();
    }
  };

  const handleDispatchPowerBank = (alert) => {
    dispatchPowerBankAssistance(alert.id, `Power bank runner dispatched to ${alert.assignedBooth}`);
    setActionSuccessMsg(`Power Bank unit dispatched to ${alert.name} at ${alert.assignedBooth}!`);
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  const handleCallVolunteer = (alert) => {
    markVolunteerContacted(alert.id, `Campaign manager called ${alert.phone}`);
    window.open(`tel:${alert.phone}`);
  };

  const handleSimulateTest = (pct = 11) => {
    simulateBatteryDrop('vol-104', 'Vikram Singh (Booth Lead)', pct, 'Booth #112 (Assi Ghat Primary School)');
    setActionSuccessMsg(`Simulated battery drop to ${pct}% for Vikram Singh triggered!`);
    setTimeout(() => setActionSuccessMsg(null), 4000);
  };

  if (alerts.length === 0) {
    return null;
  }

  const primaryAlert = alerts[0];
  const hasMultiple = alerts.length > 1;

  if (compact) {
    return (
      <div
        id="battery-alert-compact-banner"
        className="bg-rose-600 text-white px-4 py-2.5 rounded-xl shadow-md flex items-center justify-between gap-3 text-xs font-bold animate-pulse"
      >
        <div className="flex items-center space-x-2 min-w-0">
          <BatteryWarning className="w-4 h-4 shrink-0 text-amber-300 animate-bounce" />
          <span className="truncate">
            <strong>CRITICAL BATTERY ALERT:</strong> {primaryAlert.name} is at {primaryAlert.batteryPercentage}% battery!
          </span>
        </div>
        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => handleDispatchPowerBank(primaryAlert)}
            className="px-2.5 py-1 bg-white text-rose-900 rounded-lg text-[11px] font-black hover:bg-rose-50"
          >
            Dispatch Power Bank
          </button>
          <button
            onClick={() => dismissBatteryAlert(primaryAlert.id)}
            className="p-1 hover:bg-rose-700 rounded-lg"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      id="critical-battery-alert-banner"
      className="bg-gradient-to-r from-rose-900 via-rose-800 to-red-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg border-2 border-rose-500/60 relative overflow-hidden transition-all"
    >
      {/* Background Pulse Glow */}
      <div className="absolute top-0 right-0 -mt-8 -mr-8 w-40 h-40 bg-rose-500/20 rounded-full blur-2xl pointer-events-none" />

      {/* Top Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 relative z-10">
        <div className="flex items-center space-x-3">
          <div className="relative flex items-center justify-center">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-xl bg-amber-400 opacity-60" />
            <div className="p-2.5 bg-rose-950/80 rounded-xl border border-rose-400 text-amber-400 shrink-0">
              <BatteryWarning className="w-6 h-6 animate-bounce" />
            </div>
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 bg-amber-400 text-slate-950 font-black text-[10px] uppercase tracking-wider rounded-md">
                Critical Telemetry Alert
              </span>
              <span className="text-[11px] text-rose-200 font-semibold">
                Device Battery &lt; {CRITICAL_BATTERY_THRESHOLD}% Threshold
              </span>
            </div>

            <h2 className="text-base sm:text-lg font-black text-white flex items-center space-x-2 mt-0.5">
              <span>Low Battery Warning ({alerts.length} Volunteer{alerts.length > 1 ? 's' : ''} in Field)</span>
            </h2>
          </div>
        </div>

        {/* Action Controls & Sound Toggle */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleToggleSound}
            className={`p-2 rounded-xl border transition-all text-xs font-bold flex items-center space-x-1 ${
              soundOn
                ? 'bg-rose-950/80 text-amber-300 border-rose-500 hover:bg-rose-900'
                : 'bg-rose-950/40 text-rose-300 border-rose-700 hover:bg-rose-900'
            }`}
            title={soundOn ? 'Sound Alert On (Click to Mute)' : 'Sound Alert Muted (Click to Enable)'}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline text-[11px]">{soundOn ? 'Chime ON' : 'Muted'}</span>
          </button>

          {hasMultiple && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="px-3 py-1.5 bg-rose-950/80 hover:bg-rose-900 text-rose-100 rounded-xl border border-rose-600 text-xs font-bold flex items-center space-x-1"
            >
              <span>{isExpanded ? 'Collapse' : `View All (${alerts.length})`}</span>
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}

          <button
            onClick={clearAllBatteryAlerts}
            className="p-1.5 hover:bg-rose-950/80 text-rose-300 hover:text-white rounded-xl transition-all"
            title="Dismiss All Battery Alerts"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Action Success Toast Feedback */}
      {actionSuccessMsg && (
        <div className="mt-3 p-2.5 bg-emerald-500/90 text-white rounded-xl text-xs font-bold flex items-center space-x-2 border border-emerald-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-100 shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* Alert Cards Container */}
      <div className={`mt-3.5 space-y-2.5 ${!isExpanded && hasMultiple ? 'max-h-28 overflow-hidden' : ''}`}>
        {alerts.map((alert) => {
          const isPowerBankDispatched = alert.status === 'powerbank_dispatched';
          const isContacted = alert.status === 'contacted';

          return (
            <div
              key={alert.id}
              className="bg-rose-950/90 rounded-xl p-3.5 border border-rose-500/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
            >
              {/* Left Column: Volunteer Details */}
              <div className="space-y-1 min-w-0">
                <div className="flex items-center space-x-2 flex-wrap gap-1">
                  <span className="text-sm font-black text-white">{alert.name}</span>
                  <div className="inline-flex">
                    <VolunteerBatteryBadge
                      batteryPercentage={alert.batteryPercentage}
                      isCharging={alert.isCharging}
                      size="sm"
                    />
                  </div>
                  {isPowerBankDispatched && (
                    <span className="px-2 py-0.5 bg-cyan-400 text-slate-950 text-[10px] font-black uppercase rounded-md flex items-center space-x-1">
                      <Zap className="w-3 h-3" />
                      <span>Power Bank Dispatched</span>
                    </span>
                  )}
                  {isContacted && !isPowerBankDispatched && (
                    <span className="px-2 py-0.5 bg-blue-300 text-blue-950 text-[10px] font-black uppercase rounded-md">
                      Contacted
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-3 text-xs text-rose-200 flex-wrap gap-y-1">
                  <span className="flex items-center space-x-1">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    <span>{alert.assignedBooth}</span>
                  </span>
                  <span className="text-rose-400">•</span>
                  <span>{alert.wardName}</span>
                  <span className="text-rose-400">•</span>
                  <span className="text-amber-200 font-mono text-[11px]">{alert.phone}</span>
                </div>
              </div>

              {/* Right Column: Actions */}
              <div className="flex items-center space-x-2 shrink-0 w-full sm:w-auto justify-end">
                <button
                  onClick={() => handleDispatchPowerBank(alert)}
                  disabled={isPowerBankDispatched}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs flex items-center space-x-1.5 transition-all shadow-xs cursor-pointer ${
                    isPowerBankDispatched
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 cursor-default'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950 hover:shadow-md'
                  }`}
                  title="Dispatch power bank runner to volunteer location"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{isPowerBankDispatched ? 'Dispatched' : 'Dispatch Power Bank'}</span>
                </button>

                <button
                  onClick={() => handleCallVolunteer(alert)}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-xs flex items-center space-x-1 border border-white/20 transition-all cursor-pointer"
                  title="Direct phone call to volunteer"
                >
                  <Phone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Call</span>
                </button>

                {setActiveView && (
                  <button
                    onClick={() => setActiveView('gps-tracking')}
                    className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-xs flex items-center space-x-1 border border-white/20 transition-all cursor-pointer"
                    title="Open Live GPS Map"
                  >
                    <Radio className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Locate</span>
                  </button>
                )}

                <button
                  onClick={() => dismissBatteryAlert(alert.id)}
                  className="p-1.5 hover:bg-rose-800 text-rose-300 hover:text-white rounded-lg transition-all"
                  title="Dismiss this alert"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Simulator Test Helper Bar (allows live testing drop below 15%) */}
      <div className="mt-3 pt-3 border-t border-rose-700/60 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-300">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Real-time GPS telemetry listener active: alerts auto-trigger when battery &lt; 15%</span>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-[11px] text-rose-300">Test Simulation:</span>
          <button
            onClick={() => handleSimulateTest(8)}
            className="px-2 py-0.5 bg-rose-950 hover:bg-rose-900 text-amber-300 text-[10px] font-bold rounded-md border border-rose-600"
          >
            Drop to 8%
          </button>
          <button
            onClick={() => handleSimulateTest(12)}
            className="px-2 py-0.5 bg-rose-950 hover:bg-rose-900 text-amber-300 text-[10px] font-bold rounded-md border border-rose-600"
          >
            Drop to 12%
          </button>
        </div>
      </div>
    </div>
  );
}

export default BatteryAlertBanner;
