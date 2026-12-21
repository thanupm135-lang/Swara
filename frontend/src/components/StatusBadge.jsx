
export function StatusBadge({ status }) {
  const s = (status || "SUBMITTED").toUpperCase();
  const key = s.toLowerCase();
  return <span className={`sw-badge sw-badge-${key}`}>{s.replace(/_/g, " ")}</span>;
}

export function UrgencyBadge({ urgency }) {
  const u = (urgency || "MEDIUM").toUpperCase();
  return <span className={`sw-badge sw-badge-${u.toLowerCase()}`}>{u}</span>;
}

export function AccountStatusBadge({ status }) {
  const s = (status || "ACTIVE").toUpperCase();
  return <span className={`sw-badge sw-badge-${s.toLowerCase()}`}>{s}</span>;
}
