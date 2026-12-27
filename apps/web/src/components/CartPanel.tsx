import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus, ShoppingBag, Trash2, CheckCircle2, AlertTriangle, CreditCard, Smartphone, Landmark, Banknote, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, ApiError } from '../services/api';
import { useToast } from '../contexts/ToastContext';

export interface CartData {
  id: string;
  restaurantId: string | null;
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
    isOpen: boolean;
  } | null;
  items: Array<{
    id: string;
    dishId: string;
    name: string;
    vegType: string;
    jainFriendly: boolean;
    spiceLevel: number;
    allergens: string[];
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    prepMinutes: number;
  }>;
  subtotal: number;
  deliveryFee: number;
  tax: number;
  totalAmount: number;
  itemCount: number;
}

interface OrderPreview {
  confirmationId: string;
  expiresAt: string;
  highValueRequired: boolean;
  totalAmount: number;
  estimatedMinutes: number;
  deliveryAddress: string;
  locationNotice?: string;
}

export function CartPanel({ onClose }: { onClose?: () => void }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [highValueAck, setHighValueAck] = useState(false);
  const [showPaymentGateway, setShowPaymentGateway] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking' | 'cod'>('upi');
  const [upiId, setUpiId] = useState('user@okaxis');
  const [cardLast4, setCardLast4] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => apiFetch<{ cart: CartData }>('/cart'),
  });

  const cart = data?.cart;

  const updateQtyMutation = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      apiFetch<{ cart: CartData }>(`/cart/items/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity }),
      }),
    onSuccess: () => {
      setPreview(null);
      setHighValueAck(false);
      setShowPaymentGateway(false);
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
    onError: (err: ApiError) => {
      if (
        err.code === 'CONFIRMATION_EXPIRED' ||
        err.code === 'CONFIRMATION_ALREADY_USED' ||
        err.code === 'CONFIRMATION_INVALIDATED' ||
        err.code === 'CART_MODIFIED'
      ) {
        setPreview(null);
      }
      showToast(err.message, 'error');
    },
  });

  const previewMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ preview: OrderPreview }>('/orders/preview', {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: (res) => {
      setPreview(res.preview);
      setHighValueAck(false);
      showToast('Order preview generated. Confirm to place.', 'info');
    },
    onError: (err: ApiError) => {
      if (
        err.code === 'CONFIRMATION_EXPIRED' ||
        err.code === 'CONFIRMATION_ALREADY_USED' ||
        err.code === 'CONFIRMATION_INVALIDATED' ||
        err.code === 'CART_MODIFIED'
      ) {
        setPreview(null);
      }
      showToast(err.message, 'error');
    },
  });

  const placeOrderMutation = useMutation({
    mutationFn: (payload: { confirmationId: string; highValueConfirmed: boolean }) =>
      apiFetch<{ order: { id: string } }>('/orders', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setPreview(null);
      setHighValueAck(false);
      setShowPaymentGateway(false);
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      showToast('Order placed! Tracking live now.', 'success');
      onClose?.();
      navigate('/orders');
    },
    onError: (err: ApiError) => {
      if (
        err.code === 'CONFIRMATION_EXPIRED' ||
        err.code === 'CONFIRMATION_ALREADY_USED' ||
        err.code === 'CONFIRMATION_INVALIDATED' ||
        err.code === 'CART_MODIFIED'
      ) {
        setPreview(null);
      }
      showToast(err.message, 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="p-4 space-y-3 animate-pulse">
        <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
        <div className="h-20 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="h-16 bg-slate-200 dark:bg-slate-700 rounded-xl" />
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center p-6 h-full min-h-[260px]">
        <div className="w-12 h-12 rounded-2xl bg-[#C9F7EA]/60 dark:bg-[#16B8A6]/15 flex items-center justify-center mb-3">
          <ShoppingBag className="w-6 h-6 text-[#16B8A6]" />
        </div>
        <h3 className="font-display font-semibold text-base text-[#101827] dark:text-white">
          Your cart is empty
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[220px]">
          Ask Genie to find dishes or browse Explore to add safe meals.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-base text-[#101827] dark:text-white">
            Your Cart ({cart.itemCount})
          </h3>
          {cart.restaurant && (
            <span className="text-xs font-medium text-[#16B8A6] truncate max-w-[160px]">
              {cart.restaurant.name}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {cart.items.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101827]/60 p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium text-sm text-[#101827] dark:text-white leading-snug">
                  {item.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  ₹{item.unitPrice} • {item.vegType.toUpperCase()}
                  {item.jainFriendly ? ' • Jain' : ''}
                </p>
              </div>
              <button
                onClick={() => updateQtyMutation.mutate({ id: item.id, quantity: 0 })}
                className="text-slate-400 hover:text-[#E05252] p-1"
                aria-label={`Remove ${item.name}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between mt-3">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-1.5 py-0.5">
                <button
                  onClick={() =>
                    updateQtyMutation.mutate({ id: item.id, quantity: item.quantity - 1 })
                  }
                  className="p-1 text-slate-600 dark:text-slate-300 hover:text-[#16B8A6]"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-semibold w-5 text-center">{item.quantity}</span>
                <button
                  onClick={() =>
                    updateQtyMutation.mutate({ id: item.id, quantity: item.quantity + 1 })
                  }
                  className="p-1 text-slate-600 dark:text-slate-300 hover:text-[#16B8A6]"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="font-semibold text-sm text-[#101827] dark:text-white">
                ₹{item.lineTotal}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#101827]/40 space-y-3">
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Subtotal</span>
            <span>₹{cart.subtotal}</span>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Delivery Fee</span>
            <span>₹{cart.deliveryFee}</span>
          </div>
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Taxes (5%)</span>
            <span>₹{cart.tax}</span>
          </div>
          <div className="flex justify-between font-display font-bold text-sm text-[#101827] dark:text-white pt-1 border-t border-slate-200 dark:border-slate-800">
            <span>Total</span>
            <span>₹{cart.totalAmount}</span>
          </div>
        </div>

        {!preview ? (
          <button
            onClick={() => previewMutation.mutate()}
            disabled={previewMutation.isPending}
            className="w-full rounded-xl bg-[#16B8A6] hover:bg-[#139f8f] text-white font-semibold py-2.5 text-sm transition disabled:opacity-50"
          >
            {previewMutation.isPending ? 'Generating Preview...' : 'Preview & Confirm Order'}
          </button>
        ) : !showPaymentGateway ? (
          <div className="rounded-xl border border-[#16B8A6]/40 bg-[#C9F7EA]/30 dark:bg-[#16B8A6]/10 p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#101827] dark:text-white">
                Preview Ready • ETA ~{preview.estimatedMinutes} min
              </span>
              <span className="font-mono text-[10px] text-[#16B8A6]">
                {preview.confirmationId}
              </span>
            </div>
            {preview.locationNotice && (
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                {preview.locationNotice}
              </p>
            )}
            {preview.highValueRequired && (
              <label className="flex items-start gap-2 text-xs text-[#E9A23B] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={highValueAck}
                  onChange={(e) => setHighValueAck(e.target.checked)}
                  className="mt-0.5 accent-[#16B8A6]"
                />
                <span className="flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Order exceeds ₹2,000. Confirm high-value order.
                </span>
              </label>
            )}
            <button
              onClick={() => setShowPaymentGateway(true)}
              disabled={preview.highValueRequired && !highValueAck}
              className="w-full rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white font-semibold py-2.5 text-sm flex items-center justify-center gap-1.5 transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirm Dishes & Proceed to Pay (₹{preview.totalAmount})
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-[#16B8A6] bg-white dark:bg-[#101827] p-3.5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-xs flex items-center gap-1.5 text-[#101827] dark:text-white">
                <ShieldCheck className="w-4 h-4 text-[#16B8A6]" />
                Twiggy Pay Gateway
              </span>
              <button
                type="button"
                onClick={() => setShowPaymentGateway(false)}
                className="text-[11px] text-slate-400 hover:text-[#16B8A6]"
              >
                Back
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {[
                { id: 'upi', label: 'UPI', icon: Smartphone },
                { id: 'card', label: 'Card', icon: CreditCard },
                { id: 'netbanking', label: 'NetBanking', icon: Landmark },
                { id: 'cod', label: 'Cash (COD)', icon: Banknote },
              ].map((m) => {
                const Icon = m.icon;
                const active = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as typeof paymentMethod)}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border font-medium transition ${
                      active
                        ? 'border-[#16B8A6] bg-[#16B8A6]/15 text-[#16B8A6]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'upi' && (
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="Enter UPI ID (e.g. name@okaxis)"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs"
              />
            )}

            {paymentMethod === 'card' && (
              <input
                type="text"
                maxLength={19}
                value={cardLast4}
                onChange={(e) => setCardLast4(e.target.value)}
                placeholder="Card Number (e.g. 4242 •••• •••• 4242)"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-1.5 text-xs"
              />
            )}

            <button
              onClick={() =>
                placeOrderMutation.mutate({
                  confirmationId: preview.confirmationId,
                  highValueConfirmed: !preview.highValueRequired || highValueAck,
                })
              }
              disabled={placeOrderMutation.isPending}
              className="w-full rounded-xl bg-[#16A36A] hover:bg-[#128a59] text-white font-semibold py-2.5 text-sm flex items-center justify-center gap-1.5 transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              {placeOrderMutation.isPending
                ? 'Processing Payment...'
                : paymentMethod === 'cod'
                  ? `Place COD Order (₹${preview.totalAmount})`
                  : `Pay ₹${preview.totalAmount} & Place Order`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
