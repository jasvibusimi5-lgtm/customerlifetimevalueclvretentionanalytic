import { useMemo, useRef } from "react";
import { useData } from "@/contexts/DataContext";
import { computeRFM, computeCohortRetention, formatCurrency, formatPct } from "@/lib/dataProcessing";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { AlertTriangle } from "lucide-react";
import { ExportButton } from "../ExportButton";
import { exportChartAsPng, exportTableAsCsv } from "@/lib/exportUtils";

const CHURN_COLORS: Record<string, string> = {
  "Loyal": "hsl(160,60%,45%)",
  "Active": "hsl(220,70%,50%)",
  "At Risk": "hsl(38,92%,50%)",
  "High Churn Risk": "hsl(0,72%,55%)",
};

export function RetentionChurnTab() {
  const { filteredData } = useData();
  const rfm = useMemo(() => computeRFM(filteredData), [filteredData]);
  const cohorts = useMemo(() => computeCohortRetention(filteredData), [filteredData]);

  const churnRef = useRef<HTMLDivElement>(null);

  const segmentDist = useMemo(() => {
    const map = new Map<string, { count: number; revenue: number }>();
    for (const c of rfm) {
      const cur = map.get(c.segment) || { count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue += c.monetary;
      map.set(c.segment, cur);
    }
    return [...map.entries()].map(([name, v]) => ({ name, ...v }));
  }, [rfm]);

  const revenueAtRisk = rfm.reduce((s, c) => s + c.revenueAtRisk, 0);

  const avgRetention30 = cohorts.length > 0
    ? cohorts.filter(c => c.periods.length > 1).reduce((s, c) => s + (c.periods[1] || 0), 0) / Math.max(1, cohorts.filter(c => c.periods.length > 1).length)
    : 0;
  const avgRetention90 = cohorts.length > 0
    ? cohorts.filter(c => c.periods.length > 3).reduce((s, c) => s + (c.periods[3] || 0), 0) / Math.max(1, cohorts.filter(c => c.periods.length > 3).length)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-lg border border-kpi-amber/30 bg-kpi-amber/5 p-4">
        <AlertTriangle className="h-5 w-5 text-kpi-amber mt-0.5" />
        <div>
          <p className="font-semibold text-foreground">Revenue at Risk: {formatCurrency(revenueAtRisk)}</p>
          <p className="text-sm text-muted-foreground">
            Total revenue from customers classified as "At Risk" or "High Churn Risk" based on RFM analysis.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="kpi-card">
          <span className="stat-label">Avg 30-Day Retention</span>
          <div className="stat-value text-primary mt-1">{formatPct(avgRetention30)}</div>
        </div>
        <div className="kpi-card">
          <span className="stat-label">Avg 90-Day Retention</span>
          <div className="stat-value text-primary mt-1">{formatPct(avgRetention90)}</div>
        </div>
      </div>

      <div className="chart-container" ref={churnRef}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Churn Risk Distribution</h3>
          <ExportButton type="png" onClick={() => exportChartAsPng(churnRef.current, "churn-risk-distribution")} />
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={segmentDist}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="count" radius={[4, 4, 0, 0]} name="Customers">
              {segmentDist.map((s) => <Cell key={s.name} fill={CHURN_COLORS[s.name] || "#ccc"} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Cohort Retention Heatmap */}
      <div className="chart-container">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Cohort Retention Heatmap</h3>
          <ExportButton type="csv" onClick={() => exportTableAsCsv(
            ["Cohort", "Customers", ...Array.from({ length: 12 }, (_, i) => `M${i}`)],
            cohorts.slice(0, 20).map(c => [c.cohort, c.totalCustomers, ...Array.from({ length: 12 }, (_, i) => c.periods[i] !== undefined ? `${c.periods[i].toFixed(0)}%` : "-")]),
            "cohort-retention"
          )} />
        </div>
        <div className="overflow-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="pb-2 text-left font-medium">Cohort</th>
                <th className="pb-2 text-right font-medium">Customers</th>
                {Array.from({ length: 12 }, (_, i) => (
                  <th key={i} className="pb-2 text-center font-medium">M{i}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {cohorts.slice(0, 20).map((c) => (
                <tr key={c.cohort} className="border-b border-border/30">
                  <td className="py-1.5 font-mono font-medium">{c.cohort}</td>
                  <td className="py-1.5 text-right">{c.totalCustomers}</td>
                  {Array.from({ length: 12 }, (_, i) => {
                    const val = c.periods[i];
                    if (val === undefined) return <td key={i} className="py-1.5 text-center">-</td>;
                    const intensity = val / 100;
                    return (
                      <td
                        key={i}
                        className="py-1.5 text-center font-mono"
                        style={{
                          backgroundColor: `hsla(220, 70%, 50%, ${intensity * 0.6 + 0.05})`,
                          color: intensity > 0.4 ? "white" : "inherit",
                        }}
                      >
                        {val.toFixed(0)}%
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* RFM Table */}
      <div className="chart-container">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Customer RFM Analysis</h3>
          <ExportButton type="csv" onClick={() => exportTableAsCsv(
            ["Customer", "Recency (days)", "Frequency", "Monetary", "Segment"],
            rfm.map(c => [c.name, c.recency, c.frequency, c.monetary, c.segment]),
            "rfm-analysis"
          )} />
        </div>
        <div className="overflow-auto max-h-[400px]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b text-muted-foreground">
                <th className="pb-2 text-left font-medium">Customer</th>
                <th className="pb-2 text-right font-medium">Recency (days)</th>
                <th className="pb-2 text-right font-medium">Frequency</th>
                <th className="pb-2 text-right font-medium">Monetary</th>
                <th className="pb-2 text-left font-medium">Segment</th>
              </tr>
            </thead>
            <tbody>
              {rfm.slice(0, 30).map((c) => (
                <tr key={c.name} className="border-b border-border/50">
                  <td className="py-1.5">{c.name}</td>
                  <td className="py-1.5 text-right">{c.recency}</td>
                  <td className="py-1.5 text-right">{c.frequency}</td>
                  <td className="py-1.5 text-right font-mono text-xs">{formatCurrency(c.monetary)}</td>
                  <td className="py-1.5">
                    <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium" style={{ backgroundColor: CHURN_COLORS[c.segment] + "20", color: CHURN_COLORS[c.segment] }}>
                      {c.segment}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
