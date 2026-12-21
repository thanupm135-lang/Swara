import { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { adminService } from "../../../services/portalServices";

export default function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getReports().then(setReports).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Generating live reports..." />;

  return (
    <div>
      <div className="sw-grid-2">
        <div className="sw-card">
          <h3 className="sw-card-title" style={{ marginBottom: 14 }}>Monthly Trend (Pending vs Resolved)</h3>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={reports?.monthly_stats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2f2f0" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" name="Total" fill="#087F8C" radius={[6, 6, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#FF8A80" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="sw-card">
          <h3 className="sw-card-title" style={{ marginBottom: 14 }}>Language Distribution</h3>
          <div style={{ width: "100%", height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={reports?.language_stats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2f2f0" />
                <XAxis dataKey="language" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" fill="#26A69A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="sw-card" style={{ marginBottom: 20 }}>
        <h3 className="sw-card-title" style={{ marginBottom: 14 }}>Department Resolution Performance</h3>
        <div className="sw-table-wrap">
          <table className="sw-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Total</th>
                <th>Resolved</th>
                <th>In Progress</th>
                <th>Pending</th>
                <th>Escalated</th>
                <th>Resolution Rate</th>
              </tr>
            </thead>
            <tbody>
              {(reports?.department_stats || []).map((row) => (
                <tr key={row.department}>
                  <td><strong>{row.department}</strong></td>
                  <td>{row.total}</td>
                  <td>{row.resolved}</td>
                  <td>{row.in_progress}</td>
                  <td>{row.pending}</td>
                  <td>{row.escalated}</td>
                  <td><strong>{row.resolution_rate}%</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="sw-card">
        <h3 className="sw-card-title" style={{ marginBottom: 14 }}>Category Breakdown</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          {(reports?.category_stats || []).map((c) => (
            <div key={c.category} className="sw-ai-chip">
              <span>{c.category}</span>
              <strong>{c.count} complaints</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
