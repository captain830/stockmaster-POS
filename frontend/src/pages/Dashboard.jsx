import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ShoppingCart, Package, Users, Truck, AlertTriangle,
  TrendingUp, TrendingDown, DollarSign, ArrowRight
} from 'lucide-react';
import { useAuthStore } from '../store/authStore.js';
import { dashboardApi } from '../services/dashboardApi.js';
import { money, dateTime } from '../utils/format.js';
import Badge from '../components/ui/Badge.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';

function StatCard({ label, value, icon: Icon, trend, accent = 'primary', subtitle }) {
  const accents = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
    warning: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300',
    danger: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
    info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  };
  return (
    <div className="p-4 sm:p-5 rounded-xl border bg-card shadow-sm">
      <div className="flex items-start justify-between">
        <div className={`rounded-lg p-2 ${accents[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
        {trend !== undefined && trend !== null && (
          <div className={`flex items-center gap-1 text-xs font-medium ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {Math.abs(trend).toFixed(1)}%
          </div>
        )}
      </div>
      <p className="text-xs sm:text-sm text-muted-foreground mt-3 font-medium">{label}</p>
      <p className="text-xl sm:text-2xl font-bold mt-1 truncate">{value}</p>
      {subtitle && <p className="text-[11px] sm:text-xs text-muted-foreground mt-1 truncate">{subtitle}</p>}
    </div>
  );
}

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: dashboardApi.stats,
    refetchInterval: 30000,
  });

  const s = data || {
    sales: { today: 0, todayCount: 0, week: 0, month: 0 },
    counts: { products: 0, customers: 0, suppliers: 0, lowStock: 0, outOfStock: 0 },
    recentSales: [],
    lowStockProducts: [],
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            Welcome, {user?.fullName?.split(' ')[0] || 'there'} 
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {user?.business?.name} • {user?.role}
          </p>
        </div>
        <Link
          to="/pos"
          className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 text-sm font-semibold transition shadow-sm w-full sm:w-auto"
        >
          <ShoppingCart className="h-4 w-4" />
          Open POS
        </Link>
      </div>

      {/* Sales Stats */}
      <div>
        <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Sales Overview</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard label="Today's Sales" value={money(s.sales.today, currency)} subtitle={`${s.sales.todayCount} txns`} icon={DollarSign} accent="primary" />
          <StatCard label="This Week" value={money(s.sales.week, currency)} icon={TrendingUp} accent="success" />
          <StatCard label="This Month" value={money(s.sales.month, currency)} icon={TrendingUp} accent="info" />
          <StatCard label="Low Stock" value={s.counts.lowStock} subtitle={`${s.counts.outOfStock} out`} icon={AlertTriangle} accent={s.counts.lowStock > 0 ? 'warning' : 'success'} />
        </div>
      </div>

      {/* System Overview */}
      <div>
        <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">Inventory Overview</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Link to="/products"><StatCard label="Products" value={s.counts.products} icon={Package} accent="info" /></Link>
          <Link to="/customers"><StatCard label="Customers" value={s.counts.customers} icon={Users} accent="primary" /></Link>
          <Link to="/suppliers"><StatCard label="Suppliers" value={s.counts.suppliers} icon={Truck} accent="success" /></Link>
          <Link to="/inventory"><StatCard label="Out of Stock" value={s.counts.outOfStock} icon={AlertTriangle} accent={s.counts.outOfStock > 0 ? 'danger' : 'success'} /></Link>
        </div>
      </div>

      {/* Two Column Layout for Recent Sales and Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Recent Sales */}
        <div className="rounded-xl border bg-card shadow-sm flex flex-col">
          <div className="flex items-center justify-between p-4 sm:p-5 border-b">
            <h2 className="font-bold">Recent Sales</h2>
            <Link to="/sales" className="text-xs font-medium text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="p-2 flex-1 overflow-y-auto max-h-[300px]">
            {isLoading ? (
              <p className="p-4 text-sm text-muted-foreground text-center">Loading…</p>
            ) : s.recentSales.length === 0 ? (
              <EmptyState icon={ShoppingCart} title="No sales yet" description="Start selling from the POS terminal" />
            ) : (
              <ul className="divide-y">
                {s.recentSales.map((sale) => (
                  <li key={sale.id} className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-lg transition-colors">
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-semibold truncate">{sale.receiptNumber}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {sale.user?.fullName} • {dateTime(sale.createdAt)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold">{money(sale.totalAmount, currency)}</p>
                      <p className="text-[11px] text-muted-foreground">{sale._count.items} items</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="rounded-xl border bg-card shadow-sm flex flex-col">
          <div className="flex items-center justify-between p-4 sm:p-5 border-b">
            <h2 className="font-bold">Low Stock Alerts</h2>
            <Link to="/inventory" className="text-xs font-medium text-primary hover:underline flex items-center gap-1">
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="p-2 flex-1 overflow-y-auto max-h-[300px]">
            {isLoading ? (
              <p className="p-4 text-sm text-muted-foreground text-center">Loading…</p>
            ) : s.lowStockProducts.length === 0 ? (
              <EmptyState icon={Package} title="All products well stocked" description="No low-stock items right now" />
            ) : (
              <ul className="divide-y">
                {s.lowStockProducts.map((p) => (
                  <li key={p.id} className="flex items-center justify-between p-3 hover:bg-muted/50 rounded-lg transition-colors">
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-semibold truncate">{p.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">SKU: {p.sku} • Reorder at {p.reorderLevel}</p>
                    </div>
                    <Badge variant={Number(p.currentStock) <= 0 ? 'danger' : 'warning'}>
                      {Number(p.currentStock) <= 0 ? 'Out' : `${p.currentStock} ${p.baseUnit}`}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}