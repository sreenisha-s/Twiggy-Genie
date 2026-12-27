import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, Package, XCircle } from 'lucide-react';
import { CANCELLABLE_ORDER_STATUSES, OrderStatus } from '@twiggy/shared';
import { apiFetch, ApiError, getOrderStreamUrl } from '../services/api';
import { useToast } from '../contexts/ToastContext';

interface OrderRecord {
  id: string;
  status: OrderStatus;
  subtotal: number;
  deliveryFee: number;
  tax: number;
  totalAmount: number;
  deliveryAddress: string;
  estimatedMinutes: number;
  createdAt: string;
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
  };
  items: Array<{
    id: string;
    dishName: string;
    quantity: number;
    totalPrice: number;
  }>;
  statusHistory: Array<{
    id: string;
    status: string;
    note: string | null;
    createdAt: string;
  }>;
}

const STAGES: OrderStatus[] = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export function OrdersPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => apiFetch<{ orders: OrderRecord[] }>('/orders'),
  });

  const orders = data?.orders ?? [];
  const activeOrder = orders.find(
    (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
  );

  useEffect(() => {
    if (!activeOrder) return;
    const es = new EventSource(getOrderStreamUrl(activeOrder.id));
    es.onmessage = () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    };
    es.onerror = () => {
      es.close();
    };
    return () => es.close();
  }, [activeOrder?.id, queryClient]);

  const cancelMutation = useMutation({
    mutationFn: (orderId: string) =>
      apiFetch(`/orders/${orderId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled by user from Orders page' }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      showToast('Order cancelled.', 'info');
    },
    onError: (err: ApiError) => showToast(err.message, 'error'),
  });

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4 animate-pulse">
        <div className="h-40 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-28 rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold">Your Orders</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Real-time SSE tracking for active orders and full history.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-10 text-center space-y-2">
          <Package className="w-8 h-8 text-[#16B8A6] mx-auto" />
          <p className="font-display font-semibold">No orders yet</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ask Genie to place your first order!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const stageIdx = STAGES.indexOf(order.status);
            const canCancel = CANCELLABLE_ORDER_STATUSES.includes(order.status);

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#172334] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-base">
                        {order.restaurant.name}
                      </h3>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          order.status === 'DELIVERED'
                            ? 'bg-[#16A36A]/15 text-[#16A36A]'
                            : order.status === 'CANCELLED'
                              ? 'bg-[#E05252]/15 text-[#E05252]'
                              : 'bg-[#16B8A6]/15 text-[#16B8A6]'
                        }`}
                      >
                        {order.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                      {order.id} • {order.restaurant.city}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-display font-bold text-base">₹{order.totalAmount}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-end gap-1">
                      <Clock className="w-3 h-3 text-[#16B8A6]" />
                      ETA ~{order.estimatedMinutes} min
                    </p>
                  </div>
                </div>

                {/* Items */}
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 border-t border-b border-slate-100 dark:border-slate-800 py-2.5">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>
                        {item.quantity}x {item.dishName}
                      </span>
                      <span>₹{item.totalPrice}</span>
                    </div>
                  ))}
                </div>

                {/* Lifecycle Timeline */}
                {order.status !== 'CANCELLED' && (
                  <div className="grid grid-cols-5 gap-1.5 pt-1">
                    {STAGES.map((stage, idx) => {
                      const done = idx <= stageIdx;
                      return (
                        <div key={stage} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full transition ${
                              done ? 'bg-[#16B8A6]' : 'bg-slate-200 dark:bg-slate-700'
                            }`}
                          />
                          <p
                            className={`text-[10px] font-medium truncate ${
                              done ? 'text-[#16B8A6]' : 'text-slate-400'
                            }`}
                          >
                            {stage.replace(/_/g, ' ')}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16B8A6]" />
                    Deliver to: {order.deliveryAddress}
                  </span>
                  {canCancel && (
                    <button
                      onClick={() => cancelMutation.mutate(order.id)}
                      disabled={cancelMutation.isPending}
                      className="px-3 py-1.5 rounded-lg border border-[#E05252]/40 text-[#E05252] hover:bg-[#E05252]/10 font-semibold flex items-center gap-1 transition"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
