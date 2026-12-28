import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import {
  X,
  ExternalLink,
  Store,
  History,
  Star,
  Truck,
  Loader2,
  AlertCircle,
  Award,
} from 'lucide-react';

export default function ProductDetailsModal({ tracker, onClose }) {
  const [activeTab, setActiveTab] = useState('stores');
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const product = tracker?.products;
  const offers = Array.isArray(product?.all_valid_offers) ? product.all_valid_offers : [];

  // Close modal when user presses the Escape key
  useEffect(() => {
    if (!tracker) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [tracker, onClose]);

  // Fetch price_history rows from Supabase whenever a product is opened
  useEffect(() => {
    if (!product?.id) return;

    const fetchHistory = async () => {
      setLoadingHistory(true);
      setHistoryError('');
      setActiveTab('stores');

      try {
        const { data, error } = await supabase
          .from('price_history')
          .select(`
            id,
            checked_at,
            cheapest_price,
            cheapest_store,
            second_cheapest_price,
            second_cheapest_store,
            highest_price,
            savings_vs_second,
            price_status,
            cheapest_url
          `)
          .eq('product_id', product.id)
          .order('checked_at', { ascending: false })
          .limit(20);

        if (error) throw error;
        setHistory(data || []);
      } catch (err) {
        setHistoryError(err.message || 'Could not load price history.');
      } finally {
        setLoadingHistory(false);
      }
    };

    fetchHistory();
  }, [product?.id]);

  // If no card is selected, render nothing
  if (!tracker || !product) return null;

  const formatPrice = (price) => {
    if (price === null || price === undefined) return '—';
    return `₹${Number(price).toLocaleString('en-IN')}`;
  };

  const formatDate = (isoString) => {
    if (!isoString) return '—';
    return new Date(isoString).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-800 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white leading-snug">
              {product.search_query}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Best Price:{' '}
              <span className="text-white font-semibold">
                {formatPrice(product.cheapest_price)}
              </span>{' '}
              • Your Target:{' '}
              <span className="text-blue-400 font-semibold">
                {formatPrice(tracker.target_price)}
              </span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-slate-800 flex gap-2">
          <button
            onClick={() => setActiveTab('stores')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
              activeTab === 'stores'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Store className="w-4 h-4" />
            Verified Stores ({offers.length})
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
              activeTab === 'history'
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            Price History ({history.length})
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'stores' ? (
            offers.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-sm">
                No verified store listings yet. Run your n8n workflow to fetch live offers.
              </div>
            ) : (
              <div className="space-y-3">
                {offers.map((offer, index) => {
                  const isCheapest = index === 0;
                  return (
                    <div
                      key={`${offer.store}-${index}`}
                      className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        isCheapest
                          ? 'bg-emerald-500/5 border-emerald-500/30'
                          : 'bg-slate-950 border-slate-800'
                      }`}
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-white text-sm">
                            {offer.store}
                          </span>
                          {isCheapest && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              <Award className="w-3 h-3" />
                              Best Price
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-400 line-clamp-1" title={offer.title}>
                          {offer.title}
                        </p>

                        <div className="flex items-center gap-3 text-xs text-slate-400 pt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5 text-slate-500" />
                            {offer.delivery || 'Not specified'}
                          </span>
                          {offer.rating && (
                            <span className="inline-flex items-center gap-1">
                              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                              {offer.rating}
                              {offer.reviews ? ` (${offer.reviews})` : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                        <span className="text-lg font-bold text-white">
                          {formatPrice(offer.price)}
                        </span>
                        {offer.url && (
                          <a
                            href={offer.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                          >
                            Visit Store
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            /* Price History Tab */
            <div>
              {loadingHistory ? (
                <div className="flex items-center justify-center py-12 text-slate-400 gap-2 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                  <span>Loading price history...</span>
                </div>
              ) : historyError ? (
                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{historyError}</span>
                </div>
              ) : history.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">
                  No price history recorded yet for this product.
                </div>
              ) : (
                <div className="space-y-3">
                  {history.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base font-bold text-white">
                            {formatPrice(entry.cheapest_price)}
                          </span>
                          <span className="text-xs text-slate-400">
                            at <strong className="text-slate-200">{entry.cheapest_store}</strong>
                          </span>
                          {entry.price_status && (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                              {entry.price_status}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {formatDate(entry.checked_at)}
                        </p>
                      </div>

                      <div className="text-xs text-slate-400 sm:text-right">
                        {entry.second_cheapest_price ? (
                          <span>
                            2nd: {formatPrice(entry.second_cheapest_price)} (
                            {entry.second_cheapest_store})
                          </span>
                        ) : (
                          <span>Single verified store</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}