# Express Book Reviews

A REST API for an online bookstore built with Node.js and Express.

## Features
- Retrieve the complete book catalog.
- Search for books by ISBN, author, or title.
- Retrieve reviews for a book.
- Register users and log in with JSON Web Tokens (JWT).
- Add or update reviews for a book using authenticated requests.
- Delete a user's review using an authenticated request.

## Setup
```bash
cd final_project
npm install
npm start
```

The server listens on port 5000 by default.

## API routes
- `GET /` — all books
- `GET /isbn/:isbn` — book by ISBN
- `GET /author/:author` — books by author
- `GET /title/:title` — books by title
- `GET /review/:isbn` — reviews for a book
- `POST /register` — register a user
- `POST /customer/login` — log in and receive a JWT
- `PUT /customer/auth/review/:isbn` — add/update the authenticated user's review
- `DELETE /customer/auth/review/:isbn` — delete the authenticated user's review

The provided `router/booksdb.js` file is the source of book data.
