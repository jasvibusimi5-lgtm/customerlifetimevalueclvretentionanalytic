import { useMemo } from "react";
import { useData } from "@/contexts/DataContext";
import { computeKPIs, formatCurrency } from "@/lib/dataProcessing";
import { KPICards } from "../KPICards";

export function OverviewTab() {
  const { overview, filteredData } = useData();
  const kpis = useMemo(() => computeKPIs(filteredData), [filteredData]);

  if (!overview) return null;

  return (
    <div className="space-y-6">
      <KPICards />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="chart-container">
          <h3 className="section-title mb-3">Dataset Overview</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Total Rows</span><span className="font-medium">{overview.rows.toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Countries</span><span className="font-medium">{overview.countries.length}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Product Lines</span><span className="font-medium">{overview.productLines.length}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Date Range</span><span className="font-medium text-xs">{overview.dateRange.min.toLocaleDateString()} — {overview.dateRange.max.toLocaleDateString()}</span></div>
          </div>
        </div>

        <div className="chart-container">
          <h3 className="section-title mb-3">Order Status Distribution</h3>
          <div className="space-y-2">
            {Object.entries(overview.statusCounts).sort(([,a],[,b]) => b - a).map(([status, count]) => (
              <div key={status} className="flex items-center gap-2">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">{status}</span>
                    <span className="font-medium">{count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${(count / overview.rows) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="chart-container">
          <h3 className="section-title mb-3">Key Metrics Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Total Orders</span><span className="font-medium">{kpis.totalOrders.toLocaleString()}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Avg Order Value</span><span className="font-medium">{formatCurrency(kpis.avgOrderValue)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Gross Revenue</span><span className="font-medium">{formatCurrency(kpis.totalRevenue)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Total Profit</span><span className="font-medium">{formatCurrency(kpis.totalProfit)}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
