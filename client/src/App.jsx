import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [token, setToken] = useState(localStorage.getItem('ecom_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('ecom_user')) || null);
  const [view, setView] = useState('shop'); // 'shop' | 'cart' | 'orders' | 'admin' | 'auth'

  // Auth State
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authData, setAuthData] = useState({ name: '', email: '', password: '', role: 'user' });

  // Store & Cart States
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(JSON.parse(localStorage.getItem('ecom_cart')) || []);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [shippingAddress, setShippingAddress] = useState('');

  // Admin New Product State
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price: '',
    category: 'Electronics',
    stock: 10,
    image_url: '',
  });

  const authHeader = { headers: { Authorization: `Bearer ${token}` } };

  // Fetch Products
  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${API_URL}/products`);
      setProducts(res.data);
    } catch (err) {
      console.error('Error fetching products');
    }
  };

  // Fetch Orders
  const fetchOrders = async () => {
    if (!token) return;
    try {
      const res = await axios.get(`${API_URL}/orders`, authHeader);
      setOrders(res.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 400) handleLogout();
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (token) fetchOrders();
  }, [token]);

  useEffect(() => {
    localStorage.setItem('ecom_cart', JSON.stringify(cart));
  }, [cart]);

  // Auth Submit
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (isLogin) {
        const res = await axios.post(`${API_URL}/auth/login`, {
          email: authData.email,
          password: authData.password,
        });
        localStorage.setItem('ecom_token', res.data.token);
        localStorage.setItem('ecom_user', JSON.stringify(res.data.user));
        setToken(res.data.token);
        setUser(res.data.user);
        setView(res.data.user.role === 'admin' ? 'admin' : 'shop');
      } else {
        await axios.post(`${API_URL}/auth/register`, authData);
        setIsLogin(true);
        alert('Account created successfully! Please login.');
      }
      setAuthData({ name: '', email: '', password: '', role: 'user' });
    } catch (err) {
      if (!err.response) {
        setAuthError('Backend server is not running! Run "node index.js" in server folder.');
      } else {
        setAuthError(err.response.data?.message || 'Authentication failed');
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('ecom_token');
    localStorage.removeItem('ecom_user');
    setToken('');
    setUser(null);
    setOrders([]);
    setView('shop');
  };

  // Cart Actions
  const addToCart = (product) => {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      setCart(cart.map((item) => (item.id === product.id ? { ...item, qty: item.qty + 1 } : item)));
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
  };

  const updateQty = (id, delta) => {
    setCart(
      cart
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const cartTotal = cart.reduce((sum, item) => sum + Number(item.price) * item.qty, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  // Checkout Order
  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!token) {
      alert('Please login first to place your order!');
      setView('auth');
      return;
    }
    if (!shippingAddress.trim()) return;
    try {
      await axios.post(
        `${API_URL}/orders`,
        { items: cart, total_amount: cartTotal, shipping_address: shippingAddress },
        authHeader
      );
      setCart([]);
      setShippingAddress('');
      fetchOrders();
      alert('Order placed successfully!');
      setView('orders');
    } catch (err) {
      alert('Error placing order');
    }
  };

  // Admin: Add Product
  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/products`, newProduct, authHeader);
      setNewProduct({ name: '', description: '', price: '', category: 'Electronics', stock: 10, image_url: '' });
      fetchProducts();
      alert('Product added!');
    } catch (err) {
      alert('Admin access required to add products');
    }
  };

  // Admin: Delete Product
  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await axios.delete(`${API_URL}/products/${id}`, authHeader);
    fetchProducts();
  };

  // Admin: Update Order Tracking Status
  const handleOrderStatus = async (orderId, status) => {
    await axios.put(`${API_URL}/orders/${orderId}/status`, { status }, authHeader);
    fetchOrders();
  };

  // Filtered Products
  const categories = ['All', ...new Set(products.map((p) => p.category || 'General'))];
  const filteredProducts = products.filter((p) => {
    const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="ecom-app">
      {/* NAVBAR */}
      <header className="navbar">
        <div className="brand" onClick={() => setView('shop')}>
          🛍️ Thiranex<span>Store</span>
        </div>
        <nav className="nav-links">
          <button className={view === 'shop' ? 'active' : ''} onClick={() => setView('shop')}>
            Shop
          </button>
          <button className={view === 'cart' ? 'active' : ''} onClick={() => setView('cart')}>
            Cart ({cartCount})
          </button>
          {token && (
            <button className={view === 'orders' ? 'active' : ''} onClick={() => setView('orders')}>
              {user?.role === 'admin' ? 'All Orders' : 'My Orders'}
            </button>
          )}
          {user?.role === 'admin' && (
            <button className={view === 'admin' ? 'active admin-btn' : 'admin-btn'} onClick={() => setView('admin')}>
              Admin Panel
            </button>
          )}
          {!token ? (
            <button className="btn-login" onClick={() => setView('auth')}>
              Login / Register
            </button>
          ) : (
            <div className="user-pill">
              <span>{user?.name} ({user?.role})</span>
              <button onClick={handleLogout} className="btn-logout">Logout</button>
            </div>
          )}
        </nav>
      </header>

      {/* 1. AUTH VIEW */}
      {view === 'auth' && (
        <div className="auth-wrapper">
          <div className="auth-card">
            <h2>{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
            <p className="subtitle">Thiranex E-Commerce Portal</p>
            {authError && <div className="error-msg">{authError}</div>}
            <form onSubmit={handleAuthSubmit}>
              {!isLogin && (
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={authData.name}
                  onChange={(e) => setAuthData({ ...authData, name: e.target.value })}
                  required
                />
              )}
              <input
                type="email"
                placeholder="Enter your email address"
                value={authData.email}
                onChange={(e) => setAuthData({ ...authData, email: e.target.value })}
                required
              />
              <div className="password-box">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={isLogin ? 'Enter your password' : 'Create a password'}
                  value={authData.password}
                  onChange={(e) => setAuthData({ ...authData, password: e.target.value })}
                  required
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {!isLogin && (
                <select
                  value={authData.role}
                  onChange={(e) => setAuthData({ ...authData, role: e.target.value })}
                >
                  <option value="user">Register as Customer (User)</option>
                  <option value="admin">Register as Store Manager (Admin)</option>
                </select>
              )}
              <button type="submit" className="btn-primary">
                {isLogin ? 'Login' : 'Register'}
              </button>
            </form>
            <p className="toggle-text">
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <span onClick={() => { setIsLogin(!isLogin); setAuthError(''); }}>
                {isLogin ? 'Register' : 'Login'}
              </span>
            </p>
          </div>
        </div>
      )}

      {/* 2. PRODUCT CATALOG VIEW */}
      {view === 'shop' && (
        <main className="container">
          <div className="shop-controls">
            <div className="category-tabs">
              {categories.map((cat) => (
                <button
                  key={cat}
                  className={categoryFilter === cat ? 'active' : ''}
                  onClick={() => setCategoryFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <input
              type="text"
              className="search-bar"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="product-grid">
            {filteredProducts.map((product) => (
              <div key={product.id} className="product-card">
                <img
                  src={product.image_url || 'https://via.placeholder.com/300x200?text=Product'}
                  alt={product.name}
                />
                <div className="product-info">
                  <span className="cat-badge">{product.category}</span>
                  <h3>{product.name}</h3>
                  <p className="desc">{product.description}</p>
                  <div className="product-footer">
                    <span className="price">₹{Number(product.price).toLocaleString()}</span>
                    <button onClick={() => addToCart(product)} className="btn-add">
                      + Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {/* 3. CART & CHECKOUT VIEW */}
      {view === 'cart' && (
        <main className="container">
          <h2>Shopping Cart</h2>
          {cart.length === 0 ? (
            <div className="empty-box">
              <p>Your cart is empty.</p>
              <button className="btn-primary" onClick={() => setView('shop')}>Continue Shopping</button>
            </div>
          ) : (
            <div className="cart-layout">
              <div className="cart-items">
                {cart.map((item) => (
                  <div key={item.id} className="cart-row">
                    <img src={item.image_url || 'https://via.placeholder.com/80'} alt={item.name} />
                    <div className="cart-details">
                      <h4>{item.name}</h4>
                      <p>₹{Number(item.price).toLocaleString()} each</p>
                    </div>
                    <div className="qty-controls">
                      <button onClick={() => updateQty(item.id, -1)}>-</button>
                      <span>{item.qty}</span>
                      <button onClick={() => updateQty(item.id, 1)}>+</button>
                    </div>
                    <div className="row-total">₹{(Number(item.price) * item.qty).toLocaleString()}</div>
                  </div>
                ))}
              </div>

              <form className="checkout-box" onSubmit={handleCheckout}>
                <h3>Order Summary</h3>
                <div className="summary-line">
                  <span>Items ({cartCount}):</span>
                  <strong>₹{cartTotal.toLocaleString()}</strong>
                </div>
                <div className="summary-line">
                  <span>Delivery:</span>
                  <span className="free">FREE</span>
                </div>
                <hr />
                <div className="summary-line total">
                  <span>Total Payable:</span>
                  <strong>₹{cartTotal.toLocaleString()}</strong>
                </div>
                <textarea
                  placeholder="Enter full shipping address *"
                  rows="3"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  required
                />
                <button type="submit" className="btn-primary">
                  Place Order
                </button>
              </form>
            </div>
          )}
        </main>
      )}

      {/* 4. ORDER TRACKING VIEW */}
      {view === 'orders' && (
        <main className="container">
          <h2>{user?.role === 'admin' ? 'Customer Orders & Tracking' : 'My Orders & Tracking'}</h2>
          {orders.length === 0 ? (
            <p className="empty-box">No orders placed yet.</p>
          ) : (
            <div className="orders-list">
              {orders.map((order) => {
                const parsedItems = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
                return (
                  <div key={order.id} className="order-card">
                    <div className="order-top">
                      <div>
                        <strong>Order #{order.id}</strong>
                        {order.customer_name && <span> • Customer: {order.customer_name}</span>}
                        <p className="order-date">{new Date(order.created_at).toLocaleString()}</p>
                      </div>
                      <div className="order-status-box">
                        <span className={`status-pill status-${order.status.toLowerCase()}`}>
                          {order.status}
                        </span>
                        {user?.role === 'admin' && (
                          <select
                            value={order.status}
                            onChange={(e) => handleOrderStatus(order.id, e.target.value)}
                          >
                            <option value="Placed">Placed</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        )}
                      </div>
                    </div>
                    <div className="order-items-list">
                      {parsedItems.map((it, idx) => (
                        <span key={idx} className="item-chip">
                          {it.name} × {it.qty}
                        </span>
                      ))}
                    </div>
                    <div className="order-bottom">
                      <span>Address: {order.shipping_address}</span>
                      <strong>Total: ₹{Number(order.total_amount).toLocaleString()}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* 5. ADMIN PRODUCT MANAGEMENT VIEW */}
      {view === 'admin' && user?.role === 'admin' && (
        <main className="container">
          <h2>Admin Panel — Product Management</h2>
          <form className="admin-form" onSubmit={handleAddProduct}>
            <h3>Add New Product</h3>
            <div className="form-grid">
              <input
                type="text"
                placeholder="Product Name *"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                required
              />
              <input
                type="number"
                placeholder="Price (₹) *"
                value={newProduct.price}
                onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                required
              />
              <input
                type="text"
                placeholder="Category (e.g., Electronics, Fashion)"
                value={newProduct.category}
                onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
              />
              <input
                type="number"
                placeholder="Stock Quantity"
                value={newProduct.stock}
                onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
              />
            </div>
            <input
              type="text"
              placeholder="Image URL (optional)"
              value={newProduct.image_url}
              onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
            />
            <textarea
              placeholder="Product Description"
              rows="2"
              value={newProduct.description}
              onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
            />
            <button type="submit" className="btn-primary">+ Add Product</button>
          </form>

          <h3>Existing Store Products ({products.length})</h3>
          <div className="admin-table">
            {products.map((p) => (
              <div key={p.id} className="admin-row">
                <div>
                  <strong>{p.name}</strong> ({p.category}) — ₹{Number(p.price).toLocaleString()}
                </div>
                <button onClick={() => handleDeleteProduct(p.id)} className="btn-delete">
                  Delete
                </button>
              </div>
            ))}
          </div>
        </main>
      )}
    </div>
  );
}

export default App;