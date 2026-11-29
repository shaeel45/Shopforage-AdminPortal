# 🛒 Shopforage E-Commerce & Admin Portal

**Shopforage** is a full-stack e-commerce platform powered by a **NestJS Microservices** backend and deployed at the edge using **Cloudflare Workers**. The ecosystem consists of two decoupled **React + Vite** applications:

1. **Customer Storefront (`Shopforage-Ecommerce`):** [shopforage-ecommerce.beingshaeel.workers.dev](https://shopforage-ecommerce.beingshaeel.workers.dev/)
2. **Admin Portal (`Shopforage-AdminPortal`):** [shopforage-adminportal.beingshaeel.workers.dev](https://shopforage-adminportal.beingshaeel.workers.dev/)

---

## ✨ Implemented Features

### Customer Storefront (`Shopforage-Ecommerce`)
- **Dynamic Product Catalog:** Real-time product browsing with category filtering, search, and detailed product pages synced with the NestJS Product Service.
- **Persistent Cart Management:** Powered by **Redux**, retaining cart items, quantities, and subtotals across reloads and navigation.
- **End-to-End Checkout Workflow:** Structured shipping details collection, order summary review, and order placement connected to the NestJS Order Service.

### Admin Portal (`Shopforage-AdminPortal`)
- **Admin Authentication & Role Access:** Protected dashboard routes verified against the backend authentication service.
- **Product & Inventory CRUD:** Create, update, restock, and delete product listings, pricing, and descriptions in real time.
- **Order & Fulfillment Management:** Centralized queue for incoming customer orders, payment verification, and shipment status updates.
- **Live Storefront Bridge (`View Store`):** Configurable storefront link (`VITE_STORE_URL` / `.env.production`) allowing admins to preview live changes directly on the customer storefront.

### Infrastructure & Edge Deployment
- **Cloudflare Workers & Wrangler:** Configured with `worker/` and `wrangler.toml` to serve static assets at the edge with zero-latency SPA routing.
- **Cross-Platform SPA Rewrites:** Includes `vercel.json` and Worker routing rules to prevent 404s on client-side deep links.

---

## 🧭 User Interaction Flow (Customer Experience)

1. **Discovery & Browsing**
   - Customers land on the storefront to explore featured collections or filter items by category.
   - Clicking a product opens its detail view with pricing, stock status, and specifications.

2. **Cart Management**
   - Customers add items to their cart from the catalog grid or product detail page.
   - Inside the cart view, they can adjust quantities or remove items while **Redux** persists their cart state automatically.

3. **Checkout & Order Placement**
   - Customers enter their shipping and contact details, review their order summary, and submit the checkout form.
   - The order payload is dispatched to the **NestJS Microservices** backend, generating an order confirmation.

4. **Order Tracking**
   - Customers receive real-time order and shipment status updates as the admin processes their purchase.

---

## 🛡️ Admin Role & Responsibilities (Admin Portal)

In the **Admin Portal**, administrators manage store operations and keep the customer storefront synchronized with backend services:

1. **Authentication & Access Control**
   - Logs in through the secured Admin Login interface using authorized admin credentials validated by the backend auth service.

2. **Catalog & Product Lifecycle Management**
   - **Add New Products:** Publishes new items with titles, descriptions, prices, categories, and stock quantities so they immediately appear on the customer storefront.
   - **Edit & Restock:** Updates product pricing, modifies descriptions, or replenishes inventory counts when items sell out.
   - **Remove Discontinued Items:** Deletes outdated or unavailable products from the active catalog.

3. **Order Processing & Fulfillment**
   - Monitors incoming orders placed by customers on the storefront.
   - Reviews customer shipping information and order line items.
   - Updates order and shipment statuses throughout the fulfillment lifecycle (e.g., *Pending → Confirmed → Shipped → Delivered*), triggering real-time status updates back to the customer.

4. **Storefront Verification**
   - Uses the **View Store** shortcut in the portal to inspect live storefront updates and verify that catalog changes render properly for shoppers.

---

## 🔄 End-to-End System Workflow

```text
[Admin Portal] ──(1. Create/Update Products)──► [NestJS Microservices] ◄──(2. Browse & Order)── [Customer Storefront]
       │                                                  │                                              ▲
       └──────────(3. Update Shipment Status)─────────────┴──────────(4. Live Order Tracking)────────────┘
