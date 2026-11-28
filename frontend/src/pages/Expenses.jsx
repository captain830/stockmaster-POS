import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Trash2, DollarSign } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';
import Select from '../components/ui/Select.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import DataTable from '../components/ui/DataTable.jsx';
import Modal from '../components/ui/Modal.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { expenseApi } from '../services/purchaseApi.js';
import { money, dateShort } from '../utils/format.js';
import { useAuthStore } from '../store/authStore.js';

function ExpenseForm({ onDone, onCancel }) {
  const qc = useQueryClient();
  const { data: catsData } = useQuery({ queryKey: ['expense-cats'], queryFn: expenseApi.categories });
  const cats = catsData?.items || [];

  const [form, setForm] = useState({
    description: '', amount: '', categoryId: '',
    paymentMethod: 'CASH', reference: '',
    expenseDate: new Date().toISOString().slice(0, 10),
  });
  const [errors, setErrors] = useState({});

  const change = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const mut = useMutation({
    mutationFn: () => expenseApi.create({ ...form, amount: Number(form.amount) }),
    onSuccess: () => {
      toast.success('Expense recorded');
      qc.invalidateQueries({ queryKey: ['expenses'] });
      onDone();
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Failed'),
  });

  const onSubmit = (e) => {
    e.preventDefault();
    if (!form.description.trim()) return setErrors({ description: 'Required' });
    if (!form.amount || Number(form.amount) <= 0) return setErrors({ amount: 'Required' });
    mut.mutate();
  };

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="space-y-1">
        <Label>Description *</Label>
        <Input name="description" value={form.description} onChange={change} />
        {errors.description && <p className="text-xs text-red-500">{errors.description}</p>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Amount *</Label>
          <Input name="amount" type="number" step="0.01" value={form.amount} onChange={change} />
          {errors.amount && <p className="text-xs text-red-500">{errors.amount}</p>}
        </div>
        <div className="space-y-1">
          <Label>Category</Label>
          <Select name="categoryId" value={form.categoryId} onChange={change}>
            <option value="">— None —</option>
            {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Payment Method</Label>
          <Select name="paymentMethod" value={form.paymentMethod} onChange={change}>
            <option value="CASH">Cash</option>
            <option value="MPESA">M-PESA</option>
            <option value="CARD">Card</option>
            <option value="BANK">Bank</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Date</Label>
          <Input name="expenseDate" type="date" value={form.expenseDate} onChange={change} />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={mut.isPending}>
          {mut.isPending ? 'Saving…' : 'Add Expense'}
        </Button>
      </div>
    </form>
  );
}

export default function Expenses() {
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: () => expenseApi.list({ limit: 50 }),
  });

  const removeMut = useMutation({
    mutationFn: (id) => expenseApi.remove(id),
    onSuccess: () => {
      toast.success('Expense deleted');
      qc.invalidateQueries({ queryKey: ['expenses'] });
      setDeleting(null);
    },
  });

  const columns = [
    { key: 'date', header: 'Date', render: (e) => dateShort(e.expenseDate) },
    { key: 'description', header: 'Description', render: (e) => e.description },
    { key: 'category', header: 'Category', render: (e) => e.category?.name || '—' },
    { key: 'amount', header: 'Amount', render: (e) => <span className="font-semibold">{money(e.amount, currency)}</span> },
    { key: 'method', header: 'Method', render: (e) => e.paymentMethod },
    { key: 'user', header: 'By', render: (e) => e.user?.fullName || '—' },
    {
      key: 'actions', header: '', className: 'text-right',
      render: (e) => (
        <Button variant="ghost" size="icon" onClick={() => setDeleting(e)}>
          <Trash2 className="h-4 w-4 text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      <PageHeader
        title="Expenses"
        subtitle={`Total: ${money(data?.totalAmount || 0, currency)}`}
        action={<Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> Add Expense</Button>}
      />
      <Card>
        <CardBody>
          {!isLoading && data?.items?.length === 0 ? (
            <EmptyState icon={DollarSign} title="No expenses yet" />
          ) : (
            <DataTable columns={columns} data={data?.items || []} loading={isLoading} />
          )}
        </CardBody>
      </Card>
      <Modal open={creating} onClose={() => setCreating(false)} title="Record Expense">
        <ExpenseForm onDone={() => setCreating(false)} onCancel={() => setCreating(false)} />
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)}
        onConfirm={() => removeMut.mutate(deleting.id)}
        title="Delete expense?" message={`Delete "${deleting?.description}"?`} />
    </div>
  );
}