import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, RotateCcw, Eye, Search } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Modal from '../components/ui/Modal.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';
import Select from '../components/ui/Select.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import { returnApi } from '../services/returnApi.js';
import { money, dateTime } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

function ReturnForm({ onDone, onCancel }) {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';

  const [search, setSearch] = useState('');
  const [selectedSale, setSelectedSale] = useState(null);
  const [returnItems, setReturnItems] = useState([]);
  const [refundMethod, setRefundMethod] = useState('CASH');
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(true);

  const { data: salesData, isLoading } = useQuery({
    queryKey: ['return-sales-search', search],
    queryFn: () => returnApi.searchSales(search),
  });

  const selectSale = (sale) => {
    setSelectedSale(sale);
    setReturnItems(sale.items.map((item) => ({
      saleItemId: item.id,
      productName: item.productName,
      maxQty: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      quantity: 0,
    })));
  };

  const updateReturnQty = (index, qty) => {
    setReturnItems((prev) => {
      const updated = [...prev];
      const max = updated[index].maxQty;
      updated[index].quantity = Math.max(0, Math.min(max, Number(qty) || 0));
      return updated;
    });
  };

  const refundTotal = returnItems.reduce(
    (sum, item) => sum + (item.quantity * item.unitPrice),
    0
  );

  const mut = useMutation({
    mutationFn: () => returnApi.create({
      saleId: selectedSale.id,
      items: returnItems
        .filter((i) => i.quantity > 0)
        .map((i) => ({ saleItemId: i.saleItemId, quantity: i.quantity })),
      refundMethod,
      reason,
      restock,
    }),
    onSuccess: () => {
      toast.success('Return processed successfully');
      qc.invalidateQueries({ queryKey: ['returns'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      onDone();
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Return failed'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const hasItems = returnItems.some((i) => i.quantity > 0);
    if (!hasItems) return toast.error('Select at least one item to return');
    mut.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!selectedSale ? (
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by receipt number or customer name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="max-h-64 overflow-y-auto border rounded-lg divide-y">
            {isLoading ? (
              <p className="p-4 text-sm text-center text-muted-foreground">Loading…</p>
            ) : salesData?.items?.length === 0 ? (
              <p className="p-4 text-sm text-center text-muted-foreground">No sales found</p>
            ) : (
              salesData?.items?.map((sale) => (
                <button
                  key={sale.id}
                  type="button"
                  onClick={() => selectSale(sale)}
                  className="w-full text-left p-3 hover:bg-muted/50 transition"
                >
                  <div className="flex justify-between">
                    <div>
                      <p className="font-medium text-sm">{sale.receiptNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {sale.customer?.name || 'Walk-in'} • {dateTime(sale.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">{money(sale.totalAmount, currency)}</p>
                      <p className="text-xs text-muted-foreground">{sale.items.length} items</p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </>
      ) : (
        <>
          <div className="bg-muted p-3 rounded-lg flex justify-between items-center">
            <div>
              <p className="font-semibold text-sm">{selectedSale.receiptNumber}</p>
              <p className="text-xs text-muted-foreground">
                Original total: {money(selectedSale.totalAmount, currency)}
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => setSelectedSale(null)}>
              Change
            </Button>
          </div>

          <div>
            <Label>Items to return</Label>
            <div className="border rounded-lg divide-y mt-2">
              {returnItems.map((item, idx) => (
                <div key={idx} className="p-3 flex justify-between items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {money(item.unitPrice, currency)} × {item.maxQty} (max)
                    </p>
                  </div>
                  <Input
                    type="number"
                    min="0"
                    max={item.maxQty}
                    value={item.quantity}
                    onChange={(e) => updateReturnQty(idx, e.target.value)}
                    className="w-20 text-center"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Refund Method</Label>
              <Select value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)}>
                <option value="CASH">Cash</option>
                <option value="MPESA">M-PESA</option>
                <option value="CARD">Card</option>
                <option value="CREDIT">Credit Account</option>
              </Select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={restock}
                  onChange={(e) => setRestock(e.target.checked)}
                />
                Add back to sellable stock
              </label>
            </div>
          </div>

          <div>
            <Label>Reason for return</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Damaged item, Wrong size"
            />
          </div>

          <div className="bg-primary/5 p-3 rounded-lg flex justify-between font-bold">
            <span>Total Refund:</span>
            <span className="text-primary">{money(refundTotal, currency)}</span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
            <Button type="submit" disabled={mut.isPending || refundTotal <= 0}>
              {mut.isPending ? 'Processing…' : 'Process Return'}
            </Button>
          </div>
        </>
      )}
    </form>
  );
}

export default function Returns() {
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [viewing, setViewing] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['returns', page],
    queryFn: () => returnApi.list({ page, limit: 20 }),
  });

  const { data: detail } = useQuery({
    queryKey: ['return-detail', viewing],
    queryFn: () => returnApi.get(viewing),
    enabled: !!viewing,
  });

  const columns = [
    {
      key: 'returnNumber',
      header: 'Return #',
      render: (r) => (
        <div>
          <p className="font-medium">{r.returnNumber}</p>
          <p className="text-xs text-muted-foreground">{dateTime(r.createdAt)}</p>
        </div>
      ),
    },
    {
      key: 'sale',
      header: 'Original Sale',
      render: (r) => r.sale?.receiptNumber || '—',
    },
    {
      key: 'items',
      header: 'Items',
      render: (r) => r.items?.length || 0,
    },
    {
      key: 'refund',
      header: 'Refund',
      render: (r) => (
        <span className="font-semibold text-red-600">
          {money(r.refundAmount, currency)}
        </span>
      ),
    },
    {
      key: 'method',
      header: 'Method',
      render: (r) => <Badge>{r.refundMethod}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'COMPLETED' ? 'success' : 'warning'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (r) => (
        <Button variant="ghost" size="icon" onClick={() => setViewing(r.id)}>
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Returns & Refunds"
        subtitle={`${data?.total || 0} return(s) • Total refunded: ${money(data?.totalRefunded || 0, currency)}`}
        action={
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New Return
          </Button>
        }
      />

      <Card>
        <CardBody>
          {!isLoading && data?.items?.length === 0 ? (
            <EmptyState
              icon={RotateCcw}
              title="No returns yet"
              description="When a customer returns an item, process it here"
            />
          ) : (
            <>
              <DataTable columns={columns} data={data?.items || []} loading={isLoading} />
              <Pagination page={page} totalPages={data?.totalPages || 1} onChange={setPage} />
            </>
          )}
        </CardBody>
      </Card>

      <Modal open={creating} onClose={() => setCreating(false)} title="Process Return">
        <ReturnForm onDone={() => setCreating(false)} onCancel={() => setCreating(false)} />
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Return Details">
        {!detail ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Return #</span>
              <span className="font-medium">{detail.return.returnNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Original Sale</span>
              <span className="font-medium">{detail.return.sale?.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Refund Method</span>
              <span className="font-medium">{detail.return.refundMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Restocked</span>
              <span className="font-medium">{detail.return.restock ? 'Yes' : 'No'}</span>
            </div>
            {detail.return.reason && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Reason</span>
                <span className="font-medium text-right max-w-[200px]">{detail.return.reason}</span>
              </div>
            )}
            <div className="border-t pt-2 mt-2">
              <p className="font-semibold mb-2">Items Returned</p>
              {detail.return.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm py-1">
                  <span>{item.productName || 'Item'} × {Number(item.quantity)}</span>
                  <span>{money(item.lineTotal, currency)}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-bold text-lg border-t pt-2 text-red-600">
              <span>Total Refund</span>
              <span>{money(detail.return.refundAmount, currency)}</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}