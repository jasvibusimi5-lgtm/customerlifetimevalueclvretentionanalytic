import { useMemo, useRef } from "react";
import { useData } from "@/contexts/DataContext";
import { cancellationAnalysis, formatCurrency, formatPct } from "@/lib/dataProcessing";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { AlertTriangle, ShieldAlert, Lightbulb } from "lucide-react";
import { ExportButton } from "../ExportButton";
import { exportChartAsPng, exportTableAsCsv } from "@/lib/exportUtils";

const COLORS = ["hsl(220,70%,50%)", "hsl(0,72%,55%)"];

export function RevenueLeakageTab() {
  const { filteredData } = useData();
  const analysis = useMemo(() => cancellationAnalysis(filteredData), [filteredData]);

  const pieRef = useRef<HTMLDivElement>(null);
  const custRef = useRef<HTMLDivElement>(null);
  const plRef = useRef<HTMLDivElement>(null);
  const countryRef = useRef<HTMLDivElement>(null);

  const pieData = [
    { name: "Shipped", value: analysis.shippedRevenue },
    { name: "Cancelled", value: analysis.cancelledRevenue },
  ];

  return (
    <div className="space-y-6">
      {/* Alert Banner */}
      <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
        <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
        <div>
          <p className="font-semibold text-foreground">Revenue Leakage Alert</p>
          <p className="text-sm text-muted-foreground">
            {formatCurrency(analysis.cancelledRevenue)} in cancelled orders detected — representing{" "}
            {formatPct(analysis.cancelledRevenue / (analysis.shippedRevenue + analysis.cancelledRevenue) * 100)} of total revenue.
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="chart-container" ref={pieRef}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Shipped vs Cancelled Revenue</h3>
            <ExportButton type="png" onClick={() => exportChartAsPng(pieRef.current, "shipped-vs-cancelled")} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} innerRadius={50} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}>
                {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container" ref={custRef}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Customers with Most Cancellations</h3>
            <ExportButton type="png" onClick={() => exportChartAsPng(custRef.current, "customers-cancellations")} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={analysis.byCustomer} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
              <XAxis type="number" tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="revenue" fill="hsl(0,72%,55%)" radius={[0, 4, 4, 0]} name="Cancelled Revenue" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="chart-container" ref={plRef}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Cancellation Rate by Product Line</h3>
            <ExportButton type="png" onClick={() => exportChartAsPng(plRef.current, "cancellation-rate-product-line")} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={analysis.byProductLine}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tickFormatter={(v) => `${v.toFixed(0)}%`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatPct(v)} />
              <Bar dataKey="rate" fill="hsl(38,92%,50%)" radius={[4, 4, 0, 0]} name="Cancellation Rate %" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container" ref={countryRef}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Cancelled Revenue by Country</h3>
            <ExportButton type="png" onClick={() => exportChartAsPng(countryRef.current, "cancelled-revenue-country")} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={analysis.byCountry}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, angle: -45 } as any} height={60} textAnchor="end" />
              <YAxis tickFormatter={(v) => formatCurrency(v)} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="revenue" fill="hsl(0,72%,55%)" radius={[4, 4, 0, 0]} name="Cancelled Revenue" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Large Cancelled Orders Table */}
      <div className="chart-container">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Largest Cancelled Orders</h3>
          <ExportButton type="csv" onClick={() => exportTableAsCsv(
            ["Order #", "Customer", "Product", "Line", "Amount", "Date"],
            analysis.largeOrders.map(o => [o.order, o.customer, o.product, o.productLine, o.amount, o.date.toLocaleDateString()]),
            "cancelled-orders"
          )} />
        </div>
        <div className="overflow-auto max-h-[300px]">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b text-muted-foreground">
                <th className="pb-2 text-left font-medium">Order #</th>
                <th className="pb-2 text-left font-medium">Customer</th>
                <th className="pb-2 text-left font-medium">Product</th>
                <th className="pb-2 text-left font-medium">Line</th>
                <th className="pb-2 text-right font-medium">Amount</th>
                <th className="pb-2 text-right font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {analysis.largeOrders.map((o) => (
                <tr key={o.order} className="border-b border-border/50">
                  <td className="py-2 font-mono text-xs">{o.order}</td>
                  <td className="py-2">{o.customer}</td>
                  <td className="py-2 font-mono text-xs">{o.product}</td>
                  <td className="py-2">{o.productLine}</td>
                  <td className="py-2 text-right font-mono text-xs text-destructive">{formatCurrency(o.amount)}</td>
                  <td className="py-2 text-right text-xs">{o.date.toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Insights */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="insight-block">
          <div className="flex items-center gap-2 mb-2">
            <ShieldAlert className="h-4 w-4 text-destructive" />
            <span className="font-semibold text-foreground text-sm">Possible Causes</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>Inventory shortages or product availability issues</li>
            <li>Payment processing failures or fraud detection triggers</li>
            <li>Logistics and shipping delays beyond acceptable thresholds</li>
            <li>Customer-initiated cancellations due to pricing or alternatives</li>
          </ul>
        </div>
        <div className="insight-block">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="h-4 w-4 text-kpi-amber" />
            <span className="font-semibold text-foreground text-sm">Mitigation Strategies</span>
          </div>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>Implement real-time inventory monitoring and alerts</li>
            <li>Optimize payment gateway with retry logic and multiple processors</li>
            <li>Establish SLA-based shipping partner management</li>
            <li>Proactive customer communication and order status updates</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
