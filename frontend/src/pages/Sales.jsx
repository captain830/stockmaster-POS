import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Receipt as ReceiptIcon, Eye, Ban, Printer } from 'lucide-react';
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
import Receipt, { printReceipt } from '../components/Receipt.jsx';
import { saleApi } from '../services/saleApi.js';
import { money, dateTime } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

const STATUS_VARIANTS = {
  COMPLETED: 'success',
  VOIDED: 'danger',
  REFUNDED: 'warning',
  PARTIALLY_REFUNDED: 'warning',
  HELD: 'info',
  DRAFT: 'default',
};

export default function Sales() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';

  const [page, setPage] = useState(1);
  const [method, setMethod] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selected, setSelected] = useState(null);
  const [voiding, setVoiding] = useState(null);
  const [voidReason, setVoidReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['sales', page, method, status, from, to],
    queryFn: () =>
      saleApi.list({
        page, limit: 20,
        paymentMethod: method || undefined,
        status: status || undefined,
        from: from || undefined,
        to: to || undefined,
      }),
  });

  const { data: detail } = useQuery({
    queryKey: ['sale', selected],
    queryFn: () => saleApi.get(selected),
    enabled: !!selected,
  });

  const voidMut = useMutation({
    mutationFn: ({ id, reason }) => saleApi.void(id, reason),
    onSuccess: () => {
      toast.success('Sale voided, stock restored');
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setVoiding(null);
      setVoidReason('');
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Void failed'),
  });

  const columns = [
    {
      key: 'receiptNumber',
      header: 'Receipt',
      render: (s) => (
        <div>
          <p className="font-medium">{s.receiptNumber}</p>
          <p className="text-xs text-muted-foreground">{dateTime(s.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (s) => s.customer?.name || 'Walk-in',
    },
    {
      key: 'cashier',
      header: 'Cashier',
      render: (s) => s.user?.fullName || '—',
    },
    {
      key: 'items',
      header: 'Items',
      render: (s) => s._count?.items || 0,
    },
    {
      key: 'payments',
      header: 'Payment',
      render: (s) => s.payments?.map((p) => p.method).join(' + ') || '—',
    },
    {
      key: 'total',
      header: 'Total',
      render: (s) => <span className="font-semibold">{money(s.totalAmount, currency)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <Badge variant={STATUS_VARIANTS[s.status] || 'default'}>{s.status}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (s) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => setSelected(s.id)}>
            <Eye className="h-4 w-4" />
          </Button>
          {s.status === 'COMPLETED' && ['OWNER', 'MANAGER', 'SUPER_ADMIN'].includes(user?.role) && (
            <Button variant="ghost" size="icon" onClick={() => setVoiding(s)}>
              <Ban className="h-4 w-4 text-destructive" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Sales History"
        subtitle={`${data?.total || 0} transaction(s) • Total ${money(data?.totalAmount || 0, currency)}`}
      />

      <Card>
        <CardBody>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Payment</label>
              <Select value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }}>
                <option value="">All</option>
                <option value="CASH">Cash</option>
                <option value="MPESA">M-PESA</option>
                <option value="CARD">Card</option>
                <option value="BANK">Bank</option>
                <option value="CREDIT">Credit</option>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Status</label>
              <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                <option value="">All</option>
                <option value="COMPLETED">Completed</option>
                <option value="VOIDED">Voided</option>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">From</label>
              <Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">To</label>
              <Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
            </div>
          </div>

          {!isLoading && data?.items?.length === 0 ? (
            <EmptyState
              icon={ReceiptIcon}
              title="No sales yet"
              description="Complete a sale from the POS to see it here."
            />
          ) : (
            <>
              <DataTable columns={columns} data={data?.items || []} loading={isLoading} />
              <Pagination page={page} totalPages={data?.totalPages || 1} onChange={setPage} />
            </>
          )}
        </CardBody>
      </Card>

      {/* Sale Detail Modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title="Sale Detail">
        {!detail ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="space-y-4">
            <Receipt sale={detail.sale} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
              <Button onClick={printReceipt}>
                <Printer className="h-4 w-4 mr-2" /> Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Void Confirm */}
      <Modal open={!!voiding} onClose={() => setVoiding(null)} title="Void Sale">
        <div className="space-y-3">
          <p className="text-sm">
            Void <b>{voiding?.receiptNumber}</b>? Stock will be restored and payments voided.
          </p>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Reason (required)</label>
            <Input value={voidReason} onChange={(e) => setVoidReason(e.target.value)} placeholder="e.g. Wrong item scanned" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setVoiding(null)}>Cancel</Button>
            <Button
              variant="danger"
              disabled={!voidReason.trim() || voidMut.isPending}
              onClick={() => voidMut.mutate({ id: voiding.id, reason: voidReason })}
            >
              {voidMut.isPending ? 'Voiding…' : 'Void Sale'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}