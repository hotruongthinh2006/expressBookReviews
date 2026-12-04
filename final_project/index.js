const express = require('express');
const jwt = require('jsonwebtoken');
const session = require('express-session');
const customer_routes = require('./router/auth_users.js').authenticated;
const genl_routes = require('./router/general.js').general;

const app = express();
app.use(express.json());

app.use('/customer', session({
  secret: 'fingerprint_customer',
  resave: false,
  saveUninitialized: false,
}));

// Verify a bearer token for protected customer routes.
app.use('/customer/auth/*', (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authorization token is required.' });

  try {
    req.user = jwt.verify(token, 'books_review_secret');
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
});

const PORT = process.env.PORT || 5000;
app.use('/customer', customer_routes);
app.use('/', genl_routes);

app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
