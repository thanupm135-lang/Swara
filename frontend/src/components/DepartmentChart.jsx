import { useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import { ArrowLeft } from "lucide-react";
import { BarChart3 } from "lucide-react";
import EmptyState from "./EmptyState";

export function OverviewDoughnutChart({ data = [] }) {
  const active = data.filter((d) => d.value > 0);
  const displayData = active;

  return (
    <div className="sw-card">
      <div className="sw-card-header">
        <div>
          <h3 className="sw-card-title">Complaint Overview</h3>
          <p className="sw-card-sub">Status distribution across SVCE campus</p>
        </div>
      </div>
      {!active.length ? <ChartEmpty /> : <div style={{ width: "100%", height: 280 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={displayData}
              dataKey="value"
              nameKey="name"
              innerRadius={68}
              outerRadius={100}
              paddingAngle={3}
            >
              {displayData.map((entry, idx) => (
                <Cell key={`cell-${idx}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>}
    </div>
  );
}

export function DepartmentDrilldownChart({ primary = [], academicBreakdown = [] }) {
  const [showAcademic, setShowAcademic] = useState(false);

  const chartData = showAcademic ? academicBreakdown : primary;

  const handleBarClick = (entry) => {
    if (!showAcademic && entry?.code === "OTHERS") {
      setShowAcademic(true);
    }
  };

  return (
    <div className="sw-card">
      <div className="sw-card-header">
        <div>
          <h3 className="sw-card-title">
            {showAcademic ? "Academic Department Breakdown" : "Department-wise Complaints"}
          </h3>
          <p className="sw-card-sub">
            {showAcademic
              ? "CSE, ISE, ECE, Mechanical & Civil breakdown"
              : "Click the 'Others' bar to view academic department breakdown"}
          </p>
        </div>
        {showAcademic && (
          <button
            type="button"
            className="sw-btn sw-btn-ghost sw-btn-sm"
            onClick={() => setShowAcademic(false)}
          >
            <ArrowLeft size={14} /> Back to Overview
          </button>
        )}
      </div>

      {!chartData.some((entry) => entry.count > 0) ? <ChartEmpty /> : <div style={{ width: "100%", height: 280 }}>
        <ResponsiveContainer>
          <BarChart data={chartData} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2f2f0" />
            <XAxis dataKey="name" tick={{ fill: "#104e54", fontSize: 12, fontWeight: 600 }} />
            <YAxis allowDecimals={false} tick={{ fill: "#5a7276", fontSize: 12 }} />
            <Tooltip />
            <Bar
              dataKey="count"
              name="Complaints"
              radius={[8, 8, 0, 0]}
              cursor={showAcademic ? "default" : "pointer"}
              onClick={(barData) => handleBarClick(barData)}
            >
              {chartData.map((entry, idx) => (
                <Cell
                  key={`bar-${idx}`}
                  fill={entry.code === "OTHERS" ? "#FF8A80" : idx % 2 === 0 ? "#087F8C" : "#26A69A"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>}
    </div>
  );
}

function ChartEmpty() {
  return <div className="sw-chart-empty"><EmptyState icon={BarChart3} title="No complaint data available yet"
    description="Charts will appear when complaints are submitted" /></div>;
}
