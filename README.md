# Selvi Fireworks Industries — Website

Website for Selvi Fireworks Industries, a fireworks manufacturer in Sivakasi, Tamil Nadu. Customers can browse products, book an order, get a bill with a UPI QR code and track the order. The shop manages orders from an admin page.

Built with plain HTML, CSS and JavaScript. No framework, no build step, nothing to install.

> **Note:** this is a front-end demo. Orders, accounts and admin changes are saved only in the browser (`localStorage`). There is no server or database, so orders placed on one device do not appear on another.

## Run it

You need Python 3 (or any other static file server).

```bash
git clone https://github.com/balaji00370/selvi-fireworks.git
cd selvi-fireworks
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Pages

| Page | What it does |
| --- | --- |
| `index.html` | Home: posters, collections, customer reviews |
| `products.html` | Product catalogue |
| `about.html` | About the company |
| `gallery.html` | Product photos |
| `contact.html` | Contact details and enquiry form |
| `login.html` | Sign up and log in |
| `account.html` | Customer account |
| `booknow.html` | Price list and order booking |
| `bill.html` | Bill with UPI QR, print and PDF download |
| `vieworders.html` | Order tracking and reviews |
| `admin.html` | Orders, products, gallery and sales dashboard |
| `printfile.html` | Print view for dispatch files |
| `payment.html` | Old address; redirects to Book Now |

## How an order works

1. The customer logs in, chooses products on **Book Now** and enters delivery details.
2. **Confirm Order & Get Bill** creates the order and opens the bill.
3. The customer pays by UPI using the QR code on the bill.
4. The admin marks the payment received, then moves the order through packing and transport.
5. The customer tracks it on **View Orders** and can add a review after it arrives.

In demo mode, the sign-up code (OTP) is shown on the screen instead of being sent by SMS.

## Project layout

```
*.html            pages
assets/css/       styles (lemon.css is the current theme and loads last)
assets/js/        scripts
assets/images/    logos, banners and product photos
```

- The site is light mode only.
- Phone and tablet fixes go in `assets/css/mobile.css`.
- After editing a CSS or JS file, raise its `?v=` number in the pages that use it.
- The videos on the About page are not in this repository because of their size. Add them to `assets/videos/`.

## Before going live

- Add a server and database for orders and accounts.
- Replace the demo admin login with real authentication.
- Check that payments reach the UPI ID on the bill.
