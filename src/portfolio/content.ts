// Everything a visitor reads about services, training and contact. Change the words here.
/** Used by the WhatsApp and call buttons only. The page never prints it. */
export const PHONE = "+971 56 195 2429";
/** The same name on Instagram and TikTok. */
export const HANDLE = "your_saraiki_bhira";
/** The full link to the Facebook profile. Its icon appears once this is filled in. */
export const FACEBOOK: string = "";
export const whatsapp = (text: string) => `https://wa.me/${PHONE.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

export const COUNTRIES = [
  { id: "us", name: "USA", markets: ["ebay", "amazon", "tiktok", "shopify"], care: ["Delivery times across a very large country", "Sales tax and state rules", "Strong competition on price"], note: "" },
  { id: "uk", name: "UK", markets: ["ebay", "amazon", "tiktok", "shopify"], care: ["VAT in your prices and fees", "The 14-day right to cancel online orders", "Honest stock location and delivery dates"], note: "" },
  { id: "au", name: "Australia", markets: ["ebay", "amazon", "shopify"], care: ["GST in your prices and fees", "Buyer rights under Australian Consumer Law", "Postage over long distances"], note: "TikTok Shop is not open in Australia yet." },
] as const;

export const SERVICES = [
  { id: "ebay", name: "eBay", line: "New and existing eBay stores, from the first listing to the daily orders.", points: ["Product and supplier research", "Listings, titles and keywords", "Orders, returns and buyer cases", "Account health and seller level"] },
  { id: "amazon", name: "Amazon", line: "A seller account kept in order, with products checked before you spend.", points: ["Seller account setup", "Product research and profit checks", "Listings and photos", "Order and stock follow-up"] },
  { id: "tiktok", name: "TikTok Shop", line: "A shop ready for buyers who find products through short videos.", points: ["Shop setup", "Products that suit short video", "Listings and offers", "Orders and delivery"] },
  { id: "shopify", name: "Shopify", line: "Your own store, under your own name.", points: ["Store design", "Product pages", "Payments and delivery setup", "Launch checks"] },
] as const;

/** The daily work when we manage a store. */
export const JOBS = [
  ["Products", "Finding what sells and checking suppliers"], ["Listings", "Titles, photos, keywords and prices"], ["Profit", "Fees, postage and cost checked first"],
  ["Orders", "Placing, tracking and delivery follow-up"], ["Buyers", "Messages, returns and refunds"], ["Account health", "Policies, defects and seller level"],
] as const;

export const TOPICS: [string, string][] = [
  ["Account creation and setup", "Personal and business accounts, verification, payments, Seller Hub and selling limits."],
  ["Product hunting and research", "Sold listings, Terapeak, competitor analysis, and profit and ROI calculations."],
  ["Sourcing and suppliers", "Wholesale, retail and dropshipping models, supplier checks, invoices and delivery times."],
  ["Listings and SEO", "Titles, keywords, categories, item specifics, photos, pricing and policy settings."],
  ["Selling policies", "Restricted products, the dropshipping policy, duplicate listings, returns and cancellations."],
  ["Account health", "Seller levels, defects, late shipments, service metrics, restrictions and appeals."],
  ["VeRO and intellectual property", "Trademarks, copyright, risky brands and how to prevent takedowns."],
  ["Counterfeit and authenticity cases", "Verifying products, the evidence you need and how to answer a complaint."],
  ["Orders and buyer cases", "Tracking, lost parcels, items not received, returns, refunds and disputes."],
  ["Running the whole business", "Daily routine, fees and advertising costs, monitoring, and growing the store."],
];

export const WEEKS = [
  ["Account, policies and payments", "Business account, item location, returns law and Seller Hub."],
  ["Products, suppliers and profit", "Research, wholesale suppliers and the real profit after fees and VAT."],
  ["Listings and marketing", "Titles, photos, pricing, delivery promise and Promoted Listings."],
  ["Orders, service and tax", "Fulfilment, disputes, account health, HMRC basics and a final project."],
] as const;

export const FAQ: [string, string][] = [
  ["Can you manage a store I already have?", "Yes, this is most of our work. Tell us the marketplace, the country and what is going wrong, and we look at that first."],
  ["Which countries do you work in?", "The USA, UK and Australia. TikTok Shop is not open in Australia yet, so there we work on eBay, Amazon and Shopify."],
  ["What does it cost?", "It depends on the marketplace and how much of the daily work you want to hand over. Send us a message and we will talk it through before you decide."],
  ["I have never sold online. Can I start?", "Yes. We can set up the store with you, or you can join the eBay training, which starts from opening the account."],
  ["What do I need for the UK course?", "Basic eBay knowledge or one active account, a UK bank account, proof of address, an identity document, a computer and basic English."],
  ["Do you guarantee sales or profit?", "No. Results depend on the product, the price, the market and the health of your account. We help you check the numbers before you spend."],
];

export const STEPS = [
  ["Send a message", "Tell us the marketplace, the country and where you are now."],
  ["We look at it together", "Your store or your idea, the costs and the first job to do."],
  ["Choose how we help", "Full management, setup only or training. You can change later."],
] as const;
