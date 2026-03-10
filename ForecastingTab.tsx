import { useMemo, useRef } from "react";
import { useData } from "@/contexts/DataContext";
import { forecastRevenue, formatCurrency } from "@/lib/dataProcessing";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from "recharts";
import { TrendingUp, Info } from "lucide-react";
import { ExportButton } from "../ExportButton";
import { exportChartAsPng, exportTableAsCsv } from "@/lib/exportUtils";

export function ForecastingTab() {
  const { filteredData } = useData();
  const { historical, forecast } = useMemo(() => forecastRevenue(filteredData, 6), [filteredData]);

  const chartRef = useRef<HTMLDivElement>(null);

  const chartData = [
    ...historical.map((m) => ({ month: m.month, actual: m.revenue, forecast: null as number | null })),
    ...forecast.map((f) => ({ month: f.month, actual: null as number | null, forecast: f.revenue })),
  ];

  if (historical.length > 0 && forecast.length > 0) {
    const lastIdx = historical.length - 1;
    chartData[lastIdx].forecast = chartData[lastIdx].actual;
  }

  const totalForecast = forecast.reduce((s, f) => s + f.revenue, 0);
  const avgMonthly = forecast.length > 0 ? totalForecast / forecast.length : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="kpi-card">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span className="stat-label">Forecasted Revenue (6mo)</span>
          </div>
          <div className="stat-value text-primary">{formatCurrency(totalForecast)}</div>
        </div>
        <div className="kpi-card">
          <span className="stat-label">Avg Monthly Forecast</span>
          <div className="stat-value text-foreground mt-1">{formatCurrency(avgMonthly)}</div>
        </div>
        <div className="kpi-card">
          <span className="stat-label">Historical Months</span>
          <div className="stat-value text-foreground mt-1">{historical.length}</div>
        </div>
      </div>

      <div className="chart-container" ref={chartRef}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Historical vs Forecasted Revenue</h3>
          <ExportButton type="png" onClick={() => exportChartAsPng(chartRef.current, "historical-vs-forecast")} />
        </div>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
            <XAxis dataKey="month" tick={{ fontSize: 10, angle: -45 } as any} height={60} textAnchor="end" />
            <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} />
            {historical.length > 0 && (
              <ReferenceLine
                x={historical[historical.length - 1].month}
                stroke="hsl(220,15%,70%)"
                strokeDasharray="5 5"
                label={{ value: "Forecast Start", position: "top", fontSize: 10 }}
              />
            )}
            <Line type="monotone" dataKey="actual" stroke="hsl(220,70%,50%)" strokeWidth={2} dot={{ r: 3 }} name="Actual Revenue" connectNulls={false} />
            <Line type="monotone" dataKey="forecast" stroke="hsl(160,60%,45%)" strokeWidth={2} strokeDasharray="8 4" dot={{ r: 3 }} name="Forecasted Revenue" connectNulls={false} />
            <Legend />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-container">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Forecast Breakdown</h3>
          <ExportButton type="csv" onClick={() => exportTableAsCsv(
            ["Month", "Forecasted Revenue", "Method"],
            forecast.map(f => [f.month, f.revenue, f.method]),
            "forecast-breakdown"
          )} />
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="pb-2 text-left font-medium">Month</th>
              <th className="pb-2 text-right font-medium">Forecasted Revenue</th>
              <th className="pb-2 text-left font-medium">Method</th>
            </tr>
          </thead>
          <tbody>
            {forecast.map((f) => (
              <tr key={f.month} className="border-b border-border/50">
                <td className="py-2 font-mono">{f.month}</td>
                <td className="py-2 text-right font-mono text-xs font-semibold">{formatCurrency(f.revenue)}</td>
                <td className="py-2 text-muted-foreground">{f.method}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="insight-block">
        <div className="flex items-center gap-2 mb-2">
          <Info className="h-4 w-4 text-primary" />
          <span className="font-semibold text-foreground text-sm">How Forecasting Helps</span>
        </div>
        <p className="text-xs leading-relaxed">
          Revenue forecasting uses historical data patterns to predict future revenue using linear regression. 
          This enables better planning for <strong>inventory management</strong>, <strong>marketing spend allocation</strong>, 
          <strong>staffing decisions</strong>, and <strong>cash flow projections</strong>. The forecast assumes 
          continuation of current trends and should be combined with market context for decision-making.
        </p>
      </div>
    </div>
  );
}
