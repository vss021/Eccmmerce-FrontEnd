# E-commerce front end

The storefront for an online shop, built with React and Tailwind CSS. **Work in progress:** the pages are designed, but they show sample data and aren't connected to the API yet.

Planned API: [Ecommerce-Back-End](https://github.com/vss021/Ecommerce-Back-End)

## What's here

- Home page with a hero banner, category carousel, product cards and product sliders
- Header with search bar, country picker and dropdown navigation
- Sign-in and sign-up forms with a show/hide password button (layout only, they don't submit)

## Built with

React, Vite, Tailwind CSS 4, React Router, React Slick, React Icons

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Structure

```
src/
  Pages/           Home, sign-in, sign-up, footer
  Pages/homePage/  Sections of the home page
  componnets/      Header, navigation bar, country picker, dropdown
  data/            Sample categories, products and country names
```

## Next steps

- Load products and categories from the API
- Connect sign-in and sign-up
- Add product details, cart and checkout pages
