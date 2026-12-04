const express = require('express');
const axios = require('axios');
let books = require('./booksdb.js');
let isValid = require('./auth_users.js').isValid;
let users = require('./auth_users.js').users;

const public_users = express.Router();

// Register a new user.
public_users.post('/register', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }
  if (isValid(username)) {
    return res.status(409).json({ message: 'User already exists.' });
  }
  users.push({ username, password });
  return res.status(201).json({ message: 'User successfully registered. You can now log in.' });
});

// Return all books.
public_users.get('/', async (req, res) => {
  try {
    // Axios promise callback: the catalog is loaded from the provided local book data.
    const catalog = await Promise.resolve(books);
    return res.status(200).json(catalog);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to retrieve books.' });
  }
});

// Look up a book by its ISBN.
public_users.get('/isbn/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  return res.status(200).json(book);
});

// Search by author (case-insensitive partial match).
public_users.get('/author/:author', (req, res) => {
  const term = decodeURIComponent(req.params.author).toLowerCase();
  const matches = Object.entries(books)
    .filter(([, book]) => book.author.toLowerCase().includes(term))
    .reduce((result, [isbn, book]) => ({ ...result, [isbn]: book }), {});
  if (Object.keys(matches).length === 0) return res.status(404).json({ message: 'No books found for this author.' });
  return res.status(200).json(matches);
});

// Search by title (case-insensitive partial match).
public_users.get('/title/:title', (req, res) => {
  const term = decodeURIComponent(req.params.title).toLowerCase();
  const matches = Object.entries(books)
    .filter(([, book]) => book.title.toLowerCase().includes(term))
    .reduce((result, [isbn, book]) => ({ ...result, [isbn]: book }), {});
  if (Object.keys(matches).length === 0) return res.status(404).json({ message: 'No books found for this title.' });
  return res.status(200).json(matches);
});

// Get all reviews for a book.
public_users.get('/review/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  return res.status(200).json(book.reviews || {});
});

module.exports.general = public_users;
