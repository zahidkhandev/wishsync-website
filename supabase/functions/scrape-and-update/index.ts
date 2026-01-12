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
  if (url.includes("amazon.in") || url.includes("amazon.com")) store = "amazon";
  else if (url.includes("myntra.com")) store = "myntra";
  else if (url.includes("ajio.com")) store = "ajio";

  const userAgents = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0",
  ];

  console.log("Fetching from", store);

  // Add random delay to appear more human-like
  await new Promise((resolve) =>
    setTimeout(resolve, Math.random() * 2000 + 1000)
  );

  const response = await fetch(url, {
    headers: {
      "User-Agent": userAgents[Math.floor(Math.random() * userAgents.length)],
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9,hi;q=0.8",
      "Accept-Encoding": "gzip, deflate, br",
      Connection: "keep-alive",
      "Upgrade-Insecure-Requests": "1",
      "Sec-Fetch-Dest": "document",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
      "Sec-Fetch-User": "?1",
      "Cache-Control": "max-age=0",
      Referer: "https://www.google.com/",
      DNT: "1",
      "sec-ch-ua":
        '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"',
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": '"Windows"',
    },
    redirect: "follow",
  });

  if (!response.ok) {
    console.warn("HTTP", response.status, "- Will retry later");
    throw new Error(`HTTP ${response.status}`);
  }

  const html = await response.text();
  console.log("Received HTML length:", html.length);

  let title = "";
  let price = 0;
  let imageUrl: string | null = null;

  if (store === "flipkart") {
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
        console.log("Title found:", title.substring(0, 50));
        break;
      }
    }

    const pricePatterns = [
      /<div class="Nx9bqj CxhGGd">₹([\d,]+)<\/div>/i,
      /<div class="_30jeq3 _16Jk6d">₹([\d,]+)<\/div>/i,
      /<div[^>]*class="[^"]*_30jeq3[^"]*"[^>]*>₹([\d,]+)<\/div>/i,
      /₹\s*([\d,]+)/,
    ];
    for (const pattern of pricePatterns) {
      const match = html.match(pattern);
      if (match) {
        price = parseFloat(match[1].replace(/,/g, ""));
        console.log("Price found:", price);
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
        console.log("Image found");
        break;
      }
    }
  } else if (store === "amazon") {
    const titleMatch = html.match(
      /<span id="productTitle"[^>]*>([^<]+)<\/span>/i
    );
    if (titleMatch) {
      title = titleMatch[1].trim();
      console.log("Title found:", title.substring(0, 50));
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
        console.log("Price found:", price);
        break;
      }
    }

    const imagePatterns = [/"hiRes":"([^"]+)"/i, /"large":"([^"]+)"/i];
    for (const pattern of imagePatterns) {
      const match = html.match(pattern);
      if (match) {
        imageUrl = match[1];
        console.log("Image found");
        break;
      }
    }
  }

  if (!title) {
    console.log("No title found, extracting from URL");
    const urlParts = url.split("/");
    title =
      urlParts
        .find((part) => part.length > 10 && part.includes("-"))
        ?.replace(/-/g, " ")
        ?.replace(/\?.*$/, "")
        ?.substring(0, 100) || "Product";
  }

  title = title.replace(/\s+/g, " ").trim();

  if (!title || title === "Product")
    console.warn("Warning: Generic or missing title");
  if (price === 0) console.warn("Warning: Price is 0 or not found");
  if (!imageUrl) console.warn("Warning: No image found");

  console.log("Final result:", {
    title: title.substring(0, 30),
    price,
    hasImage: !!imageUrl,
    store,
  });

  return { title, price, imageUrl, store };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { product_id, product_url } = await req.json();

    if (!product_id || !product_url) {
      throw new Error("product_id and product_url are required");
    }

    console.log("Scraping for product:", product_id);

    const { title, price, imageUrl, store } = await scrapeProductDetails(
      product_url
    );

    console.log("Scraped successfully:", title, "-", price);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { error: updateError } = await supabase
      .from("master_products")
      .update({
        name: title,
        current_price: price,
        image_url: imageUrl,
        store_name: store,
        updated_at: new Date().toISOString(),
      })
      .eq("id", product_id);

    if (updateError) {
      console.error("Update error:", updateError);
      throw updateError;
    }

    console.log("Product updated successfully:", product_id);

    return new Response(
      JSON.stringify({
        success: true,
        data: { title, price, imageUrl, store },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error("Scrape error:", errorMessage);

    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
