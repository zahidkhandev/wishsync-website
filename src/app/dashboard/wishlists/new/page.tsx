"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import * as Switch from "@radix-ui/react-switch";
import { ArrowLeft, Loader2, Crown } from "lucide-react";
import Link from "next/link";

export default function NewWishlist() {
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [useOwnAffiliate, setUseOwnAffiliate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canUseAffiliate, setCanUseAffiliate] = useState(false);
  const [userTier, setUserTier] = useState("free");
  const router = useRouter();

  useEffect(() => {
    checkSubscription();
  }, []);

  const checkSubscription = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;

    const { data: profile } = await supabase
      .from("profiles")
      .select("subscription_tier")
      .eq("id", session.user.id)
      .single();

    if (profile) {
      setUserTier(profile.subscription_tier);
      // Allow affiliate links for paid tiers
      setCanUseAffiliate(profile.subscription_tier !== "free");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase.rpc("create_wishlist", {
        p_title: title,
        p_description: description || null,
        p_is_public: isPublic,
        p_use_own_affiliate: canUseAffiliate ? useOwnAffiliate : false,
      });

      if (error) throw error;

      router.push(`/dashboard/wishlists/${data}`);
    } catch (error: any) {
      setError(error.message || "Failed to create wishlist");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center text-xs text-gray-600 hover:text-gray-900 mb-3"
        >
          <ArrowLeft size={14} className="mr-1" />
          Back to Dashboard
        </Link>
        <h1 className="text-xl font-bold text-gray-900">Create New Wishlist</h1>
        <p className="text-xs text-gray-600 mt-0.5">
          Organize products you want to track
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 space-y-5">
        <div>
          <label
            htmlFor="title"
            className="block text-xs font-medium text-gray-700 mb-2"
          >
            Wishlist Title *
          </label>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-field text-sm"
            placeholder="e.g., Tech Gadgets, Birthday Wishlist"
            required
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="block text-xs font-medium text-gray-700 mb-2"
          >
            Description (Optional)
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="input-field resize-none text-sm"
            placeholder="What's this wishlist about?"
            rows={3}
          />
        </div>

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex-1">
              <label
                htmlFor="public-toggle"
                className="block text-xs font-medium text-gray-900"
              >
                Public Wishlist
              </label>
              <p className="text-xs text-gray-600 mt-0.5">
                Anyone with the link can view this wishlist
              </p>
            </div>
            <Switch.Root
              id="public-toggle"
              checked={isPublic}
              onCheckedChange={setIsPublic}
              className="w-10 h-5 bg-gray-300 rounded-full relative data-[state=checked]:bg-primary-500 transition-colors"
            >
              <Switch.Thumb className="block w-4 h-4 bg-white rounded-full transition-transform duration-100 translate-x-0.5 will-change-transform data-[state=checked]:translate-x-[22px]" />
            </Switch.Root>
          </div>

          <div
            className={`flex items-center justify-between p-3 rounded-lg ${
              canUseAffiliate ? "bg-gray-50" : "bg-gray-100 opacity-60"
            }`}
          >
            <div className="flex-1">
              <div className="flex items-center space-x-2">
                <label
                  htmlFor="affiliate-toggle"
                  className="block text-xs font-medium text-gray-900"
                >
                  Use Own Affiliate Links
                </label>
                {!canUseAffiliate && (
                  <span className="inline-flex items-center space-x-1 text-xs bg-yellow-50 text-yellow-700 border border-yellow-200 px-1.5 py-0.5 rounded">
                    <Crown size={10} />
                    <span>Pro</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 mt-0.5">
                {canUseAffiliate
                  ? "Earn 100% commission on your links"
                  : "Upgrade to Creator plan to use your own affiliate links"}
              </p>
            </div>
            <Switch.Root
              id="affiliate-toggle"
              checked={useOwnAffiliate}
              onCheckedChange={setUseOwnAffiliate}
              disabled={!canUseAffiliate}
              className="w-10 h-5 bg-gray-300 rounded-full relative data-[state=checked]:bg-primary-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Switch.Thumb className="block w-4 h-4 bg-white rounded-full transition-transform duration-100 translate-x-0.5 will-change-transform data-[state=checked]:translate-x-[22px]" />
            </Switch.Root>
          </div>
        </div>

        {error && (
          <div className="text-xs p-3 rounded-lg bg-red-50 text-red-600 border border-red-200">
            {error}
          </div>
        )}

        <div className="flex space-x-2 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex-1 py-2 text-sm rounded-lg font-medium flex items-center justify-center"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin h-4 w-4 mr-2" />
                Creating...
              </>
            ) : (
              "Create Wishlist"
            )}
          </button>
          <Link
            href="/dashboard"
            className="btn-secondary px-5 py-2 text-sm rounded-lg font-medium"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
