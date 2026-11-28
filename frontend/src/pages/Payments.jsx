import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Banknote, CreditCard, Smartphone, Building2, Wallet,
  Search, Filter, Eye,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Select from '../components/ui/Select.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import Modal from '../components/ui/Modal.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { paymentApi } from '../services/paymentApi.js';
import { money, dateTime } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

const METHOD_ICONS = {
  CASH: Banknote,
  CARD: CreditCard,
  MPESA: Smartphone,
  BANK: Building2,
  CREDIT: Wallet,
};

const METHOD_VARIANT = {
  CASH: 'success',
  CARD: 'info',
  MPESA: 'warning',
  BANK: 'default',
  CREDIT: 'danger',
};

const STATUS_VARIANT = {
  SUCCESS: 'success',
  PENDING: 'warning',
  FAILED: 'danger',
};

export default function Payments() {
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';

  const [page, setPage] = useState(1);
  const [method, setMethod] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['payments', page, method, status, from, to],
    queryFn: () =>
      paymentApi.list({
        page,
        limit: 20,
        method: method || undefined,
        status: status || undefined,
        from: from || undefined,
        to: to || undefined,
      }),
  });

  const { data: detail } = useQuery({
    queryKey: ['payment', selectedId],
    queryFn: () => paymentApi.get(selectedId),
    enabled: !!selectedId,
  });

  const clearFilters = () => {
    setMethod('');
    setStatus('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const hasFilters = method || status || from || to;

  const columns = [
    {
      key: 'createdAt',
      header: 'Date',
      render: (p) => (
        <div>
          <p className="text-sm">{new Date(p.createdAt).toLocaleDateString()}</p>
          <p className="text-xs text-muted-foreground">
            {new Date(p.createdAt).toLocaleTimeString()}
          </p>
        </div>
      ),
    },
    {
      key: 'receipt',
      header: 'Receipt',
      render: (p) => (
        <div>
          <p className="font-medium">{p.sale.receiptNumber}</p>
          <p className="text-xs text-muted-foreground">{p.sale.user?.fullName}</p>
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Method',
      render: (p) => {
        const Icon = METHOD_ICONS[p.method] || Banknote;
        return (
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-muted-foreground" />
            <Badge variant={METHOD_VARIANT[p.method] || 'default'}>{p.method}</Badge>
          </div>
        );
      },
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (p) => <span className="font-semibold">{money(p.amount, currency)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <Badge variant={STATUS_VARIANT[p.status] || 'default'}>{p.status}</Badge>,
    },
    {
      key: 'reference',
      header: 'Reference',
      render: (p) =>
        p.mpesaReceipt || p.reference ? (
          <code className="text-xs">{p.mpesaReceipt || p.reference}</code>
        ) : (
          <span className="text-muted-foreground">—</span>
        ),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (p) => (
        <Button variant="ghost" size="icon" onClick={() => setSelectedId(p.id)}>
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  const summary = data?.totals?.byMethod || {};

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Payments"
        subtitle="All payment transactions across sales"
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-lg border bg-card">
          <p className="text-xs text-muted-foreground uppercase">Total</p>
          <p className="text-xl font-semibold mt-1">
            {money(data?.totals?.grand || 0, currency)}
          </p>
        </div>
        {Object.entries(METHOD_ICONS).map(([key, Icon]) => (
          <div key={key} className="p-4 rounded-lg border bg-card">
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs text-muted-foreground uppercase">{key}</p>
            </div>
            <p className="text-lg font-semibold mt-1">
              {money(summary[key]?.amount || 0, currency)}
            </p>
            <p className="text-xs text-muted-foreground">
              {summary[key]?.count || 0} txn
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardBody>
          <div className="flex items-center gap-2 mb-4">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Filters</span>
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="text-xs text-primary hover:underline ml-auto"
              >
                Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Method</label>
              <Select value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }}>
                <option value="">All</option>
                {Object.keys(METHOD_ICONS).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">Status</label>
              <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                <option value="">All</option>
                <option value="SUCCESS">Success</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">From</label>
              <Input
                type="date"
                value={from}
                onChange={(e) => { setFrom(e.target.value); setPage(1); }}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">To</label>
              <Input
                type="date"
                value={to}
                onChange={(e) => { setTo(e.target.value); setPage(1); }}
              />
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Table */}
      <Card>
        <CardBody>
          {!isLoading && data?.items?.length === 0 ? (
            <EmptyState
              icon={Banknote}
              title="No payments yet"
              description="Payments will appear here once you start making sales."
            />
          ) : (
            <>
              <DataTable columns={columns} data={data?.items || []} loading={isLoading} />
              <Pagination
                page={page}
                totalPages={data?.totalPages || 1}
                onChange={setPage}
              />
            </>
          )}
        </CardBody>
      </Card>

      {/* Payment detail modal */}
      <Modal
        open={!!selectedId}
        onClose={() => setSelectedId(null)}
        title="Payment Detail"
      >
        {!detail ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="text-2xl font-semibold">
                  {money(detail.payment.amount, currency)}
                </p>
              </div>
              <Badge variant={STATUS_VARIANT[detail.payment.status] || 'default'}>
                {detail.payment.status}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">Method</p>
                <p className="font-medium">{detail.payment.method}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Date</p>
                <p className="font-medium">{dateTime(detail.payment.createdAt)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Receipt</p>
                <p className="font-medium">{detail.payment.sale.receiptNumber}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Cashier</p>
                <p className="font-medium">{detail.payment.sale.user?.fullName}</p>
              </div>
              {detail.payment.mpesaReceipt && (
                <div className="col-span-2">
                  <p className="text-muted-foreground">M-PESA Receipt</p>
                  <code className="text-sm">{detail.payment.mpesaReceipt}</code>
                </div>
              )}
              {detail.payment.reference && (
                <div className="col-span-2">
                  <p className="text-muted-foreground">Reference</p>
                  <code className="text-sm">{detail.payment.reference}</code>
                </div>
              )}
            </div>

            <div className="border-t pt-3">
              <p className="text-sm font-medium mb-2">Sale Items</p>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {detail.payment.sale.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>
                      {item.productName} × {Number(item.quantity)}
                    </span>
                    <span className="font-medium">{money(item.lineTotal, currency)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-semibold mt-2 pt-2 border-t">
                <span>Total</span>
                <span>{money(detail.payment.sale.totalAmount, currency)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}