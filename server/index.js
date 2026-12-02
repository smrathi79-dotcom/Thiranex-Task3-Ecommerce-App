const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Middleware: Verify User Token
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Access Denied' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(400).json({ message: 'Invalid Token' });
  }
};

// Middleware: Verify Admin Role
const verifyAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// 1. Register (Supports user or admin role)
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    const hashed = await bcrypt.hash(password, 10);
    const userRole = role === 'admin' ? 'admin' : 'user';
    await db.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashed, userRole]
    );
    res.status(201).json({ message: 'Registered successfully' });
  } catch (err) {
    res.status(400).json({ message: 'Email already exists or registration error' });
  }
});

// 2. Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(404).json({ message: 'User not found' });

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user.id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// 3. Get All Products (Public)
app.get('/api/products', async (req, res) => {
  const [products] = await db.query('SELECT * FROM products ORDER BY created_at DESC');
  res.json(products);
});

// 4. Add Product (Admin Only)
app.post('/api/products', verifyToken, verifyAdmin, async (req, res) => {
  const { name, description, price, category, stock, image_url } = req.body;
  const [result] = await db.query(
    'INSERT INTO products (name, description, price, category, stock, image_url) VALUES (?, ?, ?, ?, ?, ?)',
    [name, description, price, category || 'General', stock || 10, image_url || 'https://via.placeholder.com/300']
  );
  res.status(201).json({ id: result.insertId, message: 'Product added' });
});

// 5. Delete Product (Admin Only)
app.delete('/api/products/:id', verifyToken, verifyAdmin, async (req, res) => {
  await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
  res.json({ message: 'Product deleted' });
});

// 6. Place Order (User Checkout)
app.post('/api/orders', verifyToken, async (req, res) => {
  const { items, total_amount, shipping_address } = req.body;
  const [result] = await db.query(
    'INSERT INTO orders (user_id, items, total_amount, shipping_address) VALUES (?, ?, ?, ?)',
    [req.user.id, JSON.stringify(items), total_amount, shipping_address]
  );
  res.status(201).json({ id: result.insertId, message: 'Order placed successfully' });
});

// 7. Get Orders (User sees own orders; Admin sees all orders)
app.get('/api/orders', verifyToken, async (req, res) => {
  if (req.user.role === 'admin') {
    const [orders] = await db.query(
      'SELECT orders.*, users.name AS customer_name FROM orders JOIN users ON orders.user_id = users.id ORDER BY orders.created_at DESC'
    );
    return res.json(orders);
  }
  const [orders] = await db.query(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id]
  );
  res.json(orders);
});

// 8. Update Order Status (Admin Only - for Order Tracking)
app.put('/api/orders/:id/status', verifyToken, verifyAdmin, async (req, res) => {
  const { status } = req.body;
  await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
  res.json({ message: 'Order status updated' });
});

app.listen(process.env.PORT || 5000, () => console.log('E-Commerce Server running on port 5000'));