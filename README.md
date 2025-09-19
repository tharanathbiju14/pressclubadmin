# Press Club Event Registration Admin Panel

A comprehensive admin panel for managing event registration requests at a Press Club. Built with React, TypeScript, Tailwind CSS, and Supabase.

## Features

- **Admin Authentication**: Secure login system using Supabase Auth
- **Dashboard**: Overview with real-time metrics and statistics
- **Booking Management**: View, approve, reject, and manage booking requests
- **Event Management**: CRUD operations for events with hall/time slot assignments
- **Hall Management**: Manage conference halls and their time slots
- **Analytics**: Reports and data export (CSV/PDF)
- **Audit Logging**: Complete action history tracking
- **Real-time Updates**: Live updates using Supabase Realtime
- **Responsive Design**: Works on all devices

## Tech Stack

### Frontend
- **React 18** - Modern React with hooks
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **React Query** - Server state management
- **Zustand** - Client state management
- **Lucide React** - Icon library

### Backend & Database
- **Supabase** - Backend as a Service
- **PostgreSQL** - Database with Row Level Security (RLS)
- **Supabase Auth** - Authentication system
- **Supabase Realtime** - Live updates

### Additional Libraries
- **jsPDF** - PDF generation
- **Papa Parse** - CSV parsing/generation
- **Recharts** - Charts and analytics
- **Vitest** - Testing framework
- **React Testing Library** - Component testing

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd press-club-admin
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Supabase**
   - Create a new Supabase project at [supabase.com](https://supabase.com)
   - Go to Settings > API to get your project URL and anon key
   - Copy `.env.example` to `.env` and fill in your Supabase credentials:

   ```bash
   cp .env.example .env
   ```

   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Run database migrations**
   
   In your Supabase dashboard, go to the SQL Editor and run the migration files in order:
   - `supabase/migrations/create_initial_schema.sql`
   - `supabase/seed.sql` (optional - adds sample data)

5. **Start the development server**
   ```bash
   npm run dev
   ```

   The application will be available at `http://localhost:5173`

### First Admin User

To create your first admin user:

1. Go to your Supabase dashboard > Authentication > Users
2. Click "Add user" and create a user with email/password
3. The application will automatically create an admin record when the user first signs in

Alternatively, you can sign up through the application if you've disabled email confirmation in Supabase Auth settings.

## Database Schema

The application uses the following main tables:

- **admins** - Admin user records linked to Supabase auth
- **halls** - Conference halls with capacity and facilities
- **hall_time_slots** - Available time slots for each hall
- **events** - Scheduled events with hall assignments
- **booking_requests** - External booking requests for approval
- **audit_logs** - Comprehensive action logging

### Key Features

- **Row Level Security (RLS)** enabled on all tables
- **Conflict checking** prevents double-booking of halls
- **Automatic audit logging** tracks all admin actions
- **Flexible time slot management** for each hall

## Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run test` - Run tests
- `npm run test:ui` - Run tests with UI
- `npm run test:coverage` - Run tests with coverage

### Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── layout/         # Layout components
│   └── ui/            # Basic UI components
├── hooks/             # Custom React hooks
├── lib/               # Utilities and configurations
├── pages/             # Page components
├── store/             # Zustand stores
├── __tests__/         # Test files
└── test/              # Test configuration
```

## Deployment

### Vercel (Recommended)

1. **Build the project**
   ```bash
   npm run build
   ```

2. **Deploy to Vercel**
   - Connect your GitHub repository to Vercel
   - Set environment variables in Vercel dashboard
   - Deploy automatically on git push

### Netlify

1. **Build command**: `npm run build`
2. **Publish directory**: `dist`
3. **Environment variables**: Set in Netlify dashboard

### Environment Variables for Production

Make sure to set these environment variables in your deployment platform:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Security

- **Row Level Security (RLS)** is enabled on all database tables
- **Admin-only access** - all operations require authenticated admin
- **Audit logging** tracks all administrative actions
- **Environment variables** keep sensitive data secure
- **TypeScript** provides compile-time type safety

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Check the documentation
- Open an issue on GitHub
- Contact the development team

---

Built with ❤️ for Press Club event management.