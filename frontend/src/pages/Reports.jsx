import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts';
import { Download, TrendingUp, DollarSign, Package, Receipt } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import { reportApi } from '../services/reportApi.js';
import { money } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16'];

export default function Reports() {
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';

  const today = new Date();
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [from, setFrom] = useState(startOfMonth.toISOString().slice(0, 10));
  const [to, setTo] = useState(today.toISOString().slice(0, 10));

  const params = { from, to };

  const { data: summary } = useQuery({ queryKey: ['report-summary', params], queryFn: () => reportApi.summary(params) });
  const { data: daily } = useQuery({ queryKey: ['report-daily', params], queryFn: () => reportApi.dailyChart(params) });
  const { data: categories } = useQuery({ queryKey: ['report-cat', params], queryFn: () => reportApi.byCategory(params) });
  const { data: topProducts } = useQuery({ queryKey: ['report-top', params], queryFn: () => reportApi.topProducts(params) });
  const { data: payments } = useQuery({ queryKey: ['report-pay', params], queryFn: () => reportApi.payments(params) });
  const { data: valuation } = useQuery({ queryKey: ['report-val', params], queryFn: () => reportApi.inventoryValuation() });
  const { data: cashiers } = useQuery({ queryKey: ['report-cashier', params], queryFn: () => reportApi.byCashier(params) });

  const s = summary?.data || {};
  const v = valuation?.data || {};
  const dailyData = daily?.data || [];
  const catData = categories?.data || [];
  const topData = topProducts?.data || [];
  const payData = payments?.data || [];
  const cashierData = cashiers?.data || [];

  const exportCSV = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Revenue', s.revenue],
      ['Sales Count', s.salesCount],
      ['Tax', s.tax],
      ['Discount', s.discount],
      ['Expenses', s.expenses],
      ['Gross Profit', s.grossProfit],
      ['Net Profit', s.netProfit],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${from}-to-${to}.csv`;
    a.click();
  };

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Comprehensive business performance"
        action={
          <Button variant="outline" onClick={exportCSV}>
            <Download className="h-4 w-4 mr-2" /> Export CSV
          </Button>
        }
      />

      {/* Date filter */}
      <Card>
        <CardBody>
          <div className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1 max-w-xs">
              <label className="text-xs text-muted-foreground mb-1 block">From</label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="flex-1 max-w-xs">
              <label className="text-xs text-muted-foreground mb-1 block">To</label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <SummaryCard label="Revenue" value={money(s.revenue || 0, currency)} icon={DollarSign} accent="primary" />
        <SummaryCard label="Gross Profit" value={money(s.grossProfit || 0, currency)} icon={TrendingUp} accent="success" />
        <SummaryCard label="Net Profit" value={money(s.netProfit || 0, currency)} icon={TrendingUp} accent={s.netProfit > 0 ? 'success' : 'danger'} />
        <SummaryCard label="Sales" value={s.salesCount || 0} icon={Receipt} accent="info" />
      </div>

      {/* Daily chart */}
      <Card>
        <CardBody>
          <h3 className="font-bold mb-4">Daily Sales Trend</h3>
          {dailyData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No data for this period</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="date" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={(v) => money(v, currency)} />
                <Line type="monotone" dataKey="amount" stroke="#3B82F6" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>

      {/* Category + Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardBody>
            <h3 className="font-bold mb-4">Sales by Category</h3>
            {catData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={catData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {catData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => money(v, currency)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="font-bold mb-4">Payment Methods</h3>
            {payData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No data</p>
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={payData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="method" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(v) => money(v, currency)} />
                  <Bar dataKey="amount" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Top Products + Inventory valuation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardBody>
            <h3 className="font-bold mb-4">Top 10 Products</h3>
            {topData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No data</p>
            ) : (
              <div className="space-y-2">
                {topData.map((p, i) => (
                  <div key={i} className="flex justify-between text-sm p-2 hover:bg-muted/30 rounded">
                    <span className="truncate"><b>{i + 1}.</b> {p.name}</span>
                    <span className="text-muted-foreground whitespace-nowrap ml-2">
                      {p.quantity} sold • {money(p.revenue, currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="font-bold mb-4">Inventory Valuation</h3>
            <div className="space-y-3 text-sm">
              <Row label="Products" value={v.productCount || 0} />
              <Row label="Total Items" value={v.totalItems || 0} />
              <Row label="Cost Value" value={money(v.costValue || 0, currency)} />
              <Row label="Retail Value" value={money(v.retailValue || 0, currency)} />
              <Row label="Potential Profit" value={money(v.potentialProfit || 0, currency)} bold />
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Cashier performance */}
      <Card>
        <CardBody>
          <h3 className="font-bold mb-4">Sales by Cashier</h3>
          {cashierData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No data</p>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={cashierData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="cashier" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip formatter={(v) => money(v, currency)} />
                <Bar dataKey="total" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function SummaryCard({ label, value, icon: Icon, accent }) {
  const accents = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-green-100 text-green-700',
    danger: 'bg-red-100 text-red-700',
    info: 'bg-blue-100 text-blue-700',
  };
  return (
    <div className="p-4 rounded-xl border bg-card">
      <div className={`rounded-lg p-2 w-fit ${accents[accent]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-xs text-muted-foreground mt-3">{label}</p>
      <p className="text-xl font-bold mt-1 truncate">{value}</p>
    </div>
  );
}

function Row({ label, value, bold }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={bold ? 'font-bold' : 'font-medium'}>{value}</span>
    </div>
  );
}