// Everything a visitor reads about services, training and contact. Change the words here.
export const PHONE = "+971 56 195 2429";
export const INSTAGRAM = "yoursaraikibhira";
export const whatsapp = (text: string) => `https://wa.me/${PHONE.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

export const SERVICES = [
  { id: "ebay", name: "eBay", line: "Seller accounts, listings and account health for eBay UK, USA and Australia.", points: ["Account setup and verification", "Product and supplier research", "Listings, titles and keywords", "Orders, returns and buyer cases"] },
  { id: "amazon", name: "Amazon", line: "A seller account that is set up properly, with products checked before you spend.", points: ["Seller account setup", "Product research and profit checks", "Listings and photos", "Order and stock follow-up"] },
  { id: "tiktok", name: "TikTok Shop", line: "A shop ready for buyers who find products through short videos.", points: ["Shop setup", "Products that suit short video", "Listings and offers", "Orders and delivery"] },
  { id: "walmart", name: "Walmart", line: "Reach buyers in the USA through Walmart Marketplace.", points: ["Seller application", "Product selection", "Prices and stock", "Order handling"] },
  { id: "etsy", name: "Etsy", line: "For handmade, personalised and design-led products.", points: ["Shop setup", "Listings and photos", "Search tags", "Orders and messages"] },
  { id: "shopify", name: "Shopify", line: "Your own store, under your own name.", points: ["Store design", "Product pages", "Payments and delivery setup", "Launch checks"] },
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
  ["I have never sold online. Can I start?", "Yes. The complete eBay training starts from opening the account. The four-week UK course is for people who already know the basics."],
  ["What do I need for the UK course?", "Basic eBay knowledge or one active account, a UK bank account, proof of address, an identity document, a computer and basic English."],
  ["Can you manage a store I already have?", "Yes. Tell us the marketplace and what is going wrong, and we will look at that first."],
  ["Do you guarantee sales or profit?", "No. Results depend on the product, the price, the market and the health of your account. We help you check the numbers before you spend."],
];

export const STEPS = [
  ["Send a message", "Say which marketplace you want and where you are now."],
  ["We look at it together", "Your idea or your account, the costs and the first job to do."],
  ["Choose setup, daily help or training", "Start with one and change later if you need to."],
] as const;
