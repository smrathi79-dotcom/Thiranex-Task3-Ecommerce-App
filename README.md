# ThiranexStore – Full-Stack E-Commerce Web Application

A full-stack **E-Commerce Web Application** built using **React.js, Node.js, Express.js, and MySQL** as part of **Thiranex Internship – Task 3**.

## ✨ Key Features
- **Role-Based Authentication:** Secure registration and login with `bcryptjs` and `JWT` supporting **Customer (`user`)** and **Store Manager (`admin`)** roles.
- **Product Catalog & Filtering:** Browse products by category, search in real time, and view pricing/descriptions.
- **Shopping Cart & Checkout:** Add/remove items, adjust quantities, and place orders with shipping address validation.
- **Order Tracking & Admin Dashboard:** Customers can track order status (*Placed, Shipped, Delivered, Cancelled*); Admins can add/delete products and update order statuses.

## 🛠️ Tech Stack
- **Frontend:** React.js (Vite), HTML5, CSS3, JavaScript (ES6+), Axios
- **Backend:** Node.js, Express.js, JWT, bcryptjs
- **Database:** MySQL

## 🚀 Run Locally
1. Run the SQL schema in MySQL (`thiranex_ecommerce_db`).
2. Navigate to `server/`, run `npm install`, configure `.env`, and run `node index.js`.
3. Navigate to `client/`, run `npm install`, and run `npm run dev`.