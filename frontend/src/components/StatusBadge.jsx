/**
 * RailGuard - StatusBadge Component
 * Displays user geo status visually.
 */

import { CheckCircle, AlertTriangle, Clock } from 'lucide-react';

export default function StatusBadge({ status, size = 'sm' }) {
  const configs = {
    allowed: {
      label: 'Zone Clear',
      icon: CheckCircle,
      className: 'badge-allowed',
    },
    restricted: {
      label: 'Restricted Zone',
      icon: AlertTriangle,
      className: 'badge-restricted',
    },
    unknown: {
      label: 'Unknown',
      icon: Clock,
      className: 'badge-pending',
    },
  };

  const config = configs[status] || configs.unknown;
  const Icon = config.icon;

  return (
    <span className={config.className}>
      <Icon className="w-3.5 h-3.5" />
      {config.label}
    </span>
  );
}
