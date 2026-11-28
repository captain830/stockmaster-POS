import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth.js';

const BUSINESS_TYPES = [
  'RETAIL', 'SUPERMARKET', 'HARDWARE', 'BAR', 'RESTAURANT',
  'PHARMACY', 'ELECTRONICS', 'BOUTIQUE', 'WHOLESALE', 'GENERAL',
];

const CURRENCIES = ['KES', 'USD', 'EUR', 'GBP', 'UGX', 'TZS', 'NGN', 'ZAR'];

const schema = z.object({
  businessName: z.string().min(2, 'Business name is required'),
  businessType: z.enum(BUSINESS_TYPES),
  currency: z.enum(CURRENCIES),
  ownerFullName: z.string().min(2, 'Your name is required'),
  email: z.string().email('Enter a valid email'),
  phone: z.string().min(7, 'Enter a valid phone').optional().or(z.literal('')),
  password: z.string().min(8, 'Minimum 8 characters'),
});

export default function Register() {
  const navigate = useNavigate();
  const { register: registerAccount } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { businessType: 'RETAIL', currency: 'KES' },
  });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await registerAccount(data);
      toast.success('Business created — welcome!');
      navigate('/', { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const field = (label, name, type = 'text', placeholder = '') => (
    <div className="space-y-2">
      <label className="text-sm font-medium" htmlFor={name}>{label}</label>
      <input
        id={name}
        type={type}
        placeholder={placeholder}
        {...register(name)}
        className="w-full px-3 py-2 border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-ring"
      />
      {errors[name] && (
        <p className="text-sm text-destructive">{errors[name].message}</p>
      )}
    </div>
  );

  return (
    <div className="h-screen overflow-y-auto bg-background">
      <div className="min-h-full flex items-center justify-center p-4 sm:p-6">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="w-full max-w-2xl space-y-6 border rounded-lg p-6 sm:p-8 bg-card"
          noValidate
        >
          <div>
            <h1 className="text-2xl font-semibold">Create your business</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Set up your StockMaster POS account. You can add employees and more branches later.
            </p>
          </div>

          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold text-muted-foreground uppercase">
              Business
            </legend>
            {field('Business Name', 'businessName', 'text', 'e.g. Acme Grocers')}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="businessType">Business Type</label>
                <select
                  id="businessType"
                  {...register('businessType')}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  {BUSINESS_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="currency">Currency</label>
                <select
                  id="currency"
                  {...register('currency')}
                  className="w-full px-3 py-2 border rounded-md bg-background"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="text-sm font-semibold text-muted-foreground uppercase">
              Owner Account
            </legend>
            {field('Full Name', 'ownerFullName', 'text', 'John Doe')}
            {field('Email', 'email', 'email', 'you@example.com')}
            {field('Phone', 'phone', 'tel', '0712345678')}
            {field('Password', 'password', 'password', 'At least 8 characters')}
          </fieldset>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary text-primary-foreground py-2 rounded-md hover:opacity-90 disabled:opacity-50 transition"
          >
            {submitting ? 'Creating account…' : 'Create Account'}
          </button>

          <p className="text-sm text-center text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="text-primary hover:underline">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}