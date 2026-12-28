import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { PlusCircle, Search, IndianRupee, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function AddProductForm({ session, isAdmin, currentCount, onProductAdded }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isAtFreeLimit = !isAdmin && currentCount >= 2;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    const cleanedQuery = searchQuery.trim().replace(/\s+/g, ' ');
    const normalizedQuery = cleanedQuery.toLowerCase();
    const numericTarget = Number(targetPrice);

    if (!cleanedQuery) {
      setError('Please enter a product name.');
      setSubmitting(false);
      return;
    }

    if (!Number.isFinite(numericTarget) || numericTarget <= 0) {
      setError('Please enter a valid target price greater than ₹0.');
      setSubmitting(false);
      return;
    }

    try {
      // Step 1: Check if this product already exists in the shared catalog
      const { data: existingProduct, error: lookupError } = await supabase
        .from('products')
        .select('id')
        .eq('search_query_normalized', normalizedQuery)
        .maybeSingle();

      if (lookupError) throw lookupError;

      let productId = existingProduct?.id;

      // Step 2: If it doesn't exist yet, add it to the shared products table
      if (!productId) {
        const { data: newProduct, error: insertProductError } = await supabase
          .from('products')
          .insert({ search_query: cleanedQuery })
          .select('id')
          .single();

        if (insertProductError) throw insertProductError;
        productId = newProduct.id;
      }

      // Step 3: Link the product to the current user in user_trackers
      const { error: trackerError } = await supabase
        .from('user_trackers')
        .insert({
          user_id: session.user.id,
          product_id: productId,
          target_price: numericTarget,
          status: 'Active',
        });

      if (trackerError) {
        // Handle duplicate tracker cleanly
        if (trackerError.code === '23505') {
          throw new Error('You are already tracking this product.');
        }
        throw trackerError;
      }

      setSuccess(`Now tracking "${cleanedQuery}" with a target of ₹${numericTarget.toLocaleString('en-IN')}.`);
      setSearchQuery('');
      setTargetPrice('');

      // Tell the parent Dashboard to refresh the list
      if (onProductAdded) {
        onProductAdded();
      }
    } catch (err) {
      setError(err.message || 'Could not add product. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <PlusCircle className="w-4 h-4 text-blue-400" />
            Track a New Product
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Include brand, model, and color for the most accurate Indian store matches.
          </p>
        </div>

        {isAtFreeLimit && (
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30 shrink-0">
            Free Limit Reached (2/2)
          </span>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-7 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            required
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g. Apple AirPods Pro 2 White"
            className="w-full pl-9 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="md:col-span-3 relative">
          <IndianRupee className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="number"
            required
            min="1"
            step="1"
            value={targetPrice}
            onChange={(e) => setTargetPrice(e.target.value)}
            placeholder="Target price"
            className="w-full pl-9 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium rounded-lg text-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Track'}
          </button>
        </div>
      </form>
    </div>
  );
}