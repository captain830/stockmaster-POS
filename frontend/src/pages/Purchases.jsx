import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Eye, ShoppingBag, PackageCheck } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';
import Select from '../components/ui/Select.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Modal from '../components/ui/Modal.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { purchaseApi } from '../services/purchaseApi.js';
import { productApi } from '../services/productApi.js';
import { supplierApi } from '../services/productApi.js';
import { money, dateShort } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

const STATUS_VARIANTS = { ORDERED: 'warning', PARTIAL: 'info', RECEIVED: 'success', CANCELLED: 'danger' };

function PurchaseForm({ onDone, onCancel }) {
  const qc = useQueryClient();
  const { data: products } = useQuery({ queryKey: ['products-select'], queryFn: () => productApi.list({ limit: 200 }) });
  const { data: suppliers } = useQuery({ queryKey: ['suppliers'], queryFn: supplierApi.list });

  const [supplierId, setSupplierId] = useState('');
  const [items, setItems] = useState([]);

  const addItem = () => setItems([...items, { productId: '', quantity: 1, unitCost: 0 }]);
  const updateItem = (i, field, value) => {
    const next = [...items];
    next[i][field] = value;
    setItems(next);
  };
  const removeItem = (i) => setItems(items.filter((_, idx) => idx !== i));

  const subtotal = items.reduce((s, i) => s + (Number(i.quantity) * Number(i.unitCost)), 0);

  const mut = useMutation({
    mutationFn: () => purchaseApi.create({
      supplierId: supplierId || null,
      items: items.map(i => ({ ...i, quantity: Number(i.quantity), unitCost: Number(i.unitCost) })),
      discount: 0, taxAmount: 0, amountPaid: subtotal, status: 'RECEIVED',
    }),
    onSuccess: () => {
      toast.success('Purchase recorded');
      qc.invalidateQueries({ queryKey: ['purchases'] });
      onDone();
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Failed'),
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); mut.mutate(); }} className="space-y-3">
      <div className="space-y-1">
        <Label>Supplier</Label>
        <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
          <option value="">— None —</option>
          {suppliers?.items?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </div>
      <div className="flex justify-between items-center">
        <Label>Items</Label>
        <Button type="button" size="sm" variant="outline" onClick={addItem}>+ Add Item</Button>
      </div>
      {items.map((it, i) => (
        <div key={i} className="grid grid-cols-12 gap-2 items-end">
          <div className="col-span-6">
            <Select value={it.productId} onChange={(e) => updateItem(i, 'productId', e.target.value)}>
              <option value="">Select product</option>
              {products?.items?.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </div>
          <div className="col-span-2">
            <Input type="number" min="1" value={it.quantity}
              onChange={(e) => updateItem(i, 'quantity', e.target.value)} />
          </div>
          <div className="col-span-3">
            <Input type="number" step="0.01" value={it.unitCost}
              onChange={(e) => updateItem(i, 'unitCost', e.target.value)} placeholder="Cost" />
          </div>
          <div className="col-span-1">
            <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(i)}>×</Button>
          </div>
        </div>
      ))}
      <div className="text-right font-bold">Total: {money(subtotal)}</div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={mut.isPending || items.length === 0}>
          {mut.isPending ? 'Saving…' : 'Create Purchase'}
        </Button>
      </div>
    </form>
  );
}

export default function Purchases() {
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';
  const [creating, setCreating] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['purchases'],
    queryFn: () => purchaseApi.list({ limit: 20 }),
  });

  const receiveMut = useMutation({
    mutationFn: (id) => purchaseApi.receive(id),
    onSuccess: () => {
      toast.success('Stock received');
      qc.invalidateQueries({ queryKey: ['purchases'] });
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const columns = [
    { key: 'poNumber', header: 'PO #', render: (p) => p.poNumber || p.id.slice(0, 8) },
    { key: 'supplier', header: 'Supplier', render: (p) => p.supplier?.name || '—' },
    { key: 'items', header: 'Items', render: (p) => p._count?.items || 0 },
    { key: 'total', header: 'Total', render: (p) => money(p.totalAmount, currency) },
    { key: 'status', header: 'Status', render: (p) => <Badge variant={STATUS_VARIANTS[p.status] || 'default'}>{p.status}</Badge> },
    { key: 'date', header: 'Date', render: (p) => dateShort(p.createdAt) },
    {
      key: 'actions', header: '', className: 'text-right',
      render: (p) => p.status !== 'RECEIVED' ? (
        <Button size="sm" variant="outline" onClick={() => receiveMut.mutate(p.id)}>
          <PackageCheck className="h-3 w-3 mr-1" /> Receive
        </Button>
      ) : null,
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader title="Purchases" subtitle={`${data?.total || 0} purchase orders`}
        action={<Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New Purchase</Button>} />
      <Card>
        <CardBody>
          {!isLoading && data?.items?.length === 0 ? (
            <EmptyState icon={ShoppingBag} title="No purchases yet" />
          ) : (
            <DataTable columns={columns} data={data?.items || []} loading={isLoading} />
          )}
        </CardBody>
      </Card>
      <Modal open={creating} onClose={() => setCreating(false)} title="New Purchase">
        <PurchaseForm onDone={() => setCreating(false)} onCancel={() => setCreating(false)} />
      </Modal>
    </div>
  );
}