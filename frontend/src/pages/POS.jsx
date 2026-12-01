import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { 
  Search, ShoppingCart, Plus, Minus, 
  CreditCard, Banknote, Smartphone, Package, X, Lock, Loader2
} from 'lucide-react';
import { productApi } from '../services/productApi.js';
import { saleApi, cashRegisterApi } from '../services/saleApi.js';
import { useAuthStore } from '../store/authStore.js';
import { money } from '../utils/format.js';
import Button from '../components/ui/Button.jsx';
import Modal from '../components/ui/Modal.jsx';
import Input from '../components/ui/Input.jsx';
import Label from '../components/ui/Label.jsx';

// --- Product Card Component ---
function ProductCard({ product, onClick, currency }) {
  return (
    <button
      onClick={() => onClick(product)}
      className="flex flex-col text-left p-2 sm:p-3 rounded-xl border bg-card hover:border-primary transition-all shadow-sm hover:shadow-md group overflow-hidden h-full"
    >
      <div className="w-full aspect-square bg-muted/50 rounded-lg mb-3 flex items-center justify-center overflow-hidden relative">
        {product.image ? (
          <img 
            src={product.image} 
            alt={product.name} 
            className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
          />
        ) : (
          <Package className="h-8 w-8 text-muted-foreground/50" />
        )}
        <div className="absolute top-1 right-1 bg-background/90 backdrop-blur text-[10px] font-bold px-2 py-1 rounded-md shadow-sm">
          {Number(product.currentStock)} {product.baseUnit}
        </div>
      </div>

      <div className="mt-auto w-full">
        <p className="font-semibold text-sm line-clamp-2 leading-tight">{product.name}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5">{product.sku}</p>
        <p className="font-bold text-primary mt-2">{money(product.retailPrice, currency)}</p>
      </div>
    </button>
  );
}

