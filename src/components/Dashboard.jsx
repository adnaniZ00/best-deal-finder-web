import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import AddProductForm from './AddProductForm';
import ProductDetailsModal from './ProductDetailsModal';
import {
  ExternalLink,
  Trash2,
  RefreshCw,
  TrendingDown,
  Clock,
  Store,
  Loader2,
  AlertCircle,
  CheckCircle2,
  PackageOpen,
  BarChart3,
} from 'lucide-react';

export default function Dashboard({ session, profile }) {
  const [trackers, setTrackers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedTracker, setSelectedTracker] = useState(null);
  const [error, setError] = useState('');

  const isAdmin = profile?.role === 'admin';

  const fetchTrackers = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const { data, error: fetchError } = await supabase
        .from('user_trackers')
        .select(`
          id,
          target_price,
          status,
          last_notified_price,
          created_at,
          products (
            id,
            search_query,
            cheapest_price,
            cheapest_store,
            cheapest_title,
            cheapest_delivery,
            cheapest_url,
            second_cheapest_price,
            second_cheapest_store,
            highest_price,
            highest_store,
            all_valid_offers,
            last_checked
          )
        `)
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;
      setTrackers(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load tracked products.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [session.user.id]);

  useEffect(() => {
    fetchTrackers();
  }, [fetchTrackers]);

  const handleDelete = async (trackerId) => {
    setDeletingId(trackerId);
    setError('');

    try {
      const { error: deleteError } = await supabase
        .from('user_trackers')
        .delete()
        .eq('id', trackerId);

      if (deleteError) throw deleteError;

      // Remove the deleted item from local state immediately
      setTrackers((prev) => prev.filter((item) => item.id !== trackerId));
    } catch (err) {
      setError(err.message || 'Could not remove product.');
    } finally {
      setDeletingId(null);
    }
  };

  const formatPrice = (price) => {
    if (price === null || price === undefined) return '—';
    return `₹${Number(price).toLocaleString('en-IN')}`;
  };

  const formatDate = (isoString) => {
    if (!isoString) return 'Not checked yet';
    return new Date(isoString).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const dealsHitCount = trackers.filter(
    (t) =>
      t.products?.cheapest_price !== null &&
      t.products?.cheapest_price !== undefined &&
      Number(t.products.cheapest_price) <= Number(t.target_price)
  ).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-slate-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
        <span>Loading your tracked deals...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Stats & Refresh Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800">
            <span className="text-xs text-slate-400 block">Tracked Products</span>
            <span className="text-lg font-bold text-white">
              {trackers.length}{' '}
              <span className="text-sm font-normal text-slate-400">
                / {isAdmin ? 'Unlimited' : '2'}
              </span>
            </span>
          </div>

          <div className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800">
            <span className="text-xs text-slate-400 block">Target Price Hit</span>
            <span className="text-lg font-bold text-emerald-400">{dealsHitCount}</span>
          </div>
        </div>

        <button
          onClick={() => fetchTrackers(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sm text-slate-200 transition cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Refreshing...' : 'Refresh Prices'}
        </button>
      </div>

      {/* Add New Product Form */}
      <AddProductForm
        session={session}
        isAdmin={isAdmin}
        currentCount={trackers.length}
        onProductAdded={() => fetchTrackers(true)}
      />

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty State */}
      {trackers.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl bg-slate-900 border border-slate-800">
          <PackageOpen className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h2 className="text-base font-semibold text-slate-200">No products tracked yet</h2>
          <p className="text-sm text-slate-400 mt-1">
            Add your first product above to start monitoring Indian retail prices automatically.
          </p>
        </div>
      ) : (
        /* Product Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {trackers.map((tracker) => {
            const product = tracker.products;
            const hasPrice =
              product?.cheapest_price !== null && product?.cheapest_price !== undefined;
            const isTargetHit =
              hasPrice && Number(product.cheapest_price) <= Number(tracker.target_price);
            const offersCount = Array.isArray(product?.all_valid_offers)
              ? product.all_valid_offers.length
              : 0;
            const savingsVsHighest =
              hasPrice && product?.highest_price
                ? Number(product.highest_price) - Number(product.cheapest_price)
                : 0;

            return (
              <div
                key={tracker.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-slate-700 transition"
              >
                {/* Card Header */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-white leading-snug">
                        {product?.search_query || 'Unknown Product'}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Checked: {formatDate(product?.last_checked)}
                      </p>
                    </div>

                    {/* Status Badge */}
                    {isTargetHit ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Target Hit
                      </span>
                    ) : hasPrice ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                        Tracking
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 shrink-0">
                        Pending Check
                      </span>
                    )}
                  </div>

                  {/* Price Row */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80">
                      <span className="text-xs text-slate-400 block">Best Price</span>
                      <span className="text-2xl font-bold text-white mt-0.5 block">
                        {formatPrice(product?.cheapest_price)}
                      </span>
                      <span className="text-xs text-slate-400 mt-1 flex items-center gap-1 truncate">
                        <Store className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        {product?.cheapest_store || 'Waiting for n8n'}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80">
                      <span className="text-xs text-slate-400 block">Your Target</span>
                      <span className="text-2xl font-bold text-blue-400 mt-0.5 block">
                        {formatPrice(tracker.target_price)}
                      </span>
                      <span className="text-xs text-slate-400 mt-1 block truncate">
                        {savingsVsHighest > 0
                          ? `Saves ${formatPrice(savingsVsHighest)} vs max`
                          : `${offersCount} verified store${offersCount === 1 ? '' : 's'}`}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                  <div className="flex items-center gap-2">
                    {product?.cheapest_url && (
                      <a
                        href={product.cheapest_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition"
                      >
                        <TrendingDown className="w-3.5 h-3.5" />
                        Best Deal
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    <button
                      onClick={() => setSelectedTracker(tracker)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition cursor-pointer"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
                      Compare ({offersCount})
                    </button>
                  </div>

                  <button
                    onClick={() => handleDelete(tracker.id)}
                    disabled={deletingId === tracker.id}
                    title="Stop tracking this product"
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition cursor-pointer disabled:opacity-50"
                  >
                    {deletingId === tracker.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Merchant Comparison & Price History Modal */}
      <ProductDetailsModal
        tracker={selectedTracker}
        onClose={() => setSelectedTracker(null)}
      />
    </div>
  );
}