import { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { productApi, categoryApi, supplierApi } from '../../services/productApi.js';
import { uploadApi } from '../../services/uploadApi.js';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Label from '../../components/ui/Label.jsx';
import Select from '../../components/ui/Select.jsx';
import Textarea from '../../components/ui/Textarea.jsx';
import { Image as ImageIcon, Upload, Link as LinkIcon, Loader2 } from 'lucide-react';

const UNITS = ['PCS', 'KG', 'G', 'L', 'ML', 'M', 'BOX', 'CARTON', 'PACKET', 'DOZEN', 'BAG', 'CRATE'];

export default function ProductForm({ product, onDone, onCancel }) {
  const isEdit = !!product;
  const qc = useQueryClient();
  const fileInputRef = useRef(null);
  
  const { data: catsData } = useQuery({ queryKey: ['categories'], queryFn: categoryApi.list });
  const { data: supsData } = useQuery({ queryKey: ['suppliers'], queryFn: supplierApi.list });

  const categories = catsData?.items || [];
  const suppliers = supsData?.items || [];

  const [form, setForm] = useState({
    name: '', sku: '', barcode: '', brand: '', description: '',
    categoryId: '', supplierId: '',
    costPrice: '', retailPrice: '', wholesalePrice: '',
    taxRate: '', minStock: '5', reorderLevel: '10',
    baseUnit: 'PCS', openingStock: '', isActive: true,
    image: '', 
  });

  const [errors, setErrors] = useState({});
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name || '',
        sku: product.sku || '',
        barcode: product.barcode || '',
        brand: product.brand || '',
        description: product.description || '',
        categoryId: product.categoryId || '',
        supplierId: product.supplierId || '',
        costPrice: product.costPrice?.toString() || '',
        retailPrice: product.retailPrice?.toString() || '',
        wholesalePrice: product.wholesalePrice?.toString() || '',
        taxRate: product.taxRate?.toString() || '',
        minStock: product.minStock?.toString() || '0',
        reorderLevel: product.reorderLevel?.toString() || '0',
        baseUnit: product.baseUnit || 'PCS',
        openingStock: '0',
        isActive: product.isActive ?? true,
        image: product.image || '', 
      });
    }
  }, [product]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  // --- File Upload Logic ---
  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { imageUrl } = await uploadApi.uploadImage(file);
      setForm(prev => ({ ...prev, image: imageUrl }));
      toast.success('Image uploaded!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setIsUploading(false);
      // Clear the input so you can upload the same file again if needed
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const mut = useMutation({
    mutationFn: (payload) => {
      return isEdit ? productApi.update(product.id, payload) : productApi.create(payload);
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Product updated' : 'Product created');
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['pos-products'] });
      onDone();
    },
    onError: (e) => {
      toast.error(e.response?.data?.message || 'Save failed');
    },
  });

  const onSubmit = (e) => {
    e.preventDefault();
    
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Name is required';
    if (!form.sku.trim()) newErrors.sku = 'SKU is required';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload = {
      ...form,
      categoryId: form.categoryId || null,
      supplierId: form.supplierId || null,
      costPrice: form.costPrice === '' ? 0 : Number(form.costPrice),
      retailPrice: form.retailPrice === '' ? 0 : Number(form.retailPrice),
      wholesalePrice: form.wholesalePrice === '' ? null : Number(form.wholesalePrice),
      taxRate: form.taxRate === '' ? 0 : Number(form.taxRate),
      minStock: form.minStock === '' ? 0 : Number(form.minStock),
      reorderLevel: form.reorderLevel === '' ? 0 : Number(form.reorderLevel),
      openingStock: form.openingStock === '' ? 0 : Number(form.openingStock),
    };

    mut.mutate(payload);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* --- Image Section --- */}
      <div className="p-4 border rounded-xl bg-muted/10">
        <Label className="mb-3 block">Product Image</Label>
        
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          {/* Image Preview */}
          <div className="w-32 h-32 shrink-0 rounded-lg border-2 border-dashed border-border flex items-center justify-center bg-background overflow-hidden relative">
            {isUploading ? (
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            ) : form.image ? (
              <img src={form.image} alt="Preview" className="w-full h-full object-cover" onError={(e) => e.target.src = ''} />
            ) : (
              <ImageIcon className="h-10 w-10 text-muted-foreground/30" />
            )}
          </div>

          {/* Upload Controls */}
          <div className="flex-1 space-y-3 w-full">
            {/* File Upload */}
            <div>
              <input 
                type="file" 
                accept="image/*" 
                ref={fileInputRef} 
                onChange={handleFileSelect} 
                className="hidden" 
              />
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="w-full sm:w-auto"
              >
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                {isUploading ? 'Uploading...' : 'Upload from device'}
              </Button>
            </div>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
              <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">Or paste URL</span></div>
            </div>

            {/* URL Input */}
            <div className="relative">
              <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                name="image" 
                value={form.image} 
                onChange={handleChange} 
                placeholder="https://example.com/image.jpg" 
                className="pl-9"
              />
            </div>

            {/* Clear Image Button */}
            {form.image && (
              <button 
                type="button" 
                onClick={() => setForm(prev => ({ ...prev, image: '' }))}
                className="text-xs text-red-500 hover:underline"
              >
                Remove image
              </button>
            )}
          </div>
        </div>
      </div>

      {/* --- Rest of Form Fields (unchanged) --- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Name *</Label>
          <Input name="name" value={form.name} onChange={handleChange} />
          {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
        </div>
        <div className="space-y-1">
          <Label>SKU *</Label>
          <Input name="sku" value={form.sku} onChange={handleChange} />
          {errors.sku && <p className="text-xs text-red-500">{errors.sku}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Barcode</Label>
          <Input name="barcode" value={form.barcode} onChange={handleChange} />
        </div>
        <div className="space-y-1">
          <Label>Brand</Label>
          <Input name="brand" value={form.brand} onChange={handleChange} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Category</Label>
          <Select name="categoryId" value={form.categoryId} onChange={handleChange}>
            <option value="">— None —</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div className="space-y-1">
          <Label>Supplier</Label>
          <Select name="supplierId" value={form.supplierId} onChange={handleChange}>
            <option value="">— None —</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label>Cost Price *</Label>
          <Input type="number" step="0.01" name="costPrice" value={form.costPrice} onChange={handleChange} />
        </div>
        <div className="space-y-1">
          <Label>Retail Price *</Label>
          <Input type="number" step="0.01" name="retailPrice" value={form.retailPrice} onChange={handleChange} />
        </div>
        <div className="space-y-1">
          <Label>Wholesale</Label>
          <Input type="number" step="0.01" name="wholesalePrice" value={form.wholesalePrice} onChange={handleChange} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label>Tax Rate (%)</Label>
          <Input type="number" step="0.01" name="taxRate" value={form.taxRate} onChange={handleChange} />
        </div>
        <div className="space-y-1">
          <Label>Min Stock</Label>
          <Input type="number" name="minStock" value={form.minStock} onChange={handleChange} />
        </div>
        <div className="space-y-1">
          <Label>Reorder Level</Label>
          <Input type="number" name="reorderLevel" value={form.reorderLevel} onChange={handleChange} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label>Base Unit</Label>
          <Select name="baseUnit" value={form.baseUnit} onChange={handleChange}>
            {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </Select>
        </div>
        {!isEdit && (
          <div className="space-y-1">
            <Label>Opening Stock</Label>
            <Input type="number" step="0.01" name="openingStock" value={form.openingStock} onChange={handleChange} />
          </div>
        )}
      </div>

      <div className="space-y-1">
        <Label>Description</Label>
        <Textarea name="description" rows={2} value={form.description} onChange={handleChange} />
      </div>

      <div className="flex items-center gap-2">
        <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} />
        <Label>Active (visible in POS)</Label>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={mut.isPending || isUploading}>
          {mut.isPending ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Product'}
        </Button>
      </div>
    </form>
  );
}