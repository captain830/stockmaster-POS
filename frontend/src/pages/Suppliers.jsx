import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';
import Textarea from '../components/ui/Textarea.jsx';
import { supplierApi } from '../services/productApi.js';
import { useAuthStore } from '../store/authStore.js';

// 1. MOVED OUTSIDE: This ensures React doesn't destroy the input on every keystroke
const Field = ({ label, name, type = 'text', value, onChange, error }) => (
  <div className="space-y-1">
    <Label>{label}</Label>
    <Input name={name} type={type} value={value} onChange={onChange} />
    {error && <p className="text-xs text-red-500">{error}</p>}
  </div>
);

function SupplierForm({ supplier, onDone, onCancel }) {
  const qc = useQueryClient();
  const isEdit = !!supplier;

  const [form, setForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    kraPin: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (supplier) {
      setForm({
        name: supplier.name || '',
        contactPerson: supplier.contactPerson || '',
        phone: supplier.phone || '',
        email: supplier.email || '',
        address: supplier.address || '',
        kraPin: supplier.kraPin || '',
        notes: supplier.notes || '',
      });
    }
  }, [supplier]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const mut = useMutation({
    mutationFn: (data) => isEdit ? supplierApi.update(supplier.id, data) : supplierApi.create(data),
    onSuccess: () => {
      toast.success(isEdit ? 'Supplier updated' : 'Supplier created');
      qc.invalidateQueries({ queryKey: ['suppliers'] });
      onDone();
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Save failed'),
  });

  const onSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: 'Supplier name is required' });
      return;
    }
    mut.mutate(form);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Field label="Name *" name="name" value={form.name} onChange={handleChange} error={errors.name} />
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Contact Person" name="contactPerson" value={form.contactPerson} onChange={handleChange} />
        <Field label="Phone" name="phone" value={form.phone} onChange={handleChange} />
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} />
        <Field label="KRA PIN" name="kraPin" value={form.kraPin} onChange={handleChange} />
      </div>
      
      <Field label="Address" name="address" value={form.address} onChange={handleChange} />
      
      <div className="space-y-1">
        <Label>Notes</Label>
        <Textarea name="notes" rows={2} value={form.notes} onChange={handleChange} />
      </div>
      
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={mut.isPending}>
          {mut.isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Supplier'}
        </Button>
      </div>
    </form>
  );
}

export default function Suppliers() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canEdit = ['OWNER', 'MANAGER'].includes(user?.role);

  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['suppliers'],
    queryFn: supplierApi.list,
  });

  const removeMut = useMutation({
    mutationFn: (id) => supplierApi.remove(id),
    onSuccess: () => {
      toast.success('Supplier deleted');
      qc.invalidateQueries({ queryKey: ['suppliers'] });
      setDeleting(null);
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Delete failed'),
  });

  const columns = [
    { key: 'name', header: 'Name', render: (s) => <span className="font-medium">{s.name}</span> },
    { key: 'contactPerson', header: 'Contact', render: (s) => s.contactPerson || '—' },
    { key: 'phone', header: 'Phone', render: (s) => s.phone || '—' },
    { key: 'email', header: 'Email', render: (s) => s.email || '—' },
    { key: 'products', header: 'Products', render: (s) => s._count?.products ?? 0 },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      render: (s) => canEdit ? (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="icon" onClick={() => setEditing(s)}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleting(s)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
        </div>
      ) : null,
    },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <PageHeader
        title="Suppliers"
        subtitle="Manage your vendors"
        action={canEdit && <Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add Supplier</Button>}
      />
      <Card>
        <CardBody>
          <DataTable columns={columns} data={data?.items || []} loading={isLoading} />
        </CardBody>
      </Card>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add Supplier' : 'Edit Supplier'}>
        <SupplierForm supplier={editing === 'new' ? null : editing} onDone={() => setEditing(null)} onCancel={() => setEditing(null)} />
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => removeMut.mutate(deleting.id)}
        title="Delete supplier?"
        message={`Delete "${deleting?.name}"?`}
      />
    </div>
  );
}