
export default function StatCard({ label, value, icon: Icon, accent = "#087F8C", bg = "#E6FAF8", subtitle = "" }) {
  return (
    <div className="sw-stat-card">
      <div>
        <div className="sw-stat-label">{label}</div>
        <div className="sw-stat-value">{value}</div>
        {subtitle && (
          <div style={{ fontSize: "0.74rem", color: "#5a7276", marginTop: 4 }}>{subtitle}</div>
        )}
      </div>
      <div className="sw-stat-icon" style={{ background: bg, color: accent }}>
        <Icon size={23} />
      </div>
    </div>
  );
}
