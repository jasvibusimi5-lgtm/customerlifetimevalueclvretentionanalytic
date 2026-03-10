import { useMemo, useRef } from "react";
import { useData } from "@/contexts/DataContext";
import { computeCLV, formatCurrency } from "@/lib/dataProcessing";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { ExportButton } from "../ExportButton";
import { exportChartAsPng, exportTableAsCsv } from "@/lib/exportUtils";

const SEGMENT_COLORS: Record<string, string> = {
  "High Value": "hsl(220,70%,50%)",
  "Loyal": "hsl(160,60%,45%)",
  "At Risk": "hsl(38,92%,50%)",
  "Low Value": "hsl(0,72%,55%)",
};

export function CustomerAnalyticsTab() {
  const { filteredData } = useData();
  const clvData = useMemo(() => computeCLV(filteredData), [filteredData]);
  const top10 = clvData.slice(0, 10);

  const segDistRef = useRef<HTMLDivElement>(null);
  const segRevRef = useRef<HTMLDivElement>(null);

  const segmentDist = useMemo(() => {
    const map = new Map<string, { count: number; revenue: number }>();
    for (const c of clvData) {
      const cur = map.get(c.segment) || { count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue += c.totalRevenue;
      map.set(c.segment, cur);
    }
    return [...map.entries()].map(([name, v]) => ({ name, ...v }));
  }, [clvData]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="chart-container" ref={segDistRef}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Customer Segment Distribution</h3>
            <ExportButton type="png" onClick={() => exportChartAsPng(segDistRef.current, "segment-distribution")} />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={segmentDist} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {segmentDist.map((s) => <Cell key={s.name} fill={SEGMENT_COLORS[s.name] || "hsl(220,15%,70%)"} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container" ref={segRevRef}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Revenue by Segment</h3>
            <ExportButton type="png" onClick={() => exportChartAsPng(segRevRef.current, "revenue-by-segment")} />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={segmentDist}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="revenue" radius={[4, 4, 0, 0]}>
                {segmentDist.map((s) => <Cell key={s.name} fill={SEGMENT_COLORS[s.name] || "hsl(220,15%,70%)"} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top CLV Table */}
      <div className="chart-container">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Top 10 Customers by CLV</h3>
          <ExportButton type="csv" onClick={() => exportTableAsCsv(
            ["Customer", "Total Revenue", "Orders", "AOV", "Lifespan (days)", "CLV", "Segment"],
            top10.map(c => [c.name, c.totalRevenue, c.orders, c.aov, Math.round(c.lifespanDays), c.clv, c.segment]),
            "top-10-clv"
          )} />
        </div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="pb-2 text-left font-medium">Customer</th>
                <th className="pb-2 text-right font-medium">Total Revenue</th>
                <th className="pb-2 text-right font-medium">Orders</th>
                <th className="pb-2 text-right font-medium">AOV</th>
                <th className="pb-2 text-right font-medium">Lifespan (days)</th>
                <th className="pb-2 text-right font-medium">CLV</th>
                <th className="pb-2 text-left font-medium">Segment</th>
              </tr>
            </thead>
            <tbody>
              {top10.map((c) => (
                <tr key={c.name} className="border-b border-border/50">
                  <td className="py-2 font-medium">{c.name}</td>
                  <td className="py-2 text-right font-mono text-xs">{formatCurrency(c.totalRevenue)}</td>
                  <td className="py-2 text-right">{c.orders}</td>
                  <td className="py-2 text-right font-mono text-xs">{formatCurrency(c.aov)}</td>
                  <td className="py-2 text-right">{Math.round(c.lifespanDays)}</td>
                  <td className="py-2 text-right font-mono text-xs font-semibold">{formatCurrency(c.clv)}</td>
                  <td className="py-2">
                    <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium" style={{ backgroundColor: SEGMENT_COLORS[c.segment] + "20", color: SEGMENT_COLORS[c.segment] }}>
                      {c.segment}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* All Segments Table */}
      <div className="chart-container">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">All Customer Segments</h3>
          <ExportButton type="csv" onClick={() => exportTableAsCsv(
            ["Customer", "Revenue", "Orders", "CLV", "Segment"],
            clvData.map(c => [c.name, c.totalRevenue, c.orders, c.clv, c.segment]),
            "all-customer-segments"
          )} />
        </div>
        <div className="overflow-auto max-h-[400px]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b text-muted-foreground">
                <th className="pb-2 text-left font-medium">Customer</th>
                <th className="pb-2 text-right font-medium">Revenue</th>
                <th className="pb-2 text-right font-medium">Orders</th>
                <th className="pb-2 text-right font-medium">CLV</th>
                <th className="pb-2 text-left font-medium">Segment</th>
              </tr>
            </thead>
            <tbody>
              {clvData.slice(0, 50).map((c) => (
                <tr key={c.name} className="border-b border-border/50">
                  <td className="py-1.5">{c.name}</td>
                  <td className="py-1.5 text-right font-mono text-xs">{formatCurrency(c.totalRevenue)}</td>
                  <td className="py-1.5 text-right">{c.orders}</td>
                  <td className="py-1.5 text-right font-mono text-xs">{formatCurrency(c.clv)}</td>
                  <td className="py-1.5">
                    <span className="inline-block rounded-full px-2 py-0.5 text-xs font-medium" style={{ backgroundColor: SEGMENT_COLORS[c.segment] + "20", color: SEGMENT_COLORS[c.segment] }}>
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
