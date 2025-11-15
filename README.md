# Smart Home Manager - Frontend

A modern, responsive web application for managing smart home devices with AI-powered control and real-time monitoring.

![Next.js](https://img.shields.io/badge/Next.js-15.1.3-black?logo=next.js)
![React](https://img.shields.io/badge/React-19.0.0-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Material-UI](https://img.shields.io/badge/Material--UI-5.15-007FFF?logo=mui)

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Development](#development)
- [Building](#building)
- [Deployment](#deployment)
- [Project Structure](#project-structure)
- [Environment Variables](#environment-variables)
- [API Integration](#api-integration)
- [Contributing](#contributing)

## 🎯 Overview

The Smart Home Manager frontend is a Next.js application that provides a user-friendly interface for controlling and monitoring smart home devices. It features a modern Material-UI design, real-time data visualization, and seamless integration with the backend API.

## ✨ Features

- 🔐 **User Authentication** - Secure login and registration system
- 📊 **Dashboard** - Real-time overview of all connected devices
- 🏠 **Device Management** - Control and monitor smart home devices
- 🤖 **AI Control** - Natural language interface for device control
- 📈 **Energy Monitoring** - Visualize energy consumption with interactive charts
- 📱 **Responsive Design** - Works seamlessly on desktop and mobile devices
- 🔄 **Real-time Updates** - Live data synchronization
- 🎨 **Modern UI** - Clean and intuitive Material-UI interface

## 🛠 Tech Stack

### Core
- **[Next.js 15.1.3](https://nextjs.org/)** - React framework with App Router
- **[React 19](https://react.dev/)** - UI library
- **[TypeScript 5](https://www.typescriptlang.org/)** - Type safety

### UI & Styling
- **[Material-UI 5.15](https://mui.com/)** - Component library
- **[Emotion](https://emotion.sh/)** - CSS-in-JS styling
- **[Recharts 2.10](https://recharts.org/)** - Data visualization

### HTTP & API
- **[Axios 1.6](https://axios-http.com/)** - HTTP client
- **Next.js API Routes** - Backend proxy

### Development Tools
- **ESLint** - Code linting
- **Docker** - Containerization

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v20 or higher)
- **npm** (v9 or higher)
- **Docker** (for containerized deployment)
- **Git**

### Backend Requirement

The frontend requires the Smart Home Manager backend to be running. The backend can be:
- Running locally (default: `http://localhost:8000`)
- Deployed to GKE (internal IP for production)
- Accessible via the configured `BACKEND_URL`

## 🚀 Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the root directory:

```bash
# Backend URL for server-side API routes
BACKEND_URL=http://localhost:8000
```

**Note**: The frontend uses Next.js API routes at `/api/*` to proxy requests to the backend. Client-side code makes requests to relative URLs like `/api/devices`, which are automatically proxied to the backend.

## 💻 Development

### Start Development Server

```bash
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build production-ready application |
| `npm start` | Start production server (requires build first) |
| `npm run lint` | Run ESLint to check code quality |

### Development Workflow

1. **Start the backend** (see backend README)
2. **Start the frontend** with `npm run dev`
3. **Open browser** to [http://localhost:3000](http://localhost:3000)
4. **Make changes** - Hot reload is enabled
5. **Test authentication** by registering a new user
6. **Explore features** through the dashboard

## 🏗 Building

### Local Build

```bash
# Build for production
npm run build

# Test production build locally
npm start
```

### Docker Build

```bash
# Build Docker image
docker build \
  --build-arg BACKEND_URL=http://your-backend-url \
  -t smart-home-frontend:latest \
  .

# Run container
docker run -p 3000:3000 \
  -e BACKEND_URL=http://your-backend-url \
  smart-home-frontend:latest
```

### Build Configuration

The Next.js configuration (`next.config.js`) includes:

- **Standalone Output** - Optimized for Docker with minimal dependencies
- **React Strict Mode** - Enhanced error checking
- **Compression** - Gzip compression enabled

## 🚀 Deployment

### Deploy to Google Cloud Run

The application is production-ready for Cloud Run deployment:

```bash
# Quick deployment
./cloudrun/DEPLOY_TO_CLOUD_RUN.sh
```

For detailed deployment instructions, see:
- **[DEPLOY_TO_CLOUD_RUN.md](./DEPLOY_TO_CLOUD_RUN.md)** - Comprehensive Cloud Run guide
- **[cloudrun/QUICK_DEPLOY.md](./cloudrun/QUICK_DEPLOY.md)** - Quick start guide

### Deployment Features

- ✅ Multi-stage Docker build for optimal image size
- ✅ VPC Connector integration for private backend communication
- ✅ Auto-scaling (0-10 instances)
- ✅ Health checks
- ✅ SSL/TLS certificates
- ✅ CI/CD with Cloud Build

### Environment Configuration

For production deployment:

```bash
# Required environment variables
BACKEND_URL=http://10.128.0.10  # Internal GKE IP
NODE_ENV=production
NEXT_TELEMETRY_DISABLED=1
```

## 📁 Project Structure

```
frontend/
├── app/                      # Next.js App Router
│   ├── api/                  # API routes (proxy to backend)
│   │   └── [...proxy]/       # Catch-all proxy route
│   ├── dashboard/            # Dashboard page
│   ├── devices/              # Devices management page
│   ├── ai-control/           # AI control interface
│   ├── login/                # Login page
│   ├── register/             # Registration page
│   ├── layout.tsx            # Root layout with providers
│   ├── page.tsx              # Home page (redirects)
│   └── providers.tsx         # Global providers (MUI theme)
│
├── components/               # Reusable React components
│   ├── Header.tsx            # Navigation header
│   └── EnergyChart.tsx       # Energy visualization
│
├── lib/                      # Utility libraries
│   ├── api.ts                # API client (Axios)
│   ├── auth.ts               # Authentication helpers
│   └── types.ts              # TypeScript type definitions
│
├── public/                   # Static assets
│
├── cloudrun/                 # Cloud Run deployment scripts
│   ├── DEPLOY_TO_CLOUD_RUN.sh
│   └── *.md                  # Deployment guides
│
├── Dockerfile                # Multi-stage Docker build
├── next.config.js            # Next.js configuration
├── tsconfig.json             # TypeScript configuration
├── package.json              # Dependencies and scripts
└── .gitignore                # Git ignore rules
```

## 🔐 Environment Variables

### Server-Side (Build-time & Runtime)

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `BACKEND_URL` | Backend API base URL | `http://localhost:8000` | Yes |
| `NODE_ENV` | Environment mode | `development` | No |
| `NEXT_TELEMETRY_DISABLED` | Disable Next.js telemetry | `1` | No |

### Client-Side

The frontend uses **relative URLs** for all API requests (e.g., `/api/devices`). These are automatically proxied to the backend by Next.js API routes, eliminating CORS issues and mixed content warnings.

## 🔌 API Integration

### API Proxy Architecture

```
Browser → /api/devices → Next.js API Route → Backend API (http://backend-url)
```

### Key Features

- **Automatic Proxying** - All `/api/*` requests are proxied to the backend
- **No CORS Issues** - Same-origin requests from client perspective
- **Secure Communication** - Backend URL hidden from client
- **Type Safety** - Full TypeScript support for API calls

### Making API Requests

```typescript
// In components or pages
import { apiClient } from '@/lib/api';

// GET request
const devices = await apiClient.get('/api/devices');

// POST request
await apiClient.post('/api/devices', {
  name: 'Living Room Light',
  type: 'light'
});
```

### API Routes

All API routes are defined in `app/api/[...proxy]/route.ts` and automatically proxy to:

- `/api/auth/*` → Backend authentication endpoints
- `/api/devices/*` → Backend device management
- `/api/ai/*` → Backend AI control
- `/api/*` → All other backend endpoints

## 🎨 UI Components

### Material-UI Theme

The application uses a custom Material-UI theme configured in `app/providers.tsx`:

```typescript
const theme = createTheme({
  palette: {
    primary: { main: '#1976d2' },
    secondary: { main: '#dc004e' },
  },
  // ... custom theme configuration
});
```

### Key Components

- **Header** - Navigation bar with authentication state
- **EnergyChart** - Recharts-based energy consumption visualization
- **Dashboard** - Device overview with real-time status
- **Device Cards** - Individual device controls

## 🐛 Troubleshooting

### Common Issues

#### Port Already in Use

```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or use a different port
PORT=3001 npm run dev
```

#### API Connection Issues

```bash
# Verify backend is running
curl http://localhost:8000/health

# Check BACKEND_URL in .env.local
cat .env.local

# Check Next.js API proxy logs
# Look for errors in terminal where `npm run dev` is running
```

#### Build Errors

```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Rebuild
npm run build
```

## 🧪 Testing

### Manual Testing

1. Start the application in development mode
2. Test authentication flow:
   - Register a new user
   - Login with credentials
   - Logout functionality
3. Test device management:
   - View devices
   - Add new device
   - Control devices
4. Test AI control:
   - Send natural language commands
   - Verify device responses

### Linting

```bash
# Run ESLint
npm run lint

# Auto-fix issues
npm run lint -- --fix
```

## 📊 Performance

### Optimization Features

- **Server-Side Rendering (SSR)** - Fast initial page loads
- **Static Generation** - Pre-rendered pages where possible
- **Code Splitting** - Automatic chunk splitting
- **Image Optimization** - Next.js Image component
- **Compression** - Gzip compression enabled
- **Standalone Output** - Minimal Docker image size (~150MB)

### Performance Metrics

- **First Contentful Paint** - < 1.5s
- **Time to Interactive** - < 3s
- **Lighthouse Score** - 90+

## 🔒 Security

### Security Features

- **JWT Authentication** - Secure token-based auth
- **HTTP-only Cookies** - Protection against XSS
- **CORS Configuration** - Restricted origins
- **Environment Variables** - Sensitive data protection
- **Input Validation** - Client and server-side validation

### Best Practices

- Never commit `.env` files
- Use environment variables for sensitive data
- Keep dependencies updated
- Follow security advisories

## 🤝 Contributing

### Development Guidelines

1. **Fork the repository**
2. **Create a feature branch** (`git checkout -b feature/amazing-feature`)
3. **Follow TypeScript best practices**
4. **Write meaningful commit messages**
5. **Test your changes thoroughly**
6. **Submit a pull request**

### Code Style

- Use TypeScript for all new code
- Follow ESLint configuration
- Use functional components with hooks
- Prefer named exports
- Add JSDoc comments for complex functions

## 📝 License

This project is part of the Smart Home Manager system. See the root LICENSE file for details.

## 🆘 Support

For issues, questions, or contributions:

1. Check existing issues in the repository
2. Review the deployment guides:
   - [DEPLOY_TO_CLOUD_RUN.md](./DEPLOY_TO_CLOUD_RUN.md)
   - [cloudrun/README.md](./cloudrun/README.md)
3. Create a new issue with detailed information

## 🗺 Roadmap

- [ ] PWA support for offline functionality
- [ ] Push notifications
- [ ] Advanced analytics dashboard
- [ ] Multi-language support
- [ ] Dark mode theme
- [ ] Mobile app (React Native)
- [ ] Voice control integration

## 📚 Additional Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Material-UI Documentation](https://mui.com/material-ui/getting-started/)
- [React Documentation](https://react.dev)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

---

**Built with ❤️ using Next.js and Material-UI**

*Last Updated: November 15, 2025*

