# TruthBeTold - AI-Powered Misinformation Detection System

## Overview

TruthBeTold is a real-time crisis response platform that uses AI-powered agents to verify claims and combat misinformation during emergency situations. The system accepts claims submitted by users, processes them through multiple AI verification agents, and presents verified information through a public portal and administrative dashboard. The application targets rapid information consumption during crisis scenarios with an emphasis on clarity, transparency, and trust-building through visible verification processes.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool and development server.

**UI Component Library**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling. The design system follows a "New York" style variant with custom theming optimized for crisis communication.

**Design Philosophy**: System-based approach drawing from Material Design and government emergency portals. Focus on rapid information consumption with a goal of users grasping verification status in under 3 seconds. Uses Inter as primary font and Source Sans Pro for data displays.

**State Management**: TanStack Query (React Query) for server state management with built-in caching and real-time refetch capabilities. Local component state managed with React hooks.

**Routing**: Wouter for lightweight client-side routing with four main routes:
- Home (landing/hero page)
- Dashboard (claim submission and monitoring)
- Portal (public verification viewing)
- Admin (system performance monitoring)

**Real-time Updates**: Implemented through polling via React Query's `refetchInterval` option (5-10 second intervals) rather than WebSockets.

### Backend Architecture

**Runtime**: Python Flask REST API server on port 5001. Vite frontend proxies API requests to Flask.

**Framework**: Flask with CORS support, running behind the Vite development server proxy.

**Data Layer**: In-memory storage (`MemStorage` class) in Python implementing a similar interface to the TypeScript version. Supports all CRUD operations for claims, verifications, activities, and sources.

**API Design**: RESTful endpoints following resource-based patterns:
- `/api/stats` - Dashboard statistics
- `/api/trust-cards` - Verified claims with filtering
- `/api/agent-activity` - AI agent processing logs
- `/api/claims` - Claim CRUD operations
- `/api/claims/recent` - Recent claims feed
- `/api/news` - Crisis-related news aggregation

**Development**: Run with `npm run dev` which starts both Vite frontend (port 5000) and Flask API (port 5001) concurrently.

### AI Verification System

**Framework**: CrewAI (Python library) for multi-agent orchestration.

**Multi-Agent Architecture**: Three specialized CrewAI agents work in sequence:

1. **Data Collection Agent**: Identifies relevant search terms and data points to verify claims. Uses DuckDuckGo instant answers API for fact gathering.
2. **Fact Verification Agent**: Cross-references claims against collected evidence to determine VALID/INVALID verdict with credibility scores.
3. **Contextual Explanation Agent**: Provides human-readable explanations and public guidance for verified claims.

**AI Provider**: Google Gemini 2.0 Flash via CrewAI's native LLM wrapper. Requires `GOOGLE_API_KEY` environment variable.

**Verification Flow**:
- Claims submitted → stored with "under_review" status
- Asynchronous processing through all three CrewAI agents
- Each agent returns JSON-structured results
- Results aggregated into credibility score (0-100)
- Final status: verified (score >= 60) or false (score < 60)
- Activity logs created at each verification stage
- Sources gathered from web searches are attached to verification results

**Design Rationale**: The CrewAI multi-agent approach allows specialization and transparency. Each agent focuses on a specific verification aspect, making the process auditable and easier to improve incrementally. Using Gemini 2.0 Flash provides fast, cost-effective inference suitable for real-time crisis response scenarios.

### Data Schema

**Core Entities**:

- **Claims**: The central entity representing information to be verified. Includes text, category (disaster/health/social), status, credibility score, and timestamps.

- **Verifications**: Results from each AI agent's analysis, stored as JSONB to accommodate flexible result structures. Links to parent claim and includes confidence scores.

- **Sources**: Trusted information sources (government, news, social media) with reliability ratings. Used by agents to cross-reference claims.

- **Agent Activities**: Audit trail of all agent actions with metadata, status, and claim associations.

**Derived Structures**:

- **TrustCards**: Composite view joining claims, verifications, sources, and summaries for public display
- **DashboardStats**: Aggregated metrics for admin monitoring

**Schema Strategy**: The PostgreSQL schema is defined using Drizzle ORM but currently unused. The in-memory storage mirrors this structure, allowing for seamless database migration when needed.

### Styling System

**CSS Framework**: Tailwind CSS with extensive customization through CSS variables for theming.

**Color System**: HSL-based color tokens supporting light/dark modes:
- Verification status colors (verified green, disputed yellow, false red, under_review blue)
- Semantic colors (primary, secondary, destructive, muted, accent)
- Elevation system using subtle rgba overlays

**Spacing**: Consistent Tailwind spacing units (2, 4, 6, 8, 12, 16) for predictable layouts.

**Interactive States**: Custom `hover-elevate` and `active-elevate` classes for depth feedback on user interactions.

**Responsive Design**: Mobile-first approach with breakpoints at 768px (md) and 1024px (lg). Grid layouts adjust from 1 column (mobile) to 2-4 columns (desktop).

## External Dependencies

### AI Services

- **Google Gemini API**: Gemini 2.0 Flash model for all CrewAI agent operations (data collection, fact verification, contextual explanation). Requires `GOOGLE_API_KEY` environment variable.
- **CrewAI Framework**: Python library for multi-agent AI orchestration with native Gemini support.
- **DuckDuckGo Instant Answers API**: Free web search for fact-gathering during verification.

### Database (Prepared but Inactive)

- **Neon Serverless PostgreSQL**: Configured via `@neondatabase/serverless` driver and Drizzle ORM but not currently in use. Migration path exists through `drizzle.config.ts` and schema definitions in `shared/schema.ts`. Requires `DATABASE_URL` environment variable when activated.

### UI Component Libraries

- **Radix UI**: Headless component primitives for accessible, unstyled UI components (dialogs, dropdowns, tabs, etc.)
- **Lucide React**: Icon library for consistent iconography
- **date-fns**: Date formatting and manipulation

### Development Tools

- **Vite**: Frontend build tool and dev server with HMR
- **esbuild**: Server bundling for production builds
- **tsx**: TypeScript execution for development server
- **Wouter**: Lightweight routing library
- **React Hook Form**: Form state management with Zod schema validation

### Session Management (Prepared)

- **Express Session**: Session middleware configured with `connect-pg-simple` for PostgreSQL session storage (inactive until database is enabled)

### Design Resources

- **Google Fonts CDN**: Inter and Source Sans Pro font families
- **Stock Images**: Hero image stored in `attached_assets/stock_images/`