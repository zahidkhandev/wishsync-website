"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Plus,
  Trash2,
  ExternalLink,
  Share2,
  Globe,
  Lock,
  Loader2,
  X,
  ArrowLeft,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";

type Profile = {
  full_name: string | null;
  username: string;
};

type MasterProduct = {
  id: string;
  url: string;
  name: string;
  image_url: string | null;
  current_price: number | null;
  store_name: string;
};

type Product = {
  id: string;
  master_products: MasterProduct;
};

type Wishlist = {
  id: string;
  title: string;
  description: string | null;
  is_public: boolean;
  slug: string;
  user_id: string;
  profiles: Profile;
  products: Product[];
};

export default function WishlistPage() {
  const params = useParams();
  const [wishlist, setWishlist] = useState<Wishlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [productUrl, setProductUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadWishlist();
  }, [params.id]);

  const loadWishlist = async () => {
    try {
      const { data: wishlistData, error: wishlistError } = await supabase
        .from("wishlists")
        .select(
          `
          *,
          products (
            *,
            master_products (*)
          )
        `
        )
        .eq("id", params.id)
        .single();

      if (wishlistError) {
        console.error("Error loading wishlist:", wishlistError);
        setLoading(false);
        return;
      }

      if (wishlistData) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("full_name, username")
          .eq("id", wishlistData.user_id)
          .maybeSingle();

        if (!profileData) {
          setWishlist({
            ...wishlistData,
            profiles: {
              full_name: "User",
              username: "user" + wishlistData.user_id.slice(0, 8),
            },
          });
        } else {
          setWishlist({ ...wishlistData, profiles: profileData });
        }
      }
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    setError(null);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("Not authenticated");
      }

      console.log("➕ Adding product:", productUrl);

      // Extract store from URL
      let store = "unknown";
      if (productUrl.includes("flipkart.com")) store = "flipkart";
      else if (
        productUrl.includes("amazon.in") ||
        productUrl.includes("amazon.com")
      )
        store = "amazon";
      else if (productUrl.includes("myntra.com")) store = "myntra";
      else if (productUrl.includes("ajio.com")) store = "ajio";

      // Extract title from URL as fallback
      const urlParts = productUrl.split("/");
      const fallbackTitle =
        urlParts
          .find((part) => part.length > 10 && part.includes("-"))
          ?.replace(/-/g, " ")
          ?.replace(/\?.*$/, "")
          ?.substring(0, 100) || "Fetching product details...";

      // Add product immediately with basic info
      const { data: productId, error: addError } = await supabase.rpc(
        "add_to_wishlist",
        {
          p_wishlist_id: params.id,
          p_product_url: productUrl,
          p_title: fallbackTitle,
          p_image_url: null,
          p_store_name: store,
          p_current_price: 0, // Will be updated by background job
          p_is_affiliate_link: false,
          p_custom_affiliate_link: null,
        }
      );

      if (addError) throw addError;

      console.log("✅ Product added, triggering background scrape...");

      // Trigger background scraping (don't wait for it)
      fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/scrape-and-update`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            product_id: productId,
            product_url: productUrl,
          }),
        }
      ).catch((err) => console.error("Background scrape failed:", err));

      setProductUrl("");
      setShowAddProduct(false);
      await loadWishlist();
    } catch (error: any) {
      console.error("❌ Error:", error);
      setError(error.message || "Failed to add product. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (productId: string) => {
    if (!confirm("Remove this product?")) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", productId);

    if (!error) loadWishlist();
  };

  const handleTogglePublic = async () => {
    await supabase
      .from("wishlists")
      .update({ is_public: !wishlist?.is_public })
      .eq("id", params.id);
    loadWishlist();
  };

  const copyShareLink = () => {
    const link = `${window.location.origin}/${wishlist?.profiles.username}/${wishlist?.slug}`;
    navigator.clipboard.writeText(link);
    alert("Link copied!");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!wishlist) {
    return (
      <div className="text-center py-12 text-sm text-gray-600">
        Wishlist not found
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center text-xs text-gray-600 hover:text-gray-900 mb-3"
        >
          <ArrowLeft size={14} className="mr-1" />
          Back to Dashboard
        </Link>

        <div className="card p-5">
          <div className="flex justify-between items-start mb-5">
            <div>
              <h1 className="text-xl font-bold text-gray-900 mb-1">
                {wishlist.title}
              </h1>
              {wishlist.description && (
                <p className="text-sm text-gray-600">{wishlist.description}</p>
              )}
            </div>

            <div className="flex space-x-2">
              <button
                onClick={handleTogglePublic}
                className={`btn-secondary px-3 py-1.5 text-xs rounded-lg flex items-center space-x-1.5 ${
                  wishlist.is_public
                    ? "bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                    : ""
                }`}
                aria-label={wishlist.is_public ? "Make private" : "Make public"}
              >
                {wishlist.is_public ? <Globe size={14} /> : <Lock size={14} />}
                <span>{wishlist.is_public ? "Public" : "Private"}</span>
              </button>

              {wishlist.is_public && (
                <button
                  onClick={copyShareLink}
                  className="btn-secondary px-3 py-1.5 text-xs rounded-lg flex items-center space-x-1.5"
                  aria-label="Copy share link"
                >
                  <Share2 size={14} />
                  <span>Share</span>
                </button>
              )}
            </div>
          </div>

          <Dialog.Root open={showAddProduct} onOpenChange={setShowAddProduct}>
            <Dialog.Trigger asChild>
              <button className="btn-primary px-4 py-2 text-sm rounded-lg flex items-center space-x-2">
                <Plus size={16} />
                <span>Add Product</span>
              </button>
            </Dialog.Trigger>

            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50" />
              <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-lg p-6 w-full max-w-md z-50 shadow-xl">
                <Dialog.Title className="text-base font-semibold text-gray-900 mb-4">
                  Add Product to Wishlist
                </Dialog.Title>

                <form onSubmit={handleAddProduct} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-2">
                      Product URL
                    </label>
                    <input
                      type="url"
                      value={productUrl}
                      onChange={(e) => setProductUrl(e.target.value)}
                      className="input-field text-sm"
                      placeholder="https://www.flipkart.com/product/..."
                      required
                      disabled={adding}
                    />
                    <p className="text-xs text-gray-500 mt-1.5">
                      Paste any product link from Amazon, Flipkart, Myntra, or
                      Ajio
                    </p>
                  </div>

                  {error && (
                    <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5">
                      {error}
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <button
                      type="submit"
                      disabled={adding}
                      className="btn-primary flex-1 py-2 text-sm rounded-lg flex items-center justify-center"
                    >
                      {adding ? (
                        <>
                          <Loader2 className="animate-spin h-4 w-4 mr-2" />
                          Adding...
                        </>
                      ) : (
                        "Add Product"
                      )}
                    </button>
                    <Dialog.Close asChild>
                      <button
                        type="button"
                        className="btn-secondary px-5 py-2 text-sm rounded-lg"
                        disabled={adding}
                      >
                        Cancel
                      </button>
                    </Dialog.Close>
                  </div>
                </form>

                <Dialog.Close asChild>
                  <button
                    className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
                    aria-label="Close"
                    disabled={adding}
                  >
                    <X size={18} />
                  </button>
                </Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </div>

      {wishlist.products.length === 0 ? (
        <div className="card p-10 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-gray-100 rounded-full mb-3">
            <ShoppingCart className="w-6 h-6 text-gray-400" />
          </div>
          <h3 className="text-base font-semibold text-gray-900 mb-1">
            No products yet
          </h3>
          <p className="text-sm text-gray-600 max-w-sm mx-auto">
            Click "Add Product" to start tracking items
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {wishlist.products.map((product) => (
            <div key={product.id} className="card overflow-hidden group">
              {product.master_products.image_url ? (
                <div className="aspect-square bg-gray-100 overflow-hidden">
                  <img
                    src={product.master_products.image_url}
                    alt={product.master_products.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
              ) : (
                <div className="aspect-square bg-gray-100 flex items-center justify-center">
                  <ShoppingCart className="w-12 h-12 text-gray-300" />
                </div>
              )}

              <div className="p-3">
                <h3 className="font-medium text-gray-900 mb-2 line-clamp-2 text-xs">
                  {product.master_products.name}
                </h3>

                <div className="flex items-center justify-between mb-3">
                  {product.master_products.current_price &&
                  product.master_products.current_price > 0 ? (
                    <span className="text-lg font-bold text-primary-600">
                      ₹{product.master_products.current_price.toLocaleString()}
                    </span>
                  ) : (
                    <span className="text-xs text-gray-500 animate-pulse">
                      Fetching price...
                    </span>
                  )}
                  <span className="text-xs bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md font-medium capitalize">
                    {product.master_products.store_name}
                  </span>
                </div>

                <div className="flex space-x-2">
                  <a
                    href={product.master_products.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary flex-1 py-1.5 text-xs rounded-lg flex items-center justify-center space-x-1"
                  >
                    <ExternalLink size={12} />
                    <span>View</span>
                  </a>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="btn-danger p-1.5 rounded-lg"
                    aria-label="Remove product"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
