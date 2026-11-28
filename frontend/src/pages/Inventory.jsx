import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowUpDown } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Modal from '../components/ui/Modal.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';
import Select from '../components/ui/Select.jsx';
import { productApi } from '../services/productApi.js';
import { dateTime } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

function AdjustForm({ onDone }) {
  const qc = useQueryClient();
  const [productId, setProductId] = useState('');
  const [type, setType] = useState('IN');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');

  const { data: products } = useQuery({
    queryKey: ['products-for-adjust'],
    queryFn: () => productApi.list({ limit: 200 }),
  });

  const mut = useMutation({
    mutationFn: () =>
      productApi.adjust({
        productId, type, quantity: Number(quantity), reason,
      }),
    onSuccess: (res) => {
      toast.success(`Stock updated — new balance: ${res.newQuantity}`);
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['movements'] });
      onDone();
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Failed'),
  });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}
      className="space-y-3"
    >
      <div className="space-y-1">
        <Label htmlFor="product">Product *</Label>
        <Select id="product" value={productId} onChange={(e) => setProductId(e.target.value)} required>
          <option value="">— Select —</option>
          {products?.items?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.sku}) — {p.currentStock} {p.baseUnit}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="type">Type</Label>
          <Select id="type" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="IN">Stock In</option>
            <option value="OUT">Stock Out</option>
            <option value="ADJUSTMENT">Adjustment</option>
            <option value="DAMAGE">Damage</option>
            <option value="EXPIRY">Expiry</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="qty">Quantity *</Label>
          <Input
            id="qty"
            type="number"
            step="0.01"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="reason">Reason</Label>
        <Input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
        <Button type="submit" disabled={mut.isPending}>
          {mut.isPending ? 'Saving…' : 'Apply'}
        </Button>
      </div>
    </form>
  );
}

export default function Inventory() {
  const user = useAuthStore((s) => s.user);
  const canAdjust = ['OWNER', 'MANAGER', 'STOREKEEPER'].includes(user?.role);
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['movements'],
    queryFn: () => productApi.movements({ limit: 100 }),
  });

  const typeVariant = (t) => {
    if (t === 'IN' || t === 'PURCHASE' || t === 'RETURN_IN') return 'success';
    if (t === 'OUT' || t === 'SALE' || t === 'RETURN_OUT') return 'info';
    if (t === 'DAMAGE' || t === 'EXPIRY') return 'danger';
    return 'warning';
  };

  const columns = [
    { key: 'createdAt', header: 'Date', render: (m) => dateTime(m.createdAt) },
    {
      key: 'product',
      header: 'Product',
      render: (m) => (
        <div>
          <p className="font-medium">{m.product.name}</p>
          <p className="text-xs text-muted-foreground">{m.product.sku}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (m) => <Badge variant={typeVariant(m.type)}>{m.type}</Badge>,
    },
    {
      key: 'quantity',
      header: 'Qty',
      render: (m) => (
        <span className={Number(m.quantity) < 0 ? 'text-red-600' : 'text-green-600'}>
          {Number(m.quantity) > 0 ? '+' : ''}{m.quantity}
        </span>
      ),
    },
    { key: 'balanceAfter', header: 'Balance', render: (m) => m.balanceAfter },
    { key: 'user', header: 'By', render: (m) => m.user?.fullName || '—' },
    { key: 'reason', header: 'Reason', render: (m) => m.reason || '—' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <PageHeader
        title="Inventory"
        subtitle="Stock movements and adjustments"
        action={
          canAdjust && (
            <Button onClick={() => setOpen(true)}>
              <ArrowUpDown className="h-4 w-4" /> Adjust Stock
            </Button>
          )
        }
      />

      <Card>
        <CardBody>
          <DataTable
            columns={columns}
            data={data?.items || []}
            loading={isLoading}
            emptyMessage="No stock movements yet"
          />
        </CardBody>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Adjust Stock">
        <AdjustForm onDone={() => setOpen(false)} />
      </Modal>
    </div>
  );
}