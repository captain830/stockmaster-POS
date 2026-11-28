import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Users, Search } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';
import Select from '../components/ui/Select.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Pagination from '../components/ui/Pagination.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { customerApi } from '../services/customerApi.js';
import { money, dateShort } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

function CustomerForm({ customer, onDone, onCancel }) {
  const qc = useQueryClient();
  const isEdit = !!customer;
  const [form, setForm] = useState({
    name: '', phone: '', email: '', address: '',
    category: 'WALK_IN', creditLimit: '', notes: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (customer) {
      setForm({
        name: customer.name || '',
        phone: customer.phone || '',
        email: customer.email || '',
        address: customer.address || '',
        category: customer.category || 'WALK_IN',
        creditLimit: customer.creditLimit?.toString() || '',
        notes: customer.notes || '',
      });
    }
  }, [customer]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const mut = useMutation({
    mutationFn: (data) => isEdit ? customerApi.update(customer.id, data) : customerApi.create(data),
    onSuccess: () => {
      toast.success(isEdit ? 'Customer updated' : 'Customer created');
      qc.invalidateQueries({ queryKey: ['customers'] });
      onDone();
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Save failed'),
  });

  const onSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setErrors({ name: 'Required' });
    mut.mutate({
      ...form,
      creditLimit: form.creditLimit === '' ? 0 : Number(form.creditLimit),
    });
  };

  const F = ({ label, name, type = 'text' }) => (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input name={name} type={type} value={form[name]} onChange={handleChange} />
      {errors[name] && <p className="text-xs text-red-500">{errors[name]}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <F label="Name *" name="name" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <F label="Phone" name="phone" />
        <F label="Email" name="email" type="email" />
      </div>
      <F label="Address" name="address" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Category</Label>
          <Select name="category" value={form.category} onChange={handleChange}>
            <option value="WALK_IN">Walk-in</option>
            <option value="REGULAR">Regular</option>
            <option value="WHOLESALE">Wholesale</option>
            <option value="VIP">VIP</option>
          </Select>
        </div>
        <F label="Credit Limit" name="creditLimit" type="number" />
      </div>
      <div className="space-y-1">
        <Label>Notes</Label>
        <Textarea name="notes" rows={2} value={form.notes} onChange={handleChange} />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={mut.isPending}>
          {mut.isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Customer'}
        </Button>
      </div>
    </form>
  );
}

export default function Customers() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';
  const canEdit = ['OWNER', 'MANAGER'].includes(user?.role);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', page, search],
    queryFn: () => customerApi.list({ page, search, limit: 20 }),
  });

  const removeMut = useMutation({
    mutationFn: (id) => customerApi.remove(id),
    onSuccess: () => {
      toast.success('Customer deleted');
      qc.invalidateQueries({ queryKey: ['customers'] });
      setDeleting(null);
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Delete failed'),
  });

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (c) => (
        <div>
          <p className="font-medium">{c.name}</p>
          <p className="text-xs text-muted-foreground">{c.phone || c.email || '—'}</p>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (c) => c.category?.replace('_', ' ') },
    { key: 'sales', header: 'Sales', render: (c) => c._count?.sales || 0 },
    {
      key: 'outstanding',
      header: 'Owed',
      render: (c) => (
        <span className={Number(c.outstandingBal) > 0 ? 'text-red-600 font-medium' : ''}>
          {money(c.outstandingBal, currency)}
        </span>
      ),
    },
    { key: 'creditLimit', header: 'Limit', render: (c) => money(c.creditLimit, currency) },
    { key: 'created', header: 'Since', render: (c) => dateShort(c.createdAt) },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (c) => canEdit ? (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => setEditing(c)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleting(c)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      ) : null,
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Customers"
        subtitle={`${data?.total || 0} customers`}
        action={canEdit && (
          <Button onClick={() => setEditing('new')}>
            <Plus className="h-4 w-4" /> Add Customer
          </Button>
        )}
      />

      <Card>
        <CardBody>
          <div className="mb-4 relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search name, phone, email…" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
          </div>

          {!isLoading && data?.items?.length === 0 ? (
            <EmptyState icon={Users} title="No customers yet" description="Add your first customer" />
          ) : (
            <>
              <DataTable columns={columns} data={data?.items || []} loading={isLoading} />
              <Pagination page={page} totalPages={data?.totalPages || 1} onChange={setPage} />
            </>
          )}
        </CardBody>
      </Card>

      <Modal open={!!editing} onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add Customer' : 'Edit Customer'}>
        <CustomerForm customer={editing === 'new' ? null : editing} onDone={() => setEditing(null)} onCancel={() => setEditing(null)} />
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)}
        onConfirm={() => removeMut.mutate(deleting.id)}
        title="Delete customer?" message={`Delete "${deleting?.name}"?`} />
    </div>
  );
}