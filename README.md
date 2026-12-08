# The Boba Lab

A front-end website for a fictional bubble tea shop, built with plain HTML, CSS, and JavaScript (no framework, no backend). Visitors browse the menu, customise each drink, fill a cart, apply promo codes, and go through a mock checkout.

**Live site:** https://chandrarst.github.io/TheBobaLab/

Built by Dhivie Chandra Rustandi for an elective Digital Marketing course at Universitas Multimedia Nusantara.

## Pages

| Page | What it shows |
|---|---|
| `index.html` | Hero slider, brand pillars, four signature drinks, a three-step ordering guide, and an events call to action |
| `order.html` | The full menu with search and category filters, the customisation dialog, the cart, and checkout |
| `about.html` | Brand story, timeline, and core values |
| `contact.html` | Contact details, opening hours, a contact form, and the address |
| `404.html` | Not-found page |

## Features

- **Drink customisation:** each drink has its own ice, sweetness, and topping options, plus a quantity stepper; the price updates as you choose.
- **Cart:** items with the same options are merged, quantities can be changed in the cart, and the subtotal, delivery fee (Rp 8,000), discount, and total update live. On phones and tablets a bar at the bottom of the screen shows the item count and total and jumps to the cart.
- **Promo codes:** `BOBALAB10` takes 10% off, `LABFREESHIP` removes the delivery fee.
- **Mock checkout:** QRIS, bank transfer, or cash on delivery/pickup, followed by an animated order confirmation with a generated order number. Nothing is sent or charged.
- **Offline support:** a service worker caches the pages and images and offers a refresh banner when a new version is deployed.
- **Polish:** loading screen, scroll animations, a responsive layout with a mobile menu, and a hidden easter egg on the home page.

The contact form is a placeholder and does not send messages. Prices are in Indonesian rupiah (IDR).

## Project structure

```text
.
├── index.html, order.html, about.html, contact.html, 404.html
├── service-worker.js     # Offline cache; stays at the root so it controls every page
├── css/
│   └── style.css
├── js/
│   └── script.js         # Slider, navigation, cart, checkout, promo codes, service worker registration
└── assets/
    └── images/           # Product photos (WebP), logo, favicon
```

## Running locally

Serve the folder over HTTP, because service workers do not run from `file://`:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.
