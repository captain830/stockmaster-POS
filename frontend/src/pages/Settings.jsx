import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Building2, Users, Palette, Lock, UserPlus, Check, Eye, EyeOff,
  Trash2, ShieldCheck, Mail, Phone, MapPin, Hash, DollarSign,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader.jsx';
import Button from '../components/ui/Button.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';
import Select from '../components/ui/Select.jsx';
import Card, { CardBody } from '../components/ui/Card.jsx';
import Modal from '../components/ui/Modal.jsx';
import Badge from '../components/ui/Badge.jsx';
import { settingsApi } from '../services/settingsApi.js';
import { useAuthStore } from '../store/authStore.js';
import { applyTheme } from '../utils/theme.js';

const TABS = [
  { id: 'business', label: 'Business', icon: Building2 },
  { id: 'employees', label: 'Employees', icon: Users },
  { id: 'theme', label: 'Appearance', icon: Palette },
  { id: 'security', label: 'Security', icon: Lock },
];

const THEMES = [
  { id: 'blue', name: 'Blue & White', primary: '221.2 83.2% 53.3%', swatch: '#2563eb' },
  { id: 'green', name: 'Green & White', primary: '142 76% 36%', swatch: '#16a34a' },
  { id: 'red', name: 'Red & White', primary: '0 84% 60%', swatch: '#dc2626' },
  { id: 'purple', name: 'Purple & White', primary: '270 76% 55%', swatch: '#9333ea' },
  { id: 'black-gold', name: 'Black & Gold', primary: '45 95% 55%', swatch: '#eab308' },
  { id: 'dark', name: 'Dark Mode', primary: '217.2 91.2% 59.8%', dark: true, swatch: '#3b82f6' },
];

const CURRENCIES = [
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'UGX', symbol: 'USh', name: 'Ugandan Shilling' },
  { code: 'TZS', symbol: 'TSh', name: 'Tanzanian Shilling' },
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
  { code: 'ZAR', symbol: 'R', name: 'South African Rand' },
];

const BUSINESS_TYPES = [
  { value: 'RETAIL', label: 'Retail Shop' },
  { value: 'RESTAURANT', label: 'Restaurant / Café' },
  { value: 'PHARMACY', label: 'Pharmacy' },
  { value: 'SUPERMARKET', label: 'Supermarket' },
  { value: 'SALON', label: 'Salon / Spa' },
  { value: 'HARDWARE', label: 'Hardware Store' },
  { value: 'OTHER', label: 'Other' },
];

