# NOVA — Product Catalog Storefront

A minimalist, responsive e-commerce product catalog built with **HTML5**, **CSS3**, and **Vanilla JavaScript (ES6+)** for Task 04: Product Catalog with Search & Filter Dashboard.

> *Thoughtfully chosen. Beautifully made.*

## Features

- **Dynamic Catalog from Local JSON** — All 24 products across 5 categories (`Electronics`, `Fashion`, `Home & Living`, `Accessories`, `Lifestyle`) are loaded from `data/products.json` and rendered dynamically using `map()`, `filter()`, `sort()`, `find()`, and `reduce()`.
- **Real-Time Search** — Case-insensitive search across product name and category with instant results, clear button, and an empty state.
- **Category Filtering & Sorting** — Interactive category tabs and sort dropdown (`Featured`, `Price: Low to High`, `Price: High to Low`, `Highest Rated`, `Newest Arrivals`) that work simultaneously with live search.
- **Product Detail Modal** — Large image, pricing & discount breakdown in INR (`₹`), ratings, reviews, availability status, description, quantity selector, wishlist toggle, and Add to Bag button. Supports close button, click-outside, and `Escape` key with body scroll locking.
- **Shopping Bag & Wishlist Persistence** — Slide-over bag drawer, live counter badges, quantity adjustments, item removal, toast notifications, and `localStorage` persistence.
- **Newsletter Validation & Responsive Layout** — Frontend email validation, sticky blurred navigation, mobile menu, 4/3/2-column responsive grid, and back-to-top button.

## Project Structure

```text
/
  index.html
  css/
    style.css
  js/
    app.js
  data/
    products.json
  assets/
    hero.jpg
  README.md
```

## Run Locally

Because the catalog loads `data/products.json` via `fetch()`, serve the folder over a local HTTP server:

```bash
# Option 1: Node.js
npx serve .

# Option 2: Python 3
python -m http.server 8000
```

Then open `http://localhost:8000` (or the URL printed by `serve`).

## Deploy to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Leave **Framework Preset** as `Other`, **Build Command** empty, and **Output Directory** as `./`.
4. Click **Deploy**.
