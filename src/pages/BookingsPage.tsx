import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Search, 
  Filter, 
  Download,
  Eye,
  MessageSquare
} from 'lucide-react';
import { supabase, BookingRequest } from '../lib/supabase';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { Modal, ConfirmModal } from '../components/ui/Modal';
import { useToastStore } from '../store/useToastStore';
import { saveAs } from 'file-saver';
import Papa from 'papaparse';

const fetchBookings = async (): Promise<BookingRequest[]> => {
  const { data, error } = await supabase
    .from('booking_requests')
    .select(`
      *,
      assigned_event:events(*),
      assigned_hall:halls(*)
    `)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
};

export const BookingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { addToast } = useToastStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [selectedBooking, setSelectedBooking] = useState<BookingRequest | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [notes, setNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');

  const { data: bookings, isLoading, error } = useQuery({
    queryKey: ['bookings'],
    queryFn: fetchBookings,
  });

  const updateBookingMutation = useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<BookingRequest>;
    }) => {
      const { error } = await supabase
        .from('booking_requests')
        .update(updates)
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      addToast({
        type: 'success',
        title: 'Booking updated successfully',
      });
    },
    onError: (error: any) => {
      addToast({
        type: 'error',
        title: 'Failed to update booking',
        message: error.message,
      });
    },
  });

  const filteredBookings = bookings?.filter((booking) => {
    const matchesSearch = 
      booking.event_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.requester_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.organisation?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = !statusFilter || booking.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleApprove = (booking: BookingRequest) => {
    updateBookingMutation.mutate({
      id: booking.id,
      updates: { status: 'approved' },
    });
  };

  const handleReject = () => {
    if (!selectedBooking) return;
    
    updateBookingMutation.mutate({
      id: selectedBooking.id,
      updates: { 
        status: 'rejected',
        rejection_reason: rejectionReason,
      },
    });
    
    setShowRejectModal(false);
    setRejectionReason('');
    setSelectedBooking(null);
  };

  const handleAddNotes = () => {
    if (!selectedBooking) return;
    
    updateBookingMutation.mutate({
      id: selectedBooking.id,
      updates: { notes },
    });
    
    setShowNotesModal(false);
    setNotes('');
    setSelectedBooking(null);
  };

  const handleExportCSV = () => {
    if (!bookings) return;
    
    const csvData = bookings.map(booking => ({
      'Requester Name': booking.requester_name,
      'Email': booking.requester_email,
      'Organisation': booking.organisation,
      'Event Title': booking.event_title,
      'Requested Date': booking.requested_date,
      'Start Time': booking.requested_start_time,
      'End Time': booking.requested_end_time,
      'Status': booking.status,
      'Assigned Hall': booking.assigned_hall?.name || 'N/A',
      'Notes': booking.notes || '',
      'Rejection Reason': booking.rejection_reason || '',
      'Created At': new Date(booking.created_at).toLocaleDateString(),
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, `booking-requests-${new Date().toISOString().split('T')[0]}.csv`);
    
    addToast({
      type: 'success',
      title: 'Export successful',
      message: 'Booking requests exported to CSV',
    });
  };

  const openDetailsModal = (booking: BookingRequest) => {
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  const openNotesModal = (booking: BookingRequest) => {
    setSelectedBooking(booking);
    setNotes(booking.notes || '');
    setShowNotesModal(true);
  };

  const openRejectModal = (booking: BookingRequest) => {
    setSelectedBooking(booking);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-amber-100 text-amber-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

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
          <p className="text-red-800">Failed to load bookings</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Booking Requests</h1>
          <p className="mt-2 text-gray-600">Manage incoming event booking requests</p>
        </div>
        <button
          onClick={handleExportCSV}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Search */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search by title, requester, or organisation..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Filter className="h-5 w-5 text-gray-400" />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Event Details
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Requester
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Requested Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredBookings?.map((booking) => (
                <tr key={booking.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {booking.event_title}
                      </div>
                      <div className="text-sm text-gray-500">
                        {booking.organisation}
                      </div>
                      {booking.requested_start_time && booking.requested_end_time && (
                        <div className="text-xs text-gray-400">
                          {booking.requested_start_time} - {booking.requested_end_time}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {booking.requester_name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {booking.requester_email}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(booking.requested_date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(
                        booking.status
                      )}`}
                    >
                      {booking.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                    <button
                      onClick={() => openDetailsModal(booking)}
                      className="text-blue-600 hover:text-blue-900"
                      title="View Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => openNotesModal(booking)}
                      className="text-gray-600 hover:text-gray-900"
                      title="Add/Edit Notes"
                    >
                      <MessageSquare className="h-4 w-4" />
                    </button>
                    {booking.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprove(booking)}
                          disabled={updateBookingMutation.isPending}
                          className="text-green-600 hover:text-green-900 disabled:opacity-50"
                          title="Approve"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openRejectModal(booking)}
                          className="text-red-600 hover:text-red-900"
                          title="Reject"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!filteredBookings?.length && (
          <div className="text-center py-12">
            <Clock className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No bookings found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm || statusFilter
                ? 'Try adjusting your filters'
                : 'No booking requests have been submitted yet'}
            </p>
          </div>
        )}
      </div>

      {/* Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Booking Request Details"
        maxWidth="max-w-2xl"
      >
        {selectedBooking && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Event Title</label>
                <p className="mt-1 text-sm text-gray-900">{selectedBooking.event_title}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Organisation</label>
                <p className="mt-1 text-sm text-gray-900">{selectedBooking.organisation || 'N/A'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Requester Name</label>
                <p className="mt-1 text-sm text-gray-900">{selectedBooking.requester_name || 'N/A'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <p className="mt-1 text-sm text-gray-900">{selectedBooking.requester_email || 'N/A'}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Requested Date</label>
                <p className="mt-1 text-sm text-gray-900">
                  {new Date(selectedBooking.requested_date).toLocaleDateString()}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Time Slot</label>
                <p className="mt-1 text-sm text-gray-900">
                  {selectedBooking.requested_start_time && selectedBooking.requested_end_time
                    ? `${selectedBooking.requested_start_time} - ${selectedBooking.requested_end_time}`
                    : 'N/A'}
                </p>
              </div>
            </div>
            
            {selectedBooking.notes && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Notes</label>
                <p className="mt-1 text-sm text-gray-900 bg-gray-50 p-3 rounded-md">
                  {selectedBooking.notes}
                </p>
              </div>
            )}
            
            {selectedBooking.rejection_reason && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Rejection Reason</label>
                <p className="mt-1 text-sm text-red-700 bg-red-50 p-3 rounded-md">
                  {selectedBooking.rejection_reason}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Notes Modal */}
      <Modal
        isOpen={showNotesModal}
        onClose={() => setShowNotesModal(false)}
        title="Add/Edit Notes"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="block w-full border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              placeholder="Add notes about this booking request..."
            />
          </div>
          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setShowNotesModal(false)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleAddNotes}
              disabled={updateBookingMutation.isPending}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              Save Notes
            </button>
          </div>
        </div>
      </Modal>

      {/* Reject Modal */}
      <ConfirmModal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        onConfirm={handleReject}
        title="Reject Booking Request"
        message="Are you sure you want to reject this booking request?"
        confirmText="Reject"
        confirmType="danger"
        loading={updateBookingMutation.isPending}
      >
        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Rejection Reason (Optional)
          </label>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            rows={3}
            className="block w-full border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            placeholder="Provide a reason for rejection..."
          />
        </div>
      </ConfirmModal>
    </div>
  );
};