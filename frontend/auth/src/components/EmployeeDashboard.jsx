import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/auth';
import './EmployeeDashboard.css';

const EmployeeDashboard = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [employeeData, setEmployeeData] = useState({
    profile: null,
    salaryHistory: [],
    payslips: [],
    currentSalary: null,
    stats: null
  });
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [showPayslipModal, setShowPayslipModal] = useState(false);

  useEffect(() => {
    if (user?.personId) {
      loadEmployeeData();
    }
  }, [user]);

  const loadEmployeeData = async () => {
    setLoading(true);
    try {
      const [profile, salaryHistory, payslips, currentSalary, stats] = await Promise.all([
        authService.getEmployeeProfile(),
        authService.getSalaryHistory(),
        authService.getPayslips(),
        authService.getCurrentSalary(),
        authService.getSalaryStats()
      ]);

      setEmployeeData({
        profile: profile.employee,
        salaryHistory: salaryHistory.salaries,
        payslips: payslips.payslips,
        currentSalary: currentSalary.currentSalary,
        stats: stats.stats
      });
    } catch (error) {
      console.error('Error loading employee data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewPayslip = async (payslipId) => {
    try {
      const data = await authService.getPayslipDetails(payslipId);
      setSelectedPayslip(data.payslip);
      setShowPayslipModal(true);
    } catch (error) {
      console.error('Error loading payslip details:', error);
    }
  };

  const handleDownloadPayslip = async (payslipId) => {
    try {
      await authService.downloadPayslip(payslipId);
    } catch (error) {
      alert('Error downloading payslip');
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading && !employeeData.profile) {
    return (
      <div className="employee-dashboard">
        <div className="loading-full">
          <div className="loading-spinner-large"></div>
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="employee-dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <h1>Employee Portal</h1>
          <div className="user-info">
            <div className="user-details">
              <span className="welcome-text">
                Welcome, {employeeData.profile?.name || user?.personId}
              </span>
              <span className="user-role">Employee</span>
            </div>
            <button onClick={logout} className="btn btn-primary logout-btn">
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="dashboard-tabs">
        <button 
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          📊 Overview
        </button>
        <button 
          className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          👤 My Profile
        </button>
        <button 
          className={`tab-btn ${activeTab === 'salary' ? 'active' : ''}`}
          onClick={() => setActiveTab('salary')}
        >
          💰 Salary & Payslips
        </button>
      </nav>

      <main className="dashboard-main">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="tab-content">
            {/* Welcome Section */}
            <div className="welcome-section">
              <div className="welcome-card">
                <div className="welcome-icon">👋</div>
                <h2>Hello, {employeeData.profile?.name || user?.personId}!</h2>
                <p>Welcome to your employee dashboard. Here you can access all your work-related information.</p>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="stats-grid-overview">
              <div className="stat-card-overview">
                <div className="stat-icon">💰</div>
                <div className="stat-content">
                  <h3>Total Earned</h3>
                  <span className="stat-number">
                    {formatCurrency(employeeData.stats?.totalEarned || 0)}
                  </span>
                </div>
              </div>
              
              <div className="stat-card-overview">
                <div className="stat-icon">📄</div>
                <div className="stat-content">
                  <h3>Payslips</h3>
                  <span className="stat-number">{employeeData.payslips.length}</span>
                </div>
              </div>
              
              <div className="stat-card-overview">
                <div className="stat-icon">📅</div>
                <div className="stat-content">
                  <h3>Paid Months</h3>
                  <span className="stat-number">{employeeData.stats?.paidMonths || 0}</span>
                </div>
              </div>
              
              <div className="stat-card-overview">
                <div className="stat-icon">📈</div>
                <div className="stat-content">
                  <h3>Avg. Salary</h3>
                  <span className="stat-number">
                    {formatCurrency(employeeData.stats?.averageSalary || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* Recent Payslips */}
            <div className="recent-section">
              <h3>Recent Payslips</h3>
              <div className="payslips-grid">
                {employeeData.payslips.slice(0, 3).map(payslip => (
                  <div key={payslip._id} className="payslip-card-small">
                    <div className="payslip-header">
                      <h4>{payslip.month} {payslip.year}</h4>
                      <span className="net-pay-small">
                        {formatCurrency(payslip.netPay)}
                      </span>
                    </div>
                    <div className="payslip-details">
                      <span>Paid: {formatDate(payslip.payDate)}</span>
                    </div>
                    <div className="payslip-actions">
                      <button 
                        className="view-btn"
                        onClick={() => handleViewPayslip(payslip._id)}
                      >
                        View Details
                      </button>
                      <button 
                        className="download-btn-small"
                        onClick={() => handleDownloadPayslip(payslip._id)}
                      >
                        Download
                      </button>
                    </div>
                  </div>
                ))}
                {employeeData.payslips.length === 0 && (
                  <div className="empty-state">
                    <p>No payslips available yet.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Current Salary */}
            {employeeData.currentSalary && (
              <div className="current-salary-section">
                <h3>Current Month Salary</h3>
                <div className="current-salary-card">
                  <div className="salary-breakdown">
                    <div className="breakdown-item">
                      <span>Basic Salary:</span>
                      <span>{formatCurrency(employeeData.currentSalary.basicSalary)}</span>
                    </div>
                    <div className="breakdown-item">
                      <span>Gross Earnings:</span>
                      <span>{formatCurrency(employeeData.currentSalary.grossEarnings)}</span>
                    </div>
                    <div className="breakdown-item">
                      <span>Deductions:</span>
                      <span className="deduction">-{formatCurrency(employeeData.currentSalary.totalDeductions)}</span>
                    </div>
                    <div className="breakdown-item total">
                      <span>Net Pay:</span>
                      <span className="net-pay-total">
                        {formatCurrency(employeeData.currentSalary.netPay)}
                      </span>
                    </div>
                  </div>
                  <div className="salary-status">
                    <span className={`status-badge ${employeeData.currentSalary.status}`}>
                      {employeeData.currentSalary.status}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && employeeData.profile && (
          <div className="tab-content">
            <div className="profile-section">
              <h2>My Profile</h2>
              <div className="profile-card">
                <div className="profile-header">
                  <div className="profile-avatar">
                    {employeeData.profile.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="profile-info">
                    <h3>{employeeData.profile.name}</h3>
                    <p className="employee-id">ID: {employeeData.profile.employeeId}</p>
                  </div>
                </div>
                
                <div className="profile-details-grid">
                  <div className="detail-group">
                    <label>Email Address</label>
                    <p>{employeeData.profile.email}</p>
                  </div>
                  
                  <div className="detail-group">
                    <label>Phone Number</label>
                    <p>{employeeData.profile.phone}</p>
                  </div>
                  
                  <div className="detail-group">
                    <label>Designation</label>
                    <p>{employeeData.profile.designation}</p>
                  </div>
                  
                  <div className="detail-group">
                    <label>Department</label>
                    <p>{employeeData.profile.department}</p>
                  </div>
                  
                  <div className="detail-group">
                    <label>Joining Date</label>
                    <p>{formatDate(employeeData.profile.joiningDate)}</p>
                  </div>
                  
                  <div className="detail-group">
                    <label>Employment Duration</label>
                    <p>
                      {Math.floor((new Date() - new Date(employeeData.profile.joiningDate)) / (1000 * 60 * 60 * 24 * 30))} months
                    </p>
                  </div>
                  
                  <div className="detail-group full-width">
                    <label>Address</label>
                    <p>{employeeData.profile.address}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Salary & Payslips Tab */}
        {activeTab === 'salary' && (
          <div className="tab-content">
            <div className="salary-tab-content">
              {/* Salary History */}
              <div className="salary-history-section">
                <h2>Salary History</h2>
                <div className="salary-table-container">
                  <table className="salary-table">
                    <thead>
                      <tr>
                        <th>Period</th>
                        <th>Basic Salary</th>
                        <th>Gross Earnings</th>
                        <th>Deductions</th>
                        <th>Net Pay</th>
                        <th>Status</th>
                        <th>Pay Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeeData.salaryHistory.map(salary => (
                        <tr key={salary._id}>
                          <td>
                            <strong>{salary.month} {salary.year}</strong>
                          </td>
                          <td>{formatCurrency(salary.basicSalary)}</td>
                          <td>{formatCurrency(salary.grossEarnings)}</td>
                          <td className="deduction">-{formatCurrency(salary.totalDeductions)}</td>
                          <td className="net-pay-cell">{formatCurrency(salary.netPay)}</td>
                          <td>
                            <span className={`status-badge ${salary.status}`}>
                              {salary.status}
                            </span>
                          </td>
                          <td>{formatDate(salary.payDate)}</td>
                        </tr>
                      ))}
                      {employeeData.salaryHistory.length === 0 && (
                        <tr>
                          <td colSpan="7" className="empty-cell">
                            No salary records found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* All Payslips */}
              <div className="all-payslips-section">
                <h2>All Payslips</h2>
                <div className="payslips-grid-full">
                  {employeeData.payslips.map(payslip => (
                    <div key={payslip._id} className="payslip-card-full">
                      <div className="payslip-header-full">
                        <div className="payslip-period">
                          <h4>{payslip.month} {payslip.year}</h4>
                          <span className="pay-date">Paid on {formatDate(payslip.payDate)}</span>
                        </div>
                        <div className="payslip-amount">
                          <span className="net-pay-full">
                            {formatCurrency(payslip.netPay)}
                          </span>
                        </div>
                      </div>
                      <div className="payslip-summary">
                        <div className="summary-item">
                          <span>Gross Earnings:</span>
                          <span>{formatCurrency(payslip.grossEarnings)}</span>
                        </div>
                        <div className="summary-item">
                          <span>Total Deductions:</span>
                          <span className="deduction">-{formatCurrency(payslip.totalDeductions)}</span>
                        </div>
                      </div>
                      <div className="payslip-actions-full">
                        <button 
                          className="view-details-btn"
                          onClick={() => handleViewPayslip(payslip._id)}
                        >
                          View Details
                        </button>
                        <button 
                          className="download-payslip-btn"
                          onClick={() => handleDownloadPayslip(payslip._id)}
                        >
                          Download PDF
                        </button>
                      </div>
                    </div>
                  ))}
                  {employeeData.payslips.length === 0 && (
                    <div className="empty-state-full">
                      <p>No payslips available yet.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Payslip Details Modal */}
      {showPayslipModal && selectedPayslip && (
        <div className="modal-overlay" onClick={() => setShowPayslipModal(false)}>
          <div className="modal-content large-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Payslip Details - {selectedPayslip.month} {selectedPayslip.year}</h3>
              <button className="close-btn" onClick={() => setShowPayslipModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="payslip-details-modal">
                <div className="payslip-header-modal">
                  <div className="employee-info">
                    <h4>{selectedPayslip.name}</h4>
                    <p>Employee ID: {selectedPayslip.employeeId}</p>
                    <p>Pay Date: {formatDate(selectedPayslip.payDate)}</p>
                  </div>
                  <div className="net-pay-modal">
                    {formatCurrency(selectedPayslip.netPay)}
                  </div>
                </div>

                <div className="payslip-breakdown-modal">
                  <div className="breakdown-section">
                    <h5>Earnings</h5>
                    <div className="breakdown-list">
                      <div className="breakdown-item">
                        <span>Basic Salary</span>
                        <span>{formatCurrency(selectedPayslip.basicSalary)}</span>
                      </div>
                      {selectedPayslip.earnings.map((earning, index) => (
                        <div key={index} className="breakdown-item">
                          <span>{earning.type}</span>
                          <span>{formatCurrency(earning.amount)}</span>
                        </div>
                      ))}
                      <div className="breakdown-item total">
                        <span>Total Gross Earnings</span>
                        <span>{formatCurrency(selectedPayslip.grossEarnings)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="breakdown-section">
                    <h5>Deductions</h5>
                    <div className="breakdown-list">
                      {selectedPayslip.deductions.map((deduction, index) => (
                        <div key={index} className="breakdown-item">
                          <span>{deduction.type}</span>
                          <span className="deduction">-{formatCurrency(deduction.amount)}</span>
                        </div>
                      ))}
                      <div className="breakdown-item total">
                        <span>Total Deductions</span>
                        <span className="deduction">-{formatCurrency(selectedPayslip.totalDeductions)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="payslip-summary-modal">
                  <div className="summary-total">
                    <span>Net Pay</span>
                    <span className="net-pay-total-modal">
                      {formatCurrency(selectedPayslip.netPay)}
                    </span>
                  </div>
                </div>

                <div className="payslip-footer">
                  <div className="days-info">
                    <span>Paid Days: {selectedPayslip.paidDays}</span>
                    <span>LOP Days: {selectedPayslip.lopDays}</span>
                  </div>
                  <button 
                    className="download-btn-modal"
                    onClick={() => handleDownloadPayslip(selectedPayslip._id)}
                  >
                    Download PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeDashboard;