import React from 'react';
import { useAuth } from '../context/AuthContext';
import EmployeeDashboard from './EmployeeDashboard';
import Admin from './Admin';


const Dashboard = () => {
  const { user } = useAuth();

  // Route based on user role
  if (user?.role === 'admin') {
    return <Admin />;
  } else {
    return <EmployeeDashboard />;
  }
};

export default Dashboard;