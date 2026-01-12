"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { Plus, Lock, Globe, Package } from "lucide-react";
import type { Wishlist } from "@/lib/types";

export default function Dashboard() {
  const [wishlists, setWishlists] = useState<Wishlist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadWishlists();
  }, []);

  const loadWishlists = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) return;

    const { data } = await supabase
      .from("wishlists")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });

    if (data) setWishlists(data);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-bold text-gray-900">My Wishlists</h1>
          <p className="text-xs text-gray-600 mt-0.5">
            Manage and track your product wishlists
          </p>
        </div>
        <Link
          href="/dashboard/wishlists/new"
          className="btn-primary px-3 py-2 text-sm rounded-lg flex items-center space-x-1.5"
        >
          <Plus size={16} />
          <span>Create Wishlist</span>
        </Link>
      </div>

      {wishlists.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-gray-100 rounded-full mb-3">
            <Package className="w-6 h-6 text-gray-400" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 mb-1">
            No wishlists yet
          </h3>
          <p className="text-sm text-gray-600 mb-5 max-w-sm mx-auto">
            Create your first wishlist to start tracking products
          </p>
          <Link
            href="/dashboard/wishlists/new"
            className="btn-primary inline-flex items-center space-x-2 px-5 py-2 text-sm rounded-lg"
          >
            <Plus size={16} />
            <span>Create Your First Wishlist</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {wishlists.map((wishlist) => (
            <Link
              key={wishlist.id}
              href={`/dashboard/wishlists/${wishlist.id}`}
              className="card-hover p-4 group"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-base font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                  {wishlist.title}
                </h3>
                <div className="flex items-center space-x-1.5">
                  {wishlist.is_public ? (
                    <span
                      className="p-1 bg-green-50 rounded"
                      title="Public wishlist"
                    >
                      <Globe size={12} className="text-green-600" />
                    </span>
                  ) : (
                    <span
                      className="p-1 bg-gray-100 rounded"
                      title="Private wishlist"
                    >
                      <Lock size={12} className="text-gray-500" />
                    </span>
                  )}
                  {wishlist.use_own_affiliate && (
                    <span className="text-xs bg-yellow-50 text-yellow-700 border border-yellow-200 px-1.5 py-0.5 rounded font-medium">
                      Affiliate
                    </span>
                  )}
                </div>
              </div>

              {wishlist.description && (
                <p className="text-xs text-gray-600 mb-3 line-clamp-2">
                  {wishlist.description}
                </p>
              )}

              <div className="text-xs text-gray-500">
                {new Date(wishlist.created_at).toLocaleDateString()}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
