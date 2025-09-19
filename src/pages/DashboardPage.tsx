import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  Users, 
  CheckCircle, 
  XCircle, 
  AlertCircle 
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

interface DashboardStats {
  totalBookings: number;
  pendingBookings: number;
  approvedBookings: number;
  rejectedBookings: number;
  totalEvents: number;
  upcomingEvents: number;
  totalHalls: number;
  activeHalls: number;
  recentBookings: any[];
  upcomingEventsList: any[];
}

const fetchDashboardStats = async (): Promise<DashboardStats> => {
  const today = new Date().toISOString().split('T')[0];
  
  // Get booking stats
  const { data: bookings } = await supabase
    .from('booking_requests')
    .select('status');
  
  // Get event stats
  const { data: events } = await supabase
    .from('events')
    .select('status, event_date');
  
  // Get hall stats
  const { data: halls } = await supabase
    .from('halls')
    .select('is_active');
  
  // Get recent bookings
  const { data: recentBookings } = await supabase
    .from('booking_requests')
    .select('id, requester_name, event_title, status, created_at')
    .order('created_at', { ascending: false })
    .limit(5);
  
  // Get upcoming events
  const { data: upcomingEventsList } = await supabase
    .from('events')
    .select('id, title, event_date, start_ts, hall:halls(name)')
    .gte('event_date', today)
    .eq('status', 'scheduled')
    .order('event_date', { ascending: true })
    .limit(5);

  const bookingStats = {
    totalBookings: bookings?.length || 0,
    pendingBookings: bookings?.filter(b => b.status === 'pending').length || 0,
    approvedBookings: bookings?.filter(b => b.status === 'approved').length || 0,
    rejectedBookings: bookings?.filter(b => b.status === 'rejected').length || 0,
  };

  const eventStats = {
    totalEvents: events?.length || 0,
    upcomingEvents: events?.filter(e => e.event_date >= today && e.status === 'scheduled').length || 0,
  };

  const hallStats = {
    totalHalls: halls?.length || 0,
    activeHalls: halls?.filter(h => h.is_active).length || 0,
  };

  return {
    ...bookingStats,
    ...eventStats,
    ...hallStats,
    recentBookings: recentBookings || [],
    upcomingEventsList: upcomingEventsList || [],
  };
};

export const DashboardPage: React.FC = () => {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: fetchDashboardStats,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">Failed to load dashboard data</p>
        </div>
      </div>
    );
  }

  const StatCard: React.FC<{
    title: string;
    value: number;
    icon: React.ComponentType<any>;
    color: string;
    bgColor: string;
  }> = ({ title, value, icon: Icon, color, bgColor }) => (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <div className="flex items-center">
        <div className={`flex-shrink-0 ${bgColor} rounded-lg p-3`}>
          <Icon className={`h-6 w-6 ${color}`} />
        </div>
        <div className="ml-4">
          <h3 className="text-sm font-medium text-gray-500">{title}</h3>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-gray-600">Overview of your event management system</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Bookings"
          value={stats?.totalBookings || 0}
          icon={Calendar}
          color="text-blue-600"
          bgColor="bg-blue-50"
        />
        <StatCard
          title="Pending Requests"
          value={stats?.pendingBookings || 0}
          icon={Clock}
          color="text-amber-600"
          bgColor="bg-amber-50"
        />
        <StatCard
          title="Active Halls"
          value={stats?.activeHalls || 0}
          icon={MapPin}
          color="text-green-600"
          bgColor="bg-green-50"
        />
        <StatCard
          title="Upcoming Events"
          value={stats?.upcomingEvents || 0}
          icon={Users}
          color="text-purple-600"
          bgColor="bg-purple-50"
        />
      </div>

      {/* Booking Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Booking Status</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                <span className="text-sm text-gray-600">Approved</span>
              </div>
              <span className="text-sm font-medium text-gray-900">
                {stats?.approvedBookings || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <AlertCircle className="h-5 w-5 text-amber-500 mr-2" />
                <span className="text-sm text-gray-600">Pending</span>
              </div>
              <span className="text-sm font-medium text-gray-900">
                {stats?.pendingBookings || 0}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <XCircle className="h-5 w-5 text-red-500 mr-2" />
                <span className="text-sm text-gray-600">Rejected</span>
              </div>
              <span className="text-sm font-medium text-gray-900">
                {stats?.rejectedBookings || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Recent Bookings */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Bookings</h3>
          <div className="space-y-3">
            {stats?.recentBookings?.map((booking) => (
              <div key={booking.id} className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {booking.event_title}
                  </p>
                  <p className="text-xs text-gray-500">{booking.requester_name}</p>
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    booking.status === 'approved'
                      ? 'bg-green-100 text-green-800'
                      : booking.status === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {booking.status}
                </span>
              </div>
            )) || <p className="text-sm text-gray-500">No recent bookings</p>}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Events</h3>
          <div className="space-y-3">
            {stats?.upcomingEventsList?.map((event) => (
              <div key={event.id}>
                <p className="text-sm font-medium text-gray-900 truncate">
                  {event.title}
                </p>
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{new Date(event.event_date).toLocaleDateString()}</span>
                  <span>{event.hall?.name}</span>
                </div>
              </div>
            )) || <p className="text-sm text-gray-500">No upcoming events</p>}
          </div>
        </div>
      </div>
    </div>
  );
};