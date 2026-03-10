import { useMemo, useRef } from "react";
import { useData } from "@/contexts/DataContext";
import {
  monthlyRevenue,
  profitByProductLine,
  revenueByCountry,
  revenueByDealSize,
  topProducts,
  topCustomersByRevenue,
  formatCurrency,
} from "@/lib/dataProcessing";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { ExportButton } from "../ExportButton";
import { exportChartAsPng, exportTableAsCsv } from "@/lib/exportUtils";

const COLORS = [
  "hsl(220,70%,50%)", "hsl(160,60%,45%)", "hsl(38,92%,50%)",
  "hsl(280,60%,55%)", "hsl(0,72%,55%)", "hsl(190,70%,45%)",
];

const currencyFormatter = (v: number) => formatCurrency(v);

export function SalesAnalyticsTab() {
  const { filteredData } = useData();
  const monthly = useMemo(() => monthlyRevenue(filteredData), [filteredData]);
  const byPL = useMemo(() => profitByProductLine(filteredData), [filteredData]);
  const byCountry = useMemo(() => revenueByCountry(filteredData), [filteredData]);
  const byDeal = useMemo(() => revenueByDealSize(filteredData), [filteredData]);
  const products = useMemo(() => topProducts(filteredData), [filteredData]);
  const customers = useMemo(() => topCustomersByRevenue(filteredData), [filteredData]);

  const trendRef = useRef<HTMLDivElement>(null);
  const plRef = useRef<HTMLDivElement>(null);
  const countryRef = useRef<HTMLDivElement>(null);
  const dealRef = useRef<HTMLDivElement>(null);

  return (
    <div className="space-y-6">
      {/* Monthly Revenue Trend */}
      <div className="chart-container" ref={trendRef}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Monthly Revenue Trend</h3>
          <ExportButton type="png" onClick={() => exportChartAsPng(trendRef.current, "monthly-revenue-trend")} />
        </div>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={currencyFormatter} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} />
            <Line type="monotone" dataKey="revenue" stroke="hsl(220,70%,50%)" strokeWidth={2} dot={{ r: 3 }} name="Revenue" />
            <Line type="monotone" dataKey="profit" stroke="hsl(160,60%,45%)" strokeWidth={2} dot={{ r: 3 }} name="Profit" />
            <Legend />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Profit by Product Line */}
        <div className="chart-container" ref={plRef}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Revenue & Profit by Product Line</h3>
            <ExportButton type="png" onClick={() => exportChartAsPng(plRef.current, "revenue-profit-product-line")} />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byPL} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
              <XAxis type="number" tickFormatter={currencyFormatter} tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="revenue" fill="hsl(220,70%,50%)" name="Revenue" radius={[0, 4, 4, 0]} />
              <Bar dataKey="profit" fill="hsl(160,60%,45%)" name="Profit" radius={[0, 4, 4, 0]} />
              <Legend />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Revenue by Country */}
        <div className="chart-container" ref={countryRef}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Top Countries by Revenue</h3>
            <ExportButton type="png" onClick={() => exportChartAsPng(countryRef.current, "top-countries-revenue")} />
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={byCountry}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220,15%,90%)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, angle: -45 } as any} height={60} textAnchor="end" />
              <YAxis tickFormatter={currencyFormatter} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="revenue" fill="hsl(220,70%,50%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Revenue by Deal Size */}
        <div className="chart-container" ref={dealRef}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Revenue by Deal Size</h3>
            <ExportButton type="png" onClick={() => exportChartAsPng(dealRef.current, "revenue-deal-size")} />
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={byDeal} dataKey="revenue" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {byDeal.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Top Customers */}
        <div className="chart-container">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Top 10 Customers by Revenue</h3>
            <ExportButton type="csv" onClick={() => exportTableAsCsv(
              ["Customer", "Revenue", "Orders"],
              customers.map(c => [c.name, c.revenue, c.orders]),
              "top-customers-revenue"
            )} />
          </div>
          <div className="overflow-auto max-h-[260px]">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b text-muted-foreground">
                  <th className="pb-2 text-left font-medium">Customer</th>
                  <th className="pb-2 text-right font-medium">Revenue</th>
                  <th className="pb-2 text-right font-medium">Orders</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.name} className="border-b border-border/50">
                    <td className="py-2 font-medium">{c.name}</td>
                    <td className="py-2 text-right font-mono text-xs">{formatCurrency(c.revenue)}</td>
                    <td className="py-2 text-right">{c.orders}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Top Products */}
      <div className="chart-container">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title">Top 10 Products by Revenue</h3>
          <ExportButton type="csv" onClick={() => exportTableAsCsv(
            ["Rank", "Product Code", "Product Line", "Revenue", "Qty Sold"],
            products.map(p => [p.rank, p.code, p.productLine, p.revenue, p.qty]),
            "top-products-revenue"
          )} />
        </div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="pb-2 text-left font-medium">Rank</th>
                <th className="pb-2 text-left font-medium">Product Code</th>
                <th className="pb-2 text-left font-medium">Product Line</th>
                <th className="pb-2 text-right font-medium">Revenue</th>
                <th className="pb-2 text-right font-medium">Qty Sold</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.code} className="border-b border-border/50">
                  <td className="py-2">{p.rank}</td>
                  <td className="py-2 font-mono text-xs">{p.code}</td>
                  <td className="py-2">{p.productLine}</td>
                  <td className="py-2 text-right font-mono text-xs">{formatCurrency(p.revenue)}</td>
                  <td className="py-2 text-right">{p.qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
