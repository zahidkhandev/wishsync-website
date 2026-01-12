// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ScrapeResult {
  title: string;
  price: number;
  imageUrl: string | null;
  store: string;
}

async function scrapeProductDetails(url: string): Promise<ScrapeResult> {
  let store = "flipkart";
  if (url.includes("amazon.in") || url.includes("amazon.com")) {
    store = "amazon";
  } else if (url.includes("myntra.com")) {
    store = "myntra";
  } else if (url.includes("ajio.com")) {
    store = "ajio";
  }

  const userAgents = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  ];

  console.log(`📡 Fetching from ${store}: ${url}`);

  const response = await fetch(url, {
    headers: {
      "User-Agent": userAgents[Math.floor(Math.random() * userAgents.length)],
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9,en-IN;q=0.8",
      "Accept-Encoding": "gzip, deflate, br",
      Connection: "keep-alive",
      "Upgrade-Insecure-Requests": "1",
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
      "Cache-Control": "max-age=0",
    },
    redirect: "follow",
  });

  if (!response.ok) {
    console.error(`❌ HTTP ${response.status}: ${response.statusText}`);
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const html = await response.text();
  console.log(`📄 Received HTML: ${html.length} characters`);

  let title = "";
  let price = 0;
  let imageUrl: string | null = null;

  if (store === "flipkart") {
    console.log("🔍 Parsing Flipkart page...");

    const titlePatterns = [
      /<span class="VU-ZEz">([^<]+)<\/span>/i,
      /<span class="B_NuCI">([^<]+)<\/span>/i,
      /<h1[^>]*class="[^"]*yhB1nd[^"]*"[^>]*>([^<]+)<\/h1>/i,
      /<span[^>]*class="[^"]*_35KyD6[^"]*"[^>]*>([^<]+)<\/span>/i,
      /<h1[^>]*>([^<]+)<\/h1>/i,
    ];

    for (const pattern of titlePatterns) {
      const match = html.match(pattern);
      if (match) {
        title = match[1].trim();
        console.log(`✅ Title found: ${title.substring(0, 50)}...`);
        break;
      }
    }

    const pricePatterns = [
      /<div class="Nx9bqj CxhGGd">₹([\d,]+)<\/div>/i,
      /<div class="_30jeq3 _16Jk6d">₹([\d,]+)<\/div>/i,
      /<div[^>]*class="[^"]*_30jeq3[^"]*"[^>]*>₹([\d,]+)<\/div>/i,
      /<div[^>]*class="[^"]*Nx9bqj[^"]*"[^>]*>₹([\d,]+)<\/div>/i,
      /₹\s*([\d,]+)/,
    ];

    for (const pattern of pricePatterns) {
      const match = html.match(pattern);
      if (match) {
        price = parseFloat(match[1].replace(/,/g, ""));
        console.log(`✅ Price found: ₹${price}`);
        break;
      }
    }

    const imagePatterns = [
      /<img[^>]+class="[^"]*DByuf4[^"]*"[^>]+src="([^"]+)"/i,
      /<img[^>]+src="([^"]+)"[^>]+class="[^"]*DByuf4[^"]*"/i,
      /<img[^>]+class="[^"]*_396cs4[^"]*"[^>]+src="([^"]+)"/i,
      /<img[^>]+src="(https:\/\/[^"]+\.jpg)"/i,
    ];

    for (const pattern of imagePatterns) {
      const match = html.match(pattern);
      if (match) {
        imageUrl = match[1];
        console.log(`✅ Image found: ${imageUrl.substring(0, 50)}...`);
        break;
      }
    }
  } else if (store === "amazon") {
    console.log("🔍 Parsing Amazon page...");

    const titleMatch = html.match(
      /<span id="productTitle"[^>]*>([^<]+)<\/span>/i
    );
    if (titleMatch) {
      title = titleMatch[1].trim();
      console.log(`✅ Title found: ${title.substring(0, 50)}...`);
    }

    const pricePatterns = [
      /<span class="a-price-whole">([^<]+)<\/span>/i,
      /"priceAmount":([0-9.]+)/i,
      /₹\s*([0-9,]+)/,
    ];

    for (const pattern of pricePatterns) {
      const match = html.match(pattern);
      if (match) {
        price = parseFloat(match[1].replace(/,/g, "").replace(/\./g, ""));
        console.log(`✅ Price found: ₹${price}`);
        break;
      }
    }

    const imagePatterns = [/"hiRes":"([^"]+)"/i, /"large":"([^"]+)"/i];
    for (const pattern of imagePatterns) {
      const match = html.match(pattern);
      if (match) {
        imageUrl = match[1];
        console.log(`✅ Image found`);
        break;
      }
    }
  }

  if (!title) {
    console.log("⚠️ No title found, extracting from URL...");
    const urlParts = url.split("/");
    title =
      urlParts
        .find((part) => part.length > 10 && part.includes("-"))
        ?.replace(/-/g, " ")
        ?.replace(/\?.*$/, "")
        ?.substring(0, 100) || "Product";
    console.log(`📝 Fallback title: ${title}`);
  }

  title = title.replace(/\s+/g, " ").trim();

  if (!title || title === "Product")
    console.warn("⚠️ Warning: Generic or missing title");
  if (price === 0) console.warn("⚠️ Warning: Price is 0 or not found");
  if (!imageUrl) console.warn("⚠️ Warning: No image found");

  console.log(
    `📦 Final: {title: "${title.substring(
      0,
      30
    )}...", price: ${price}, hasImage: ${!!imageUrl}, store: "${store}"}`
  );

  return { title, price, imageUrl, store };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { wishlist_id, product_url } = await req.json();

    if (!wishlist_id || !product_url) {
      throw new Error("wishlist_id and product_url are required");
    }

    console.log(`🔍 Scraping: ${product_url}`);

    // Step 1: Scrape product details
    const { title, price, imageUrl, store } = await scrapeProductDetails(
      product_url
    );
    console.log(`✅ Scraped: ${title} - ₹${price}`);

    // Step 2: Get authenticated user and add to wishlist
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );

    const { data: productId, error: addError } = await supabase.rpc(
      "add_to_wishlist",
      {
        p_wishlist_id: wishlist_id,
        p_product_url: product_url,
        p_title: title,
        p_image_url: imageUrl,
        p_store_name: store,
        p_current_price: price,
        p_is_affiliate_link: false,
        p_custom_affiliate_link: null,
      }
    );

    if (addError) {
      console.error("Add to wishlist error:", addError);
      throw addError;
    }

    console.log(`✅ Product added to wishlist: ${productId}`);

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          product_id: productId,
          title,
          price,
          imageUrl,
          store,
        },
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("❌ Error:", errorMessage);

    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
      }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
