<div align="center">

<p align="center">
  <img src="public/banner.png" alt="Banner" width="100%" />
</p>

# 🛒 MyCassa

**Modern Point of Sale System for Restaurants & Cafes**

[![License: PolyForm Shield 1.0.0](https://img.shields.io/badge/License-PolyForm_Shield_1.0.0-blue.svg)](https://polyformproject.org/licenses/shield/1.0.0)
[![Next.js](https://img.shields.io/badge/Next.js-16.2-black)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-blue)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)](https://www.typescriptlang.org/)

[Features](#-features) • [Installation](#-installation) • [Docker](#-docker-deployment) • [Tech Stack](#-tech-stack) • [Contributing](#-contributing)

</div>

---

## 📖 About

**MyCassa** is a modern, full-featured cash register application built with Next.js. Designed specifically for restaurants, cafes, and food service businesses, it provides an intuitive interface for managing orders, customizing ingredients, applying discounts, and processing payments efficiently.

Part of the **MySagra** ecosystem, MyCassa seamlessly integrates with backend services to deliver a complete point-of-sale solution.

## ✨ Features

### 🎯 Core Functionality
- **Order Management** - Create, modify, confirm, cancel, and track orders in real-time
- **Ingredient Customization** - Modify ingredients for each order item with individual per-ingredient surcharges
- **Discounts & Discount Codes** - Apply fixed amount or percentage discounts, or validate discount codes against the backend
- **Payments** - Cash/card payment methods with change calculation and cash drawer opening
- **Daily Orders** - Search the day's orders, with an advanced search (filters) on both desktop and mobile
- **Reprint** - Reprint receipts of existing orders
- **General Closure** - Print the cash register closure report, optionally for a custom time range
- **Cart Persistence** - The cart is kept when switching page or refreshing
- **Order Status Tracking** - Track orders through pending, confirmed, and picked-up states

### ⚙️ Settings
- **Centralized Settings** - Currency, customer/table field requirements, ticket numbers and ordering hours are read from the backend (`GET /v1/settings`) and updated live via SSE
- **Ordering Status** - Header badge showing whether customer ordering is open, scheduled, or closed
- **Printers & Cash Registers** - Configure the cash register and its printers
- **Category Visibility** - Hide categories from the cashier view
- **Default Fields** - Preset customer and table values
- **Appearance** - Theme and language preferences

### 🔐 Security & Authentication
- **Backend Session** - Login through the MySagra API; the session is kept in HTTP-only cookies in sync with the backend token expiry
- **Protected Routes** - `proxy.ts` redirects unauthenticated users from `/cashier` and `/settings` to `/login`
- **User Management** - Multi-user support with individual cashier tracking

### 🎨 User Experience
- **Modern UI** - Built with shadcn/ui components and Radix UI primitives
- **Dark/Light Mode** - Theme switching with next-themes
- **Responsive Design** - Dedicated layouts for desktop/tablet and mobile
- **Installable (PWA)** - Web app manifest and service worker
- **Internationalization** - Italian and English, with language selection also on the login page
- **Usage Guide** - Built-in interactive tutorial
- **Real-time Updates** - Server-Sent Events (SSE) for live order and settings updates
- **Toast Notifications** - User-friendly feedback with Sonner

### 🛠️ Technical Features
- **Backend-for-Frontend (BFF)** - Server Actions for efficient API communication
- **Type Safety** - Full TypeScript implementation with Zod validation
- **Form Management** - React Hook Form with validation
- **Docker Support** - Multi-arch images published to GitHub Container Registry
- **API Proxy** - Seamless backend integration

## 🚀 Installation

### Prerequisites

- **Node.js** 20.x or higher
- **npm** or **yarn**
- Access to MySagra backend API

### Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/MySagra/mycassa.git
   cd mycassa
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```
   
   Update the following variables:
   ```env
   # API Configuration (server-side only)
   API_URL=http://mysagra-api:4300
   
   # Secret used to sign the user session cookie
   JWT_SECRET=your_secure_random_secret_here
   ```
   
   > **Note**: All API calls are made server-side using Server Actions. The `API_URL` environment variable is only accessed server-side.

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   
   Navigate to [http://localhost:3031](http://localhost:3031)

## 🐳 Docker Deployment

MyCassa includes full Docker support for production deployments.

### Prebuilt Image

Images for `linux/amd64` and `linux/arm64` are published on every release:

```bash
docker pull ghcr.io/mysagra/mysagra-mycassa:latest
```

### Using Docker Compose

1. **Ensure you have a `.env` file configured** (see Installation section)

2. **Build and run the container**
   ```bash
   docker-compose up -d
   ```

3. **Access the application**
   
   The application will be available at [http://localhost:3031](http://localhost:3031)

### Docker Configuration

The application uses a multi-stage Dockerfile for optimized builds:
- **Dependencies stage** - Installs npm packages
- **Builder stage** - Builds the Next.js application
- **Runner stage** - Minimal production image

The container exposes port `3031` and reads its configuration from `.env`. Make sure `API_URL` is reachable from inside the container (e.g. by attaching it to the same Docker network as the MySagra backend).

## 🛠️ Tech Stack

### Frontend Framework
- **[Next.js 16](https://nextjs.org/)** - React framework with App Router
- **[React 19](https://reactjs.org/)** - UI library
- **[TypeScript 5](https://www.typescriptlang.org/)** - Type safety

### UI Components & Styling
- **[shadcn/ui](https://ui.shadcn.com/)** - Re-usable component library
- **[Radix UI](https://www.radix-ui.com/)** - Unstyled, accessible components
- **[Tailwind CSS 4](https://tailwindcss.com/)** - Utility-first CSS framework
- **[Lucide React](https://lucide.dev/)** - Icon library

### Forms & Validation
- **[React Hook Form](https://react-hook-form.com/)** - Form state management
- **[Zod](https://zod.dev/)** - Schema validation
- **[@hookform/resolvers](https://github.com/react-hook-form/resolvers)** - Form validation integration

### Internationalization
- **[i18next](https://www.i18next.com/)** / **[react-i18next](https://react.i18next.com/)** - Translations (Italian, English)

### Data Fetching & API
- **[Next.js Server Actions](https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations)** - Server-side data mutations
- **Custom SSE client** (`lib/sse`) - `fetch`-based Server-Sent Events client, robust to proxy chunking

### Utilities
- **[date-fns](https://date-fns.org/)** - Date manipulation
- **[clsx](https://github.com/lukeed/clsx)** - Conditional className utility
- **[tailwind-merge](https://github.com/dcastil/tailwind-merge)** - Merge Tailwind classes
- **[sonner](https://sonner.emilkowal.ski/)** - Toast notifications

## 📁 Project Structure

```
mycassa/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes (auth/me, SSE events)
│   ├── cashier/           # Main cash register page
│   ├── login/             # Authentication page
│   └── settings/          # Settings page
├── components/            # React components
│   ├── cassa/            # Cash register components (cart, dialogs, desktop, mobile, guide…)
│   ├── login/            # Login components
│   ├── settings/         # Settings cards
│   └── ui/               # shadcn/ui components
├── actions/              # Server Actions (BFF layer)
├── lib/                  # Utilities and types
│   ├── cassa/            # Cart, discounts, calculations, validations
│   ├── contexts/         # Settings context
│   ├── i18n/             # i18n setup and locales (it, en)
│   ├── settings/         # Centralized settings types
│   ├── sse/              # SSE client and parser
│   ├── api-types.ts      # API type definitions
│   ├── auth.ts           # Session cookie helpers
│   └── utils.ts          # Helper functions
├── hooks/                # Custom React hooks
├── public/               # Static assets, PWA manifest, service worker
├── proxy.ts              # Route protection
├── Dockerfile            # Docker configuration
└── docker-compose.yml    # Docker Compose configuration
```

## 📜 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server on port 3031 |
| `npm run build` | Build production bundle |
| `npm start` | Start production server on port 3031 |
| `npm run lint` | Run ESLint for code quality |

## 🔧 Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `API_URL` | Backend API URL (server-side only) | `http://mysagra-api:4300` |
| `JWT_SECRET` | Secret used to sign the user session cookie. **Always set it in production**: a built-in fallback is used otherwise | Random string (generate with `openssl rand -base64 32`) |

> **Architecture Note**: All API communication is handled server-side through Next.js Server Actions and API Routes. The backend URL is never exposed to the client.

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. **Fork the repository**
   
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```

3. **Commit your changes**
   ```bash
   git commit -m 'Add some amazing feature'
   ```

4. **Push to the branch**
   ```bash
   git push origin feature/amazing-feature
   ```

5. **Open a Pull Request**

### Development Guidelines

- Follow the existing code style and conventions
- Write meaningful commit messages
- Update documentation for significant changes
- Test your changes thoroughly before submitting
- Ensure TypeScript types are properly defined

## 📄 License

This project is licensed under the **PolyForm Shield License 1.0.0**.

This means:
- ✅ You can use, modify, and distribute this software
- ❌ You cannot use it to provide a product that competes with it

See the [LICENSE.md](LICENSE.md) file for full details.

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/) by Vercel
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Icons from [Lucide](https://lucide.dev/)
- Part of the [MySagra](https://github.com/MySagra) ecosystem

## 📞 Support

If you encounter any issues or have questions:

- 🐛 [Open an issue](https://github.com/MySagra/mycassa/issues)
- 💬 Check existing issues for solutions
- 📧 Contact the MySagra team

---

<div align="center">

**Made with ❤️ by the MySagra Team**

[⬆ Back to Top](#-mycassa)

</div>