const ROLES = [
  { value: 'MANAGER', label: 'Manager' },
  { value: 'CASHIER', label: 'Cashier' },
  { value: 'WAITER', label: 'Waiter' },
  { value: 'STOCK_KEEPER', label: 'Stock Keeper' },
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState('business');

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-5">
      <PageHeader title="Settings" subtitle="Configure your business and preferences" />

      <div className="flex gap-2 border-b overflow-x-auto">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition whitespace-nowrap ${
              activeTab === id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {activeTab === 'business' && <BusinessTab />}
      {activeTab === 'employees' && <EmployeesTab />}
      {activeTab === 'theme' && <ThemeTab />}
      {activeTab === 'security' && <SecurityTab />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Business tab                                                        */
/* ------------------------------------------------------------------ */
function BusinessTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['settings-business'],
    queryFn: settingsApi.getBusiness,
  });
  const [form, setForm] = useState({});

  useEffect(() => {
    if (data?.business) {
      setForm({
        ...data.business,
        receiptFooter: data.settings?.receiptFooter || '',
        defaultTaxRate: data.settings?.defaultTaxRate ?? 0,
      });
    }
  }, [data]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const mut = useMutation({
    mutationFn: () =>
      settingsApi.updateBusiness({
        business: {
          name: form.name,
          phone: form.phone,
          email: form.email,
          address: form.address,
          kraPin: form.kraPin,
          currency: form.currency,
          currencySymbol: form.currencySymbol,
          businessType: form.businessType,
          logo: form.logo,
        },
        settings: {
          receiptFooter: form.receiptFooter,
          defaultTaxRate: Number(form.defaultTaxRate),
        },
      }),
     onSuccess: async () => {
      toast.success('Business updated');
      
      // 1. Refresh the settings query
      qc.invalidateQueries({ queryKey: ['settings-business'] });
      
      // 2. FORCE the app to fetch the new logo and update the global user state
      try {
        const { useAuthStore } = await import('../store/authStore.js');
        const { authApi } = await import('../services/authApi.js');
        
        const freshUser = await authApi.me();
        useAuthStore.getState().setUser(freshUser.user);
      } catch (err) {
        console.error("Failed to refresh user", err);
      }
    },
    onError: () => toast.error('Update failed'),
  });
  
  const onCurrencyChange = (e) => {
    const code = e.target.value;
    const found = CURRENCIES.find((c) => c.code === code);
    setForm({ ...form, currency: code, currencySymbol: found?.symbol || '' });
  };

  if (isLoading || !form.name) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="name">Business Name</Label>
            <Input id="name" name="name" value={form.name || ''} onChange={change} />
          </div>
          <div>
            <Label htmlFor="businessType">Business Type</Label>
            <Select id="businessType" name="businessType" value={form.businessType || ''} onChange={change}>
              <option value="">Select type…</option>
              {BUSINESS_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" name="phone" value={form.phone || ''} onChange={change} />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" value={form.email || ''} onChange={change} />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" name="address" value={form.address || ''} onChange={change} />
          </div>
          <div>
            <Label htmlFor="kraPin">KRA PIN / Tax ID</Label>
            <Input id="kraPin" name="kraPin" value={form.kraPin || ''} onChange={change} />
          </div>
          <div>
            <Label htmlFor="logo">Logo URL</Label>
            <Input id="logo" name="logo" value={form.logo || ''} onChange={change} placeholder="https://…" />
          </div>
          <div>
            <Label htmlFor="currency">Currency</Label>
            <Select id="currency" value={form.currency || ''} onChange={onCurrencyChange}>
              <option value="">Select currency…</option>
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="currencySymbol">Currency Symbol</Label>
            <Input id="currencySymbol" name="currencySymbol" value={form.currencySymbol || ''} onChange={change} />
          </div>
          <div>
            <Label htmlFor="defaultTaxRate">Default Tax Rate (%)</Label>
            <Input
              id="defaultTaxRate"
              name="defaultTaxRate"
              type="number"
              min="0"
              step="0.5"
              value={form.defaultTaxRate ?? 0}
              onChange={change}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="receiptFooter">Receipt Footer</Label>
            <Input
              id="receiptFooter"
              name="receiptFooter"
              value={form.receiptFooter || ''}
              onChange={change}
              placeholder="Thank you for your business!"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={() => mut.mutate()} disabled={mut.isPending}>
            {mut.isPending ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Employees tab                                                       */
/* ------------------------------------------------------------------ */
function EmployeesTab() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ['settings-employees'],
    queryFn: settingsApi.listEmployees,
  });

  const employees = data?.employees || [];

  const toggleMut = useMutation({
    mutationFn: (id) => settingsApi.toggleEmployee(id),
    onSuccess: () => {
      toast.success('Employee status updated');
      qc.invalidateQueries({ queryKey: ['settings-employees'] });
    },
    onError: () => toast.error('Failed to update employee'),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">
          {employees.length} employee{employees.length === 1 ? '' : 's'}
        </p>
        <Button onClick={() => setShowModal(true)}>
          <UserPlus className="h-4 w-4 mr-2" /> Add Employee
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : employees.length === 0 ? (
        <Card>
          <CardBody>
            <p className="text-sm text-muted-foreground text-center py-6">
              No employees yet. Click “Add Employee” to create the first one.
            </p>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Name</th>
                  <th className="text-left px-4 py-2 font-medium">Email</th>
                  <th className="text-left px-4 py-2 font-medium">Phone</th>
                  <th className="text-left px-4 py-2 font-medium">Role</th>
                  <th className="text-left px-4 py-2 font-medium">Status</th>
                  <th className="text-right px-4 py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp.id} className="border-t">
                    <td className="px-4 py-2 font-medium">{emp.fullName}</td>
                    <td className="px-4 py-2 text-muted-foreground">{emp.email}</td>
                    <td className="px-4 py-2 text-muted-foreground">{emp.phone || '—'}</td>
                    <td className="px-4 py-2">
                      <Badge variant="outline">{emp.role}</Badge>
                    </td>
                    <td className="px-4 py-2">
                      <Badge variant={emp.isActive ? 'success' : 'secondary'}>
                        {emp.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleMut.mutate(emp.id)}
                        disabled={toggleMut.isPending}
                      >
                        {emp.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {showModal && (
        <AddEmployeeModal
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false);
            qc.invalidateQueries({ queryKey: ['settings-employees'] });
          }}
        />
      )}
    </div>
  );
}

function AddEmployeeModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    role: 'CASHIER',
  });
  const [showPw, setShowPw] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const mut = useMutation({
    mutationFn: () => settingsApi.createEmployee(form),
    onSuccess: () => {
      toast.success('Employee created');
      onCreated?.();
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to create employee';
      toast.error(msg);
    },
  });

  const submit = (e) => {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.password) {
      toast.error('Name, email and password are required');
      return;
    }
    mut.mutate();
  };

  return (
    <Modal open onClose={onClose} title="Add Employee">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <Label htmlFor="fullName">Full Name</Label>
          <Input id="fullName" name="fullName" value={form.fullName} onChange={change} />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" value={form.email} onChange={change} />
        </div>
        <div>
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input id="phone" name="phone" value={form.phone} onChange={change} />
        </div>
        <div>
          <Label htmlFor="role">Role</Label>
          <Select id="role" name="role" value={form.role} onChange={change}>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="password">Temporary Password</Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPw ? 'text' : 'password'}
              value={form.password}
              onChange={change}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute inset-y-0 right-2 flex items-center text-muted-foreground"
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={mut.isPending}>
            {mut.isPending ? 'Creating…' : 'Create Employee'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Appearance / Theme tab                                              */
/* ------------------------------------------------------------------ */
function ThemeTab() {
  const qc = useQueryClient();
  const { theme: authTheme } = useAuthStore();
  const { data } = useQuery({
    queryKey: ['settings-user'],
    queryFn: settingsApi.getUser,
  });

  const current = data?.theme || authTheme || 'blue';

  const mut = useMutation({
    mutationFn: (themeId) => settingsApi.updateUser(themeId, data?.data || {}),
    onSuccess: (_, themeId) => {
      applyTheme(themeId);
      toast.success('Theme applied');
      qc.invalidateQueries({ queryKey: ['settings-user'] });
      qc.invalidateQueries({ queryKey: ['auth-me'] });
    },
    onError: () => toast.error('Failed to apply theme'),
  });

  return (
    <Card>
      <CardBody className="space-y-4">
        <div>
          <h3 className="text-base font-semibold">Appearance</h3>
          <p className="text-sm text-muted-foreground">
            Choose a color theme for the dashboard. Changes apply instantly.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {THEMES.map((t) => {
            const active = current === t.id;
            return (
              <button
                key={t.id}
                onClick={() => mut.mutate(t.id)}
                disabled={mut.isPending}
                className={`relative rounded-lg border p-3 text-left transition hover:border-primary ${
                  active ? 'border-primary ring-2 ring-primary/40' : 'border-border'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-9 w-9 rounded-full border shadow-sm"
                    style={{ background: t.swatch }}
                  />
                  <div>
                    <p className="text-sm font-medium">{t.name}</p>
                    {t.dark && <p className="text-xs text-muted-foreground">Dark</p>}
                  </div>
                </div>
                {active && (
                  <Check className="h-4 w-4 absolute top-2 right-2 text-primary" />
                )}
              </button>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Security / Change password tab                                      */
/* ------------------------------------------------------------------ */
function SecurityTab() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const mut = useMutation({
    mutationFn: () =>
      settingsApi.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      }),
    onSuccess: () => {
      toast.success('Password updated');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Failed to update password';
      toast.error(msg);
    },
  });

  const submit = (e) => {
    e.preventDefault();
    if (!form.currentPassword || !form.newPassword) {
      toast.error('Please fill in all fields');
      return;
    }
    if (form.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    mut.mutate();
  };

  return (
    <Card>
      <CardBody className="space-y-4 max-w-md">
        <div>
          <h3 className="text-base font-semibold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" /> Change Password
          </h3>
          <p className="text-sm text-muted-foreground">
            Use a strong password of at least 6 characters.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <PwField
            label="Current Password"
            name="currentPassword"
            value={form.currentPassword}
            onChange={change}
            visible={showPw.current}
            toggle={() => setShowPw((s) => ({ ...s, current: !s.current }))}
          />
          <PwField
            label="New Password"
            name="newPassword"
            value={form.newPassword}
            onChange={change}
            visible={showPw.next}
            toggle={() => setShowPw((s) => ({ ...s, next: !s.next }))}
          />
          <PwField
            label="Confirm New Password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={change}
            visible={showPw.confirm}
            toggle={() => setShowPw((s) => ({ ...s, confirm: !s.confirm }))}
          />

          <Button type="submit" disabled={mut.isPending}>
            {mut.isPending ? 'Updating…' : 'Update Password'}
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

function PwField({ label, name, value, onChange, visible, toggle }) {
  return (
    <div>
      <Label htmlFor={name}>{label}</Label>
      <div className="relative">
        <Input
          id={name}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          className="pr-10"
        />
        <button
          type="button"
          onClick={toggle}
          className="absolute inset-y-0 right-2 flex items-center text-muted-foreground"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}