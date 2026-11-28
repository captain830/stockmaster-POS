import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth.js';
import { Store, ShieldCheck, TrendingUp } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await login(data);
      toast.success('Welcome back!');
      const to = location.state?.from?.pathname || '/';
      navigate(to, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="h-screen overflow-y-auto grid lg:grid-cols-2 bg-background">
      {/* Left panel — Branding & Image */}
      <div className="hidden lg:flex flex-col relative overflow-hidden text-white">
        {/* Background Image */}
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: "url('https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=2000&auto=format&fit=crop')",
          }}
        />
        {/* Dark Gradient Overlay for readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-slate-900/30" />
        
        {/* Content */}
        <div className="relative z-10 p-12 flex flex-col h-full">
          <div className="flex items-center gap-3 mb-auto">
            <div className="p-2 bg-primary/20 backdrop-blur-md rounded-xl border border-white/10">
              <Store className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">StockMaster POS</span>
          </div>

          <div className="space-y-6 mb-8">
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
              Run your business <br /> 
              <span className="text-primary-foreground/80">with complete control.</span>
            </h1>
            <p className="text-lg text-slate-300/90 max-w-md">
              The point of sale and inventory management system built for speed, accuracy, and real-world retail.
            </p>

            <div className="space-y-3 pt-4">
              <div className="flex items-center gap-3 text-sm text-slate-300">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <span>Secure, role-based access control</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-300">
                <TrendingUp className="h-5 w-5 text-primary" />
                <span>Real-time analytics and stock tracking</span>
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-500 mt-auto">
            © {new Date().getFullYear()} StockMaster POS. All rights reserved.
          </div>
        </div>
      </div>

      {/* Right panel — Login Form */}
      <div className="flex items-center justify-center p-6 sm:p-12 bg-background relative">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="w-full max-w-md space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500"
          noValidate
        >
          <div className="text-center lg:text-left">
            <div className="lg:hidden flex items-center justify-center gap-2 mb-6">
              <Store className="h-6 w-6 text-primary" />
              <span className="font-bold text-xl">StockMaster</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
            <p className="text-muted-foreground text-sm mt-1">
              Enter your credentials to access your dashboard.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email')}
                className="w-full px-3 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
                placeholder="you@company.com"
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium" htmlFor="password">Password</label>
                <Link to="/forgot-password" className="text-xs text-primary hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
                className="w-full px-3 py-2.5 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
                placeholder="••••••••"
              />
              {errors.password && (
                <p className="text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary text-primary-foreground py-2.5 rounded-lg font-medium hover:opacity-90 disabled:opacity-50 transition shadow-sm"
          >
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>

          <div className="text-sm text-center text-muted-foreground pt-2">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary font-medium hover:underline">
              Create a business account
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}