// --- Checkout Modal Component ---
function CheckoutModal({ isOpen, onClose, cart, subtotal, tax, total, onSuccess }) {
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';
  
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [amountPaid, setAmountPaid] = useState('');
  const [reference, setReference] = useState('');

  const mut = useMutation({
    mutationFn: (payload) => saleApi.create(payload),
    onSuccess: () => {
      toast.success('Sale completed successfully!');
      onSuccess();
    },
    onError: (e) => toast.error(e.response?.data?.message || 'Sale failed'),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const paid = Number(amountPaid) || 0;
    
    if (paymentMethod === 'CASH' && paid < total) {
      return toast.error('Cash received is less than total');
    }

    const payload = {
      items: cart.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        unitPrice: Number(item.product.retailPrice),
      })),
      payments: [
        {
          method: paymentMethod,
          amount: paymentMethod === 'CASH' ? paid : total, 
          reference: reference || undefined,
        },
      ],
      discountAmount: 0,
      taxAmount: Number(tax.toFixed(2)),
    };

    mut.mutate(payload);
  };

  const change = Number(amountPaid) > total ? Number(amountPaid) - total : 0;

  return (
    <Modal open={isOpen} onClose={onClose} title="Checkout">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-muted/50 p-4 rounded-xl space-y-2 text-sm border">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span><span>{money(subtotal, currency)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Tax</span><span>{money(tax, currency)}</span>
          </div>
          <div className="flex justify-between font-bold text-xl pt-2 border-t mt-2">
            <span>Total</span><span className="text-primary">{money(total, currency)}</span>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Payment Method</Label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'CASH', icon: Banknote, label: 'Cash' },
              { id: 'MPESA', icon: Smartphone, label: 'M-PESA' },
              { id: 'CARD', icon: CreditCard, label: 'Card' }
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => { setPaymentMethod(id); setAmountPaid(''); }}
                className={`p-3 border rounded-xl flex flex-col items-center gap-2 text-sm font-medium transition ${
                  paymentMethod === id ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary' : 'hover:bg-muted'
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {paymentMethod === 'CASH' && (
          <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
            <Label>Cash Received</Label>
            <Input
              type="number"
              step="0.01"
              autoFocus
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              placeholder={`Minimum ${total}`}
              className="text-lg font-bold"
            />
            {change > 0 && (
              <div className="flex justify-between items-center p-3 bg-green-50 text-green-700 border border-green-200 rounded-xl font-bold mt-2">
                <span>Change Due:</span>
                <span className="text-xl">{money(change, currency)}</span>
              </div>
            )}
          </div>
        )}

        {paymentMethod === 'MPESA' && (
          <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
            <Label>M-PESA Transaction Code</Label>
            <Input 
              value={reference} 
              onChange={(e) => setReference(e.target.value)} 
              placeholder="e.g. QKJ12345" 
              autoFocus
            />
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="w-full sm:w-auto">Cancel</Button>
          <Button 
            type="submit" 
            disabled={mut.isPending || (paymentMethod === 'CASH' && (!amountPaid || Number(amountPaid) < total))} 
            className="w-full sm:w-auto font-bold"
          >
            {mut.isPending ? 'Processing…' : 'Complete Sale'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// --- Main POS Terminal ---
export default function POS() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const currency = user?.business?.currencySymbol || 'KSh';

  // --- PROBLEM 1 FIX: Check if the user is an Owner ---
  // Owners do not need to open a register session
  const isOwner = user?.role === 'OWNER' || user?.role === 'SUPER_ADMIN';

  // Only check for a cash register session if the user is NOT an owner
  const { data: sessionData, isLoading: sessionLoading } = useQuery({
    queryKey: ['cash-open-pos'],
    queryFn: cashRegisterApi.getOpen,
    enabled: !isOwner, // Don't even fetch the session for owners
  });

  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  
  const searchInputRef = useRef(null);

  const { data: productsData, isLoading } = useQuery({
    queryKey: ['pos-products', search],
    queryFn: () => productApi.list({ search, limit: 50 }),
    // Only fetch products if the register is open OR if the user is an owner
    enabled: isOwner || !!sessionData?.session,
  });

  useEffect(() => {
    if (!isOwner && !sessionData?.session) return;
    
    searchInputRef.current?.focus();

    const handleClickOutside = (e) => {
      if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT' && e.target.tagName !== 'TEXTAREA') {
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [isOwner, sessionData?.session]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId, delta) => {
    setCart((prev) => prev.map((item) => {
      if (item.product.id === productId) {
        const newQty = item.quantity + delta;
        return newQty > 0 ? { ...item, quantity: newQty } : item;
      }
      return item;
    }));
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!search) return;
    const exactMatch = productsData?.items?.find(
      (p) => p.sku.toLowerCase() === search.toLowerCase() || p.barcode === search
    );
    if (exactMatch) {
      addToCart(exactMatch);
      setSearch('');
    } else if (productsData?.items?.length === 1) {
      addToCart(productsData.items[0]);
      setSearch('');
    }
  };

  const subtotal = cart.reduce((sum, item) => sum + (Number(item.product.retailPrice) * item.quantity), 0);
  const tax = cart.reduce((sum, item) => sum + ((Number(item.product.retailPrice) * (Number(item.product.taxRate) / 100)) * item.quantity), 0);
  const total = subtotal + tax;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // 1. Loading State (only for non-owners)
  if (!isOwner && sessionLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground">Checking register status…</p>
      </div>
    );
  }

  // 2. Block POS if Register is Closed (ONLY for non-owners)
  if (!isOwner && !sessionData?.session) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-yellow-100 text-yellow-800 p-6 rounded-full mb-4">
          <Lock className="h-10 w-10" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Register is Closed</h2>
        <p className="text-muted-foreground mb-6 max-w-md">
          You must open your cash register shift before you can start selling. This ensures your cash is accounted for at the end of the day.
        </p>
        <Button onClick={() => window.location.href = '/cash-register'} size="lg">
          Go to Cash Register
        </Button>
      </div>
    );
  }

  // 3. Normal POS Layout (Owners always reach this)
  return (
    <div className="flex h-full overflow-hidden bg-background relative">
      
      {/* LEFT: Products Area */}
      <div className="flex-1 flex flex-col h-full min-w-0">
        <div className="p-3 sm:p-4 border-b bg-card shrink-0">
          <form onSubmit={handleSearchSubmit}>
            <div className="relative max-w-2xl">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Scan barcode or search product..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 text-base border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary shadow-sm bg-background"
              />
            </div>
          </form>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 pb-24 lg:pb-4">
          {isLoading ? (
            <p className="text-center py-10 text-muted-foreground">Loading products...</p>
          ) : productsData?.items?.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">No products found.</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {productsData?.items?.map((p) => (
                <ProductCard key={p.id} product={p} onClick={addToCart} currency={currency} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Cart (Desktop) & Slide-over (Mobile) */}
      <div 
        className={`
          absolute inset-y-0 right-0 z-40 w-full sm:w-[400px] bg-card border-l shadow-2xl flex flex-col
          transition-transform duration-300 ease-in-out
          ${isMobileCartOpen ? 'translate-x-0' : 'translate-x-full'}
          lg:relative lg:translate-x-0 lg:shadow-none
        `}
      >
        <div className="p-4 border-b flex justify-between items-center bg-muted/30 shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            <h2 className="font-bold text-lg">Current Sale</h2>
            <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full ml-1">
              {cartCount}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setCart([])} className="text-xs text-red-500 hover:underline mr-2">Clear</button>
            <button onClick={() => setIsMobileCartOpen(false)} className="lg:hidden p-1 rounded-md hover:bg-muted">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground opacity-50">
              <ShoppingCart className="h-12 w-12 mb-2" />
              <p>Cart is empty</p>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.product.id} className="flex gap-3 bg-muted/20 p-3 rounded-xl border border-border/50">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{item.product.name}</p>
                  <p className="text-xs text-primary font-medium">{money(item.product.retailPrice, currency)}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => updateQuantity(item.product.id, -1)} className="p-1.5 bg-background border rounded-md hover:bg-muted"><Minus className="h-3 w-3" /></button>
                  <span className="w-5 text-center font-bold text-sm">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.product.id, 1)} className="p-1.5 bg-background border rounded-md hover:bg-muted"><Plus className="h-3 w-3" /></button>
                </div>
                <div className="text-right w-20 shrink-0">
                  <p className="font-bold text-sm">{money(Number(item.product.retailPrice) * item.quantity, currency)}</p>
                  <button onClick={() => removeFromCart(item.product.id)} className="text-[10px] text-red-500 hover:underline mt-1">Remove</button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t bg-muted/10 shrink-0">
          <div className="space-y-1 mb-4 text-sm">
            <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{money(subtotal, currency)}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Tax</span><span>{money(tax, currency)}</span></div>
            <div className="flex justify-between font-bold text-2xl pt-2 border-t mt-2 text-primary">
              <span>Total</span><span>{money(total, currency)}</span>
            </div>
          </div>
          <Button
            className="w-full h-14 text-lg font-bold shadow-lg"
            disabled={cart.length === 0}
            onClick={() => setIsCheckoutOpen(true)}
          >
            Checkout
          </Button>
        </div>
      </div>

      {/* Mobile Floating Cart Button */}
      {!isMobileCartOpen && cart.length > 0 && (
        <div className="lg:hidden fixed bottom-4 left-4 right-4 z-30">
          <Button 
            className="w-full h-14 rounded-full shadow-xl flex justify-between px-6 text-lg"
            onClick={() => setIsMobileCartOpen(true)}
          >
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5" />
              <span>{cartCount} Items</span>
            </div>
            <span>{money(total, currency)}</span>
          </Button>
        </div>
      )}

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cart={cart}
        subtotal={subtotal}
        tax={tax}
        total={total}
        onSuccess={() => {
          setCart([]);
          setIsCheckoutOpen(false);
          setIsMobileCartOpen(false);
          qc.invalidateQueries({ queryKey: ['pos-products'] });
          if (!isOwner) qc.invalidateQueries({ queryKey: ['cash-open-pos'] });
        }}
      />
    </div>
  );
}