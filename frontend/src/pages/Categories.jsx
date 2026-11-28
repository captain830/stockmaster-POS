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
import { categoryApi } from '../services/productApi.js';
import { useAuthStore } from '../store/authStore.js';

function CategoryForm({ category, onDone, onCancel }) {
  const qc = useQueryClient();
  const isEdit = !!category;

  const [form, setForm] = useState({
    name: '',
    description: '',
    colorHex: '#3B82F6',
  });
  const [errors, setErrors] = useState({});

  // Load data if editing
  useEffect(() => {
    if (category) {
      setForm({
        name: category.name || '',
        description: category.description || '',
        colorHex: category.colorHex || '#3B82F6',
      });
    }
  }, [category]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const mut = useMutation({
    mutationFn: (data) => isEdit ? categoryApi.update(category.id, data) : categoryApi.create(data),
    onSuccess: () => {
      toast.success(isEdit ? 'Category updated' : 'Category created');
      qc.invalidateQueries({ queryKey: ['categories'] });
      onDone();
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Save failed'),
  });

  const onSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: 'Category name is required' });
      return;
    }
    mut.mutate(form);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1">
        <Label>Name *</Label>
        <Input name="name" value={form.name} onChange={handleChange} />
        {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
      </div>
      <div className="space-y-1">
        <Label>Description</Label>
        <Textarea name="description" rows={2} value={form.description} onChange={handleChange} />
      </div>
      <div className="space-y-1">
        <Label>Color</Label>
        <div className="flex gap-2 items-center">
          <Input name="colorHex" type="color" className="h-10 w-20 p-1 cursor-pointer" value={form.colorHex} onChange={handleChange} />
          <span className="text-sm text-muted-foreground">{form.colorHex}</span>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={mut.isPending}>
          {mut.isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Category'}
        </Button>
      </div>
    </form>
  );
}

export default function Categories() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canEdit = ['OWNER', 'MANAGER'].includes(user?.role);

  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryApi.list,
  });

  const removeMut = useMutation({
    mutationFn: (id) => categoryApi.remove(id),
    onSuccess: () => {
      toast.success('Category deleted');
      qc.invalidateQueries({ queryKey: ['categories'] });
      setDeleting(null);
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Delete failed'),
  });

  const columns = [
    {
      key: 'name',
      header: 'Name',
      render: (c) => (
        <div className="flex items-center gap-2">
          <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: c.colorHex || '#3B82F6' }} />
          <span className="font-medium">{c.name}</span>
        </div>
      ),
    },
    { key: 'description', header: 'Description', render: (c) => c.description || '—' },
    { key: 'products', header: 'Products', render: (c) => c._count?.products ?? 0 },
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
    <div className="p-6 max-w-5xl mx-auto">
      <PageHeader
        title="Categories"
        subtitle="Organize your products into groups"
        action={canEdit && <Button onClick={() => setEditing('new')}><Plus className="h-4 w-4" /> Add Category</Button>}
      />
      <Card>
        <CardBody>
          <DataTable columns={columns} data={data?.items || []} loading={isLoading} />
        </CardBody>
      </Card>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add Category' : 'Edit Category'}>
        <CategoryForm category={editing === 'new' ? null : editing} onDone={() => setEditing(null)} onCancel={() => setEditing(null)} />
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => removeMut.mutate(deleting.id)}
        title="Delete category?"
        message={`Delete "${deleting?.name}"?`}
      />
    </div>
  );
}