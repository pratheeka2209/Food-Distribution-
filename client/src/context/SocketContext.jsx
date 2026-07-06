import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      // Connect to socket server
      const newSocket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:5000', {
        transports: ['websocket']
      });

      setSocket(newSocket);

      // Join user-specific room
      newSocket.emit('join-user-room', user._id);
      
      // Join role-specific room
      newSocket.emit('join-role-room', user.role);

      // Listen for connection
      newSocket.on('connect', () => {
        console.log('✅ Connected to server');
      });

      // Listen for notifications based on user role
      if (user.role === 'ngo') {
        newSocket.on('donation-available', (data) => {
          toast.success(data.message);
          setNotifications(prev => [...prev, {
            id: Date.now(),
            type: 'donation-available',
            message: data.message,
            data: data.donation,
            timestamp: data.timestamp,
            read: false
          }]);
        });
      }

      if (user.role === 'donor') {
        newSocket.on('donation-accepted', (data) => {
          toast.success(data.message);
          setNotifications(prev => [...prev, {
            id: Date.now(),
            type: 'donation-accepted',
            message: data.message,
            data: data.donation,
            timestamp: data.timestamp,
            read: false
          }]);
        });
      }

      if (user.role === 'volunteer') {
        newSocket.on('delivery-available', (data) => {
          toast.success(data.message);
          setNotifications(prev => [...prev, {
            id: Date.now(),
            type: 'delivery-available',
            message: data.message,
            data: data.donation,
            timestamp: data.timestamp,
            read: false
          }]);
        });
      }

      // Listen for delivery updates (all roles)
      newSocket.on('delivery-update', (data) => {
        toast.success(data.message);
        setNotifications(prev => [...prev, {
          id: Date.now(),
          type: 'delivery-update',
          message: data.message,
          data: data.delivery,
          timestamp: data.timestamp,
          read: false
        }]);
      });

      // Listen for emergency requests (donors)
      if (user.role === 'donor') {
        newSocket.on('emergency-request', (data) => {
          toast.error(data.message, {
            duration: 5000,
            icon: '🚨'
          });
          setNotifications(prev => [...prev, {
            id: Date.now(),
            type: 'emergency-request',
            message: data.message,
            data: data.request,
            timestamp: data.timestamp,
            read: false
          }]);
        });
      }

      // Listen for errors
      newSocket.on('error', (error) => {
        console.error('Socket error:', error);
        toast.error('Connection error occurred');
      });

      // Cleanup on unmount
      return () => {
        newSocket.close();
        setSocket(null);
      };
    }
  }, [isAuthenticated, user]);

  // Emit new donation
  const emitNewDonation = (donation) => {
    if (socket) {
      socket.emit('new-donation', donation);
    }
  };

  // Emit donation acceptance
  const emitDonationAccepted = (donation, ngoId) => {
    if (socket) {
      socket.emit('donation-accepted', { donation, ngoId });
    }
  };

  // Emit delivery status update
  const emitDeliveryStatusUpdate = (delivery, status) => {
    if (socket) {
      socket.emit('delivery-status-update', { delivery, status });
    }
  };

  // Emit emergency request
  const emitEmergencyRequest = (request) => {
    if (socket) {
      socket.emit('emergency-request', request);
    }
  };

  // Mark notification as read
  const markNotificationAsRead = (notificationId) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === notificationId 
          ? { ...notif, read: true }
          : notif
      )
    );
  };

  // Clear all notifications
  const clearNotifications = () => {
    setNotifications([]);
  };

  // Get unread notifications count
  const unreadCount = notifications.filter(notif => !notif.read).length;

  const value = {
    socket,
    onlineUsers,
    notifications,
    unreadCount,
    emitNewDonation,
    emitDonationAccepted,
    emitDeliveryStatusUpdate,
    emitEmergencyRequest,
    markNotificationAsRead,
    clearNotifications
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    return { socket: null, onlineUsers: [], notifications: [], unreadCount: 0 };
  }
  return context;
};