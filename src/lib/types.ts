export type Profile = {
  id: string;
  full_name: string | null;
  username: string;
  bio: string | null;
  profile_image_url: string | null;
  subscription_tier: "free" | "creator_5" | "creator_20" | "creator_unlimited";
  is_trial_active: boolean;
  created_at: string;
};

export type Wishlist = {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  slug: string;
  is_public: boolean;
  use_own_affiliate: boolean;
  created_at: string;
  updated_at: string;
};

export type Product = {
  id: string;
  wishlist_id: string;
  master_product_id: string;
  is_affiliate_link: boolean;
  target_price: number | null;
  alert_enabled: boolean;
  is_bought: boolean;
  created_at: string;
};

export type MasterProduct = {
  id: string;
  url: string;
  name: string;
  image_url: string | null;
  current_price: number | null;
  store_name: "flipkart" | "amazon" | "myntra" | "ajio";
  last_scraped_at: string;
};

export type ProductWithMaster = Product & {
  master_products: MasterProduct;
};

export type WishlistWithProducts = Wishlist & {
  products: ProductWithMaster[];
  profiles: Profile;
};
