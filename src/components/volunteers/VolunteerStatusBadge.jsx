import React from 'react';
import {
  Radio,
  Zap,
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryMedium,
  BatteryLow,
  BatteryWarning,
  CheckCircle2,
  Clock,
  UserCheck,
  UserX,
  AlertCircle,
  Activity
} from 'lucide-react';

/**
 * VolunteerStatusBadge
 * Maps online/offline status into a visually intuitive badge with pulse indicators and distinct theme colors.
 *
 * @param {string|boolean} status - 'online', 'offline', 'active', 'on_duty', 'idle', 'on_leave', 'approved', 'pending' or boolean isOnline
 * @param {boolean} isOnline - explicit online boolean flag
 * @param {'sm'|'md'|'lg'} size - badge sizing (default: 'sm')
 * @param {boolean} showPulse - whether to show live ping pulsing dot (default: true)
 * @param {string} customLabel - optional custom text override
 * @param {string} id - optional element id for accessibility
 */
export function VolunteerStatusBadge({
  status = 'offline',
  isOnline = null,
  size = 'sm',
  showPulse = true,
  customLabel = null,
  id = null
}) {
  // Normalize status string or boolean
  let normalizedStatus = 'offline';
  const statusStr = String(status || '').toLowerCase().trim();

  if (isOnline === true || status === true) {
    normalizedStatus = 'online';
  } else if (isOnline === false || status === false) {
    normalizedStatus = 'offline';
  } else if (statusStr.includes('online') || statusStr.includes('active') || statusStr.includes('canvass')) {
    normalizedStatus = 'online';
  } else if (statusStr.includes('duty') || statusStr.includes('approved') || statusStr.includes('dispatched')) {
    normalizedStatus = 'on_duty';
  } else if (statusStr.includes('idle') || statusStr.includes('break') || statusStr.includes('leave') || statusStr.includes('pending')) {
    normalizedStatus = 'idle';
  } else if (statusStr.includes('offline') || statusStr.includes('inactive') || statusStr.includes('rejected')) {
    normalizedStatus = 'offline';
  }

  // Size styling
  const sizeClasses = {
    xs: 'px-1.5 py-0.5 text-[10px]',
    sm: 'px-2.5 py-1 text-xs',
    md: 'px-3 py-1.5 text-xs',
    lg: 'px-3.5 py-2 text-sm font-bold'
  }[size] || 'px-2.5 py-1 text-xs';

  const dotSizes = {
    xs: 'w-1.5 h-1.5',
    sm: 'w-2 h-2',
    md: 'w-2.5 h-2.5',
    lg: 'w-3 h-3'
  }[size] || 'w-2 h-2';

  // Config mapping
  const config = {
    online: {
      label: customLabel || 'Online',
      bgClass: 'bg-emerald-50 text-emerald-800 border-emerald-200/80',
      dotClass: 'bg-emerald-500',
      pingClass: 'bg-emerald-400',
      icon: Radio,
      iconColor: 'text-emerald-600',
      ariaLabel: 'Volunteer is currently online and broadcasting GPS telemetry'
    },
    on_duty: {
      label: customLabel || 'On Duty',
      bgClass: 'bg-blue-50 text-blue-800 border-blue-200/80',
      dotClass: 'bg-blue-500',
      pingClass: 'bg-blue-400',
      icon: Activity,
      iconColor: 'text-blue-600',
      ariaLabel: 'Volunteer is on duty and assigned to booth'
    },
    idle: {
      label: customLabel || 'On Break / Idle',
      bgClass: 'bg-amber-50 text-amber-800 border-amber-200/80',
      dotClass: 'bg-amber-500',
      pingClass: null,
      icon: Clock,
      iconColor: 'text-amber-600',
      ariaLabel: 'Volunteer is currently on break or idle'
    },
    offline: {
      label: customLabel || 'Offline',
      bgClass: 'bg-slate-100 text-slate-600 border-slate-200',
      dotClass: 'bg-slate-400',
      pingClass: null,
      icon: UserX,
      iconColor: 'text-slate-400',
      ariaLabel: 'Volunteer device is offline'
    }
  }[normalizedStatus];

  const IconComp = config.icon;

  return (
    <span
      id={id || `vol-status-${normalizedStatus}`}
      className={`inline-flex items-center gap-1.5 font-bold rounded-full border shadow-2xs transition-all select-none ${config.bgClass} ${sizeClasses}`}
      title={config.ariaLabel}
      role="status"
    >
      <span className="relative flex items-center justify-center">
        {showPulse && config.pingClass && (
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${config.pingClass}`} />
        )}
        <span className={`relative inline-flex rounded-full ${config.dotClass} ${dotSizes}`} />
      </span>
      <span>{config.label}</span>
    </span>
  );
}

/**
 * VolunteerBatteryBadge
 * Maps device battery percentage into a visually intuitive badge with dynamic battery icons, color warnings, and charging status.
 *
 * @param {number|string} batteryPercentage - battery level (0 to 100)
 * @param {boolean} isCharging - whether the device is plugged in / charging
 * @param {'sm'|'md'|'lg'} size - sizing (default: 'sm')
 * @param {boolean} showPercentageText - show percentage text next to icon (default: true)
 * @param {boolean} showMiniBar - show a tiny visual level gauge (default: false)
 * @param {string} id - optional element id
 */
export function VolunteerBatteryBadge({
  batteryPercentage = 100,
  isCharging = false,
  size = 'sm',
  showPercentageText = true,
  showMiniBar = false,
  id = null
}) {
  const numericBattery = Math.min(100, Math.max(0, parseInt(batteryPercentage ?? 100, 10)));
  
  // Categorize level
  const isCritical = numericBattery <= 20;
  const isModerate = numericBattery > 20 && numericBattery <= 50;
  const isHealthy = numericBattery > 50;

  // Sizing
  const sizeClasses = {
    xs: 'px-1.5 py-0.5 text-[10px]',
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs font-semibold',
    lg: 'px-3 py-1.5 text-sm font-bold'
  }[size] || 'px-2 py-0.5 text-xs';

  const iconSizes = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-4 h-4'
  }[size] || 'w-3.5 h-3.5';

  // Battery Icon Selection
  let BatteryIcon = BatteryFull;
  if (isCharging) {
    BatteryIcon = Zap;
  } else if (numericBattery <= 15) {
    BatteryIcon = BatteryWarning;
  } else if (numericBattery <= 35) {
    BatteryIcon = BatteryLow;
  } else if (numericBattery <= 70) {
    BatteryIcon = BatteryMedium;
  } else {
    BatteryIcon = BatteryFull;
  }

  // Theme styling
  let badgeClasses = 'bg-emerald-50 text-emerald-800 border-emerald-200';
  let iconColor = 'text-emerald-600';
  let barColor = 'bg-emerald-500';

  if (isCharging) {
    badgeClasses = 'bg-cyan-50 text-cyan-800 border-cyan-200';
    iconColor = 'text-cyan-600';
    barColor = 'bg-cyan-500';
  } else if (isCritical) {
    badgeClasses = 'bg-rose-50 text-rose-800 border-rose-200 font-bold animate-pulse';
    iconColor = 'text-rose-600';
    barColor = 'bg-rose-500';
  } else if (isModerate) {
    badgeClasses = 'bg-amber-50 text-amber-800 border-amber-200';
    iconColor = 'text-amber-600';
    barColor = 'bg-amber-500';
  }

  return (
    <div
      id={id || `vol-battery-${numericBattery}`}
      className={`inline-flex items-center gap-1.5 font-bold rounded-lg border shadow-2xs select-none transition-all ${badgeClasses} ${sizeClasses}`}
      title={`Device Battery: ${numericBattery}% ${isCharging ? '(Charging)' : isCritical ? '(Low Battery Warning - Charging Needed)' : ''}`}
      role="status"
    >
      <BatteryIcon className={`${iconSizes} ${iconColor} shrink-0`} />

      {showPercentageText && (
        <span className="tabular-nums tracking-tight">
          {numericBattery}%
        </span>
      )}

      {isCharging && (
        <span className="text-[10px] uppercase font-black tracking-wider text-cyan-700 bg-cyan-100/80 px-1 py-0.2 rounded">
          CHG
        </span>
      )}

      {showMiniBar && (
        <div className="w-8 bg-slate-200/80 h-1.5 rounded-full overflow-hidden ml-0.5">
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${numericBattery}%` }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * VolunteerStatusGroup
 * Composite container displaying both online/offline status badge and battery percentage badge side by side.
 */
export function VolunteerStatusGroup({
  status = 'offline',
  isOnline = null,
  batteryPercentage = 85,
  isCharging = false,
  size = 'sm',
  layout = 'horizontal', // 'horizontal' | 'vertical'
  id = null
}) {
  return (
    <div
      id={id || 'vol-status-group'}
      className={`inline-flex ${layout === 'vertical' ? 'flex-col items-start gap-1' : 'flex-wrap items-center gap-1.5'}`}
    >
      <VolunteerStatusBadge status={status} isOnline={isOnline} size={size} />
      <VolunteerBatteryBadge
        batteryPercentage={batteryPercentage}
        isCharging={isCharging}
        size={size}
      />
    </div>
  );
}

/**
 * VolunteerAggregatedKpiBadge
 * Displays quick single metric badge (e.g. distance walked, doors knocked, survey counts)
 */
export function VolunteerAggregatedKpiBadge({
  icon: Icon = Activity,
  label,
  value,
  variant = 'blue',
  id = null
}) {
  const variantStyles = {
    blue: 'bg-blue-50 text-blue-900 border-blue-200',
    emerald: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    purple: 'bg-purple-50 text-purple-900 border-purple-200',
    amber: 'bg-amber-50 text-amber-900 border-amber-200'
  }[variant] || 'bg-slate-50 text-slate-800 border-slate-200';

  return (
    <div
      id={id}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border font-bold text-xs shadow-2xs ${variantStyles}`}
    >
      <Icon className="w-4 h-4 shrink-0 opacity-80" />
      <div className="flex items-baseline gap-1">
        <span className="text-[10px] text-slate-500 uppercase tracking-wider">{label}:</span>
        <span className="text-xs font-black">{value}</span>
      </div>
    </div>
  );
}

export default VolunteerStatusBadge;
