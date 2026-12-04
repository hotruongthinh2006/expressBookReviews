const express = require('express');
const jwt = require('jsonwebtoken');
let books = require('./booksdb.js');
const regd_users = express.Router();

let users = [];

const isValid = (username) => users.some(user => user.username === username);

const authenticatedUser = (username, password) =>
  users.some(user => user.username === username && user.password === password);

// Registered users can log in and receive a JWT.
regd_users.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }
  if (!authenticatedUser(username, password)) {
    return res.status(401).json({ message: 'Invalid username or password.' });
  }
  const accessToken = jwt.sign({ username }, 'books_review_secret', { expiresIn: '1h' });
  return res.status(200).json({ message: 'Login successful.', accessToken });
});

// Add or update a review for a book. Authentication is enforced in index.js.
regd_users.put('/auth/review/:isbn', (req, res) => {
  const isbn = req.params.isbn;
  const book = books[isbn];
  if (!book) return res.status(404).json({ message: 'Book not found.' });

  const username = req.user.username;
  const review = req.body && req.body.review;
  if (typeof review !== 'string' || !review.trim()) {
    return res.status(400).json({ message: 'A non-empty review is required.' });
  }

  book.reviews[username] = review.trim();
  return res.status(200).json({ message: 'Review added/updated successfully.', reviews: book.reviews });
});

// Delete the authenticated user's review for a book.
regd_users.delete('/auth/review/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ message: 'Book not found.' });

  const username = req.user.username;
  if (!Object.prototype.hasOwnProperty.call(book.reviews, username)) {
    return res.status(404).json({ message: 'No review found for this user.' });
  }

  delete book.reviews[username];
  return res.status(200).json({ message: 'Review deleted successfully.', reviews: book.reviews });
});

module.exports.authenticated = regd_users;
module.exports.isValid = isValid;
module.exports.users = users;
