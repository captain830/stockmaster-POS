import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Search, Pencil, Trash2, Package, AlertTriangle } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import Badge from '../components/ui/Badge.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ProductForm from '../features/products/ProductForm.jsx';
import { productApi } from '../services/productApi.js';
import { money } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

export default function Products() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canEdit = ['OWNER', 'MANAGER', 'STOREKEEPER'].includes(user?.role);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null); // product | 'new' | null
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, search],
    queryFn: () => productApi.list({ page, search, limit: 15 }),
  });

  const removeMut = useMutation({
    mutationFn: (id) => productApi.remove(id),
    onSuccess: () => {
      toast.success('Product deleted');
      qc.invalidateQueries({ queryKey: ['products'] });
      setDeleting(null);
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Delete failed'),
  });

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (p) => (
        <div>
          <p className="font-medium">{p.name}</p>
          <p className="text-xs text-muted-foreground">
            SKU: {p.sku} {p.barcode && `• ${p.barcode}`}
          </p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => p.category?.name || <span className="text-muted-foreground">—</span>,
    },
    {
      key: 'costPrice',
      header: 'Cost',
      render: (p) => money(p.costPrice),
    },
    {
      key: 'retailPrice',
      header: 'Retail',
      render: (p) => money(p.retailPrice),
    },
    {
      key: 'currentStock',
      header: 'Stock',
      render: (p) => {
        const qty = Number(p.currentStock);
        const low = qty > 0 && qty <= p.reorderLevel;
        const out = qty <= 0;
        return (
          <Badge variant={out ? 'danger' : low ? 'warning' : 'success'}>
            {out ? 'Out' : qty} {p.baseUnit}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (p) =>
        canEdit ? (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" onClick={() => setEditing(p)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setDeleting(p)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <PageHeader
        title="Products"
        subtitle="Manage your product catalogue and inventory"
        action={
          canEdit && (
            <Button onClick={() => setEditing('new')}>
              <Plus className="h-4 w-4" /> Add Product
            </Button>
          )
        }
      />

      <Card>
        <CardBody>
          <div className="mb-4 relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search name, SKU, barcode…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>

          {!isLoading && data?.items?.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No products yet"
              description="Add your first product to get started"
              action={
                canEdit && (
                  <Button onClick={() => setEditing('new')}>
                    <Plus className="h-4 w-4" /> Add Product
                  </Button>
                )
              }
            />
          ) : (
            <>
              <DataTable columns={columns} data={data?.items || []} loading={isLoading} />
              <Pagination page={page} totalPages={data?.totalPages || 1} onChange={setPage} />
            </>
          )}
        </CardBody>
      </Card>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add Product' : 'Edit Product'}
      >
        <ProductForm
          product={editing === 'new' ? null : editing}
          onDone={() => {
            setEditing(null);
            qc.invalidateQueries({ queryKey: ['products'] });
          }}
          onCancel={() => setEditing(null)}
        />
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => removeMut.mutate(deleting.id)}
        title="Delete product?"
        message={`Delete "${deleting?.name}"? This cannot be undone.`}
      />
    </div>
  );
}