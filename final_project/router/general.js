const express = require('express');
const axios = require('axios');
const books = require('./booksdb.js');
const { isValid, users } = require('./auth_users.js');

const public_users = express.Router();
const PORT = process.env.PORT || 5000;
const BASE_URL = `http://127.0.0.1:${PORT}`;

// Axios retrieves the supplied JSON-backed catalog through the internal
// catalog endpoint. This keeps the provided booksdb.js as the data source
// while demonstrating async/await with Axios as required by the project.
async function getCatalog() {
  const response = await axios.get(`${BASE_URL}/catalog-data`);
  return response.data;
}

// Internal data endpoint used by the Axios-based handlers.
public_users.get('/catalog-data', (req, res) => {
  return res.status(200).json(books);
});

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

// Retrieve all available books with Axios and async/await.
public_users.get('/', async (req, res) => {
  try {
    const catalog = await getCatalog();
    return res.status(200).json(catalog);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to retrieve books.', error: error.message });
  }
});

// Retrieve a book by ISBN with Axios and async/await.
public_users.get('/isbn/:isbn', async (req, res) => {
  try {
    const catalog = await getCatalog();
    const book = catalog[req.params.isbn];
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    return res.status(200).json(book);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to retrieve book.', error: error.message });
  }
});

// Search books by author (case-insensitive partial match).
public_users.get('/author/:author', async (req, res) => {
  try {
    const catalog = await getCatalog();
    const term = decodeURIComponent(req.params.author).toLowerCase();
    const matches = Object.entries(catalog)
      .filter(([, book]) => book.author.toLowerCase().includes(term))
      .reduce((result, [isbn, book]) => ({ ...result, [isbn]: book }), {});
    if (Object.keys(matches).length === 0) return res.status(404).json({ message: 'No books found for this author.' });
    return res.status(200).json(matches);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to search books.', error: error.message });
  }
});

// Search books by title (case-insensitive partial match).
public_users.get('/title/:title', async (req, res) => {
  try {
    const catalog = await getCatalog();
    const term = decodeURIComponent(req.params.title).toLowerCase();
    const matches = Object.entries(catalog)
      .filter(([, book]) => book.title.toLowerCase().includes(term))
      .reduce((result, [isbn, book]) => ({ ...result, [isbn]: book }), {});
    if (Object.keys(matches).length === 0) return res.status(404).json({ message: 'No books found for this title.' });
    return res.status(200).json(matches);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to search books.', error: error.message });
  }
});

// Retrieve all reviews for a specific book.
public_users.get('/review/:isbn', async (req, res) => {
  try {
    const catalog = await getCatalog();
    const book = catalog[req.params.isbn];
    if (!book) return res.status(404).json({ message: 'Book not found.' });
    return res.status(200).json(book.reviews || {});
  } catch (error) {
    return res.status(500).json({ message: 'Unable to retrieve reviews.', error: error.message });
  }
});

module.exports.general = public_users;
