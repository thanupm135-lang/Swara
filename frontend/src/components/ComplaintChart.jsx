import { BarChart3 } from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend,
  BarChart, Bar, LineChart, Line, CartesianGrid, XAxis, YAxis,
} from "recharts";
import EmptyState from "./EmptyState";

const colors = ["#087F8C", "#FF8A80", "#54B9B3", "#104E54", "#9DE2D5", "#64748B", "#C65F58"];

export default function ComplaintChart({ title, subtitle, data = [], type = "trend" }) {
  const key = type === "trend" ? "count" : "value";
  const hasData = data.some((item) => item[key] > 0);
  const axes = <>
    <CartesianGrid strokeDasharray="3 3" stroke="#d4ece9" />
    <XAxis dataKey={type === "trend" ? "month" : "name"} tick={{ fontSize: 11 }} />
    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
    <Tooltip />
  </>;
  return (
    <section className="sw-card sw-chart-card">
      <div className="sw-card-header">
        <div><h3 className="sw-card-title">{title}</h3><p className="sw-card-sub">{subtitle}</p></div>
      </div>
      {!hasData ? (
        <div className="sw-chart-empty"><EmptyState icon={BarChart3} title="No complaint data available yet"
          description="Charts will appear when complaints are submitted" /></div>
      ) : (
        <div className="sw-chart-area"><ResponsiveContainer>
          {type === "doughnut" ? (
            <PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="53%" outerRadius="78%" paddingAngle={2}>
              {data.map((entry, index) => <Cell key={entry.name} fill={entry.color || colors[index % colors.length]} />)}
            </Pie><Tooltip /><Legend /></PieChart>
          ) : type === "bar" ? (
            <BarChart data={data}>{axes}<Bar dataKey="value" name="Complaints" fill={colors[0]} radius={[6, 6, 0, 0]} /></BarChart>
          ) : (
            <LineChart data={data}>{axes}<Line dataKey="count" name="Complaints" stroke={colors[0]} strokeWidth={3} /></LineChart>
          )}
        </ResponsiveContainer></div>
      )}
    </section>
  );
}
