import React, { useState, useEffect } from 'react';
import { authService } from '../services/auth';
import './SalaryManagement.css';
 
const SalaryManagement = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [salaryRecords, setSalaryRecords] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPayslipHistory, setShowPayslipHistory] = useState(false);
  const [selectedEmployeeHistory, setSelectedEmployeeHistory] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState({
    employeeId: '',
    month: new Date().toLocaleString('default', { month: 'long' }),
    year: new Date().getFullYear(),
    basicSalary: 0,
    paidDays: 22,
    lopDays: 0,
    totalLeaves: 22,
    leavesTaken: 0,
    remainingLeaves: 22,
    earnings: [{ type: 'Basic Salary', amount: 0 }],
    deductions: []
  });
 
  // Load employees and salary records
  useEffect(() => {
    loadEmployees();
    loadSalaryRecords();
  }, []);
 
  const loadEmployees = async () => {
    try {
      console.log('Loading employees...');
      const data = await authService.getEmployeesForSalary();
      console.log('Employees loaded:', data.employees);
      setEmployees(data.employees);
    } catch (error) {
      console.error('Error loading employees:', error);
      alert('Error loading employees. Please check if backend is running.');
    }
  };
 
  const loadSalaryRecords = async () => {
    setLoading(true);
    try {
      console.log('Loading salary records...');
      const data = await authService.getUniqueEmployeeRecords();
      console.log('Salary records loaded:', data.salaries);
      setSalaryRecords(data.salaries);
    } catch (error) {
      console.error('Error loading salary records:', error);
      alert('Error loading salary records. Please check if backend is running.');
    } finally {
      setLoading(false);
    }
  };
 
  // Calculate derived values
  const grossEarnings = formData.basicSalary + (formData.earnings?.reduce((sum, e) => sum + (e.amount || 0), 0) || 0);
  const totalDeductions = formData.deductions?.reduce((sum, d) => sum + (d.amount || 0), 0) || 0;
  const netPay = grossEarnings - totalDeductions;
 
  const handleEmployeeSelect = (employeeId) => {
    console.log('Employee selected:', employeeId);
    setSelectedEmployee(employeeId);
    const employee = employees.find(emp => emp.employeeId === employeeId);
    if (employee) {
      console.log('Found employee:', employee);
      const defaultSalary = getDefaultSalary(employee.designation);
      setFormData(prev => ({
        ...prev,
        employeeId,
        basicSalary: defaultSalary,
        earnings: [{ type: 'Basic Salary', amount: defaultSalary }],
        paidDays: 22,
        totalLeaves: 22,
        remainingLeaves: 22
      }));
    }
  };
 
  const getDefaultSalary = (designation) => {
    const salaryMap = {
      'Senior Developer': 6500,
      'UI/UX Designer': 5500,
      'Project Manager': 8000,
      'DevOps Engineer': 7000,
      'Junior Developer': 4500,
      'HR Manager': 6000
    };
    return salaryMap[designation] || 5000;
  };
 
  const handleInputChange = (field, value) => {
    console.log(`Field ${field} changed to:`, value);
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
 
    // Calculate remaining leaves when leavesTaken changes
    if (field === 'leavesTaken') {
      const leavesTaken = Number(value) || 0;
      const totalLeaves = formData.totalLeaves || 22;
      setFormData(prev => ({
        ...prev,
        remainingLeaves: totalLeaves - leavesTaken
      }));
    }
 
    // Calculate paid days when LOP days change
    if (field === 'lopDays') {
      const lopDays = Number(value) || 0;
      const leavesTaken = formData.leavesTaken || 0;
      setFormData(prev => ({
        ...prev,
        paidDays: 22 - leavesTaken - lopDays
      }));
    }
 
    // Update basic salary in earnings when basicSalary changes
    if (field === 'basicSalary') {
      const updatedEarnings = [...formData.earnings];
      if (updatedEarnings.length > 0 && updatedEarnings[0].type === 'Basic Salary') {
        updatedEarnings[0].amount = Number(value) || 0;
      }
      setFormData(prev => ({
        ...prev,
        earnings: updatedEarnings
      }));
    }
  };
 
  const handleEarningChange = (index, field, value) => {
    console.log(`Earning ${index} ${field} changed to:`, value);
    const updatedEarnings = [...formData.earnings];
    updatedEarnings[index][field] = field === 'amount' ? Number(value) || 0 : value;
    setFormData(prev => ({
      ...prev,
      earnings: updatedEarnings
    }));
  };
 
  const handleDeductionChange = (index, field, value) => {
    console.log(`Deduction ${index} ${field} changed to:`, value);
    const updatedDeductions = [...formData.deductions];
    updatedDeductions[index][field] = field === 'amount' ? Number(value) || 0 : value;
    setFormData(prev => ({
      ...prev,
      deductions: updatedDeductions
    }));
  };
 
  const addEarning = () => {
    setFormData(prev => ({
      ...prev,
      earnings: [...prev.earnings, { type: 'Bonus', amount: 0 }]
    }));
  };
 
  const removeEarning = (index) => {
    if (formData.earnings.length > 1 && formData.earnings[index].type !== 'Basic Salary') {
      setFormData(prev => ({
        ...prev,
        earnings: prev.earnings.filter((_, i) => i !== index)
      }));
    }
  };
 
  const addDeduction = () => {
    setFormData(prev => ({
      ...prev,
      deductions: [...prev.deductions, { type: 'Tax', amount: 0 }]
    }));
  };
 
  const removeDeduction = (index) => {
    setFormData(prev => ({
      ...prev,
      deductions: prev.deductions.filter((_, i) => i !== index)
    }));
  };
 
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
   
    try {
      console.log('Form data being submitted:', formData);
      
      // Validate required fields
      if (!formData.employeeId || !formData.month || !formData.year || !formData.basicSalary) {
        alert('Please fill all required fields (Employee, Month, Year, Basic Salary)');
        return;
      }

      const employee = employees.find(emp => emp.employeeId === formData.employeeId);
      if (!employee) {
        alert('Selected employee not found');
        return;
      }

      // Prepare salary data for backend
      const salaryData = {
        employeeId: formData.employeeId,
        month: formData.month,
        year: formData.year,
        basicSalary: Number(formData.basicSalary) || 0,
        paidDays: Number(formData.paidDays) || 22,
        lopDays: Number(formData.lopDays) || 0,
        totalLeaves: Number(formData.totalLeaves) || 22,
        leavesTaken: Number(formData.leavesTaken) || 0,
        remainingLeaves: Number(formData.remainingLeaves) || 22,
        earnings: formData.earnings.map(earning => ({
          type: earning.type,
          amount: Number(earning.amount) || 0
        })),
        deductions: formData.deductions.map(deduction => ({
          type: deduction.type,
          amount: Number(deduction.amount) || 0
        }))
      };

      console.log('Salary data prepared for API:', salaryData);

      let result;
      if (editingRecord) {
        // Update existing record
        console.log('Updating salary record with ID:', editingRecord._id);
        result = await authService.updateSalary(editingRecord._id, salaryData);
        alert('Salary record updated successfully!');
      } else {
        // Add new record
        console.log('Creating new salary record');
        result = await authService.createSalary(salaryData);
        alert('Salary record added successfully!');
      }
      
      console.log('API response:', result);
     
      setShowAddForm(false);
      resetForm();
      setEditingRecord(null);
      loadSalaryRecords(); // Refresh the list
    } catch (error) {
      console.error('Error saving salary record:', error);
      const errorMessage = error.response?.data?.message || error.message || `Error ${editingRecord ? 'updating' : 'creating'} salary record`;
      alert(errorMessage);
    } finally {
      setFormLoading(false);
    }
  };
 
  const resetForm = () => {
    setFormData({
      employeeId: '',
      month: new Date().toLocaleString('default', { month: 'long' }),
      year: new Date().getFullYear(),
      basicSalary: 0,
      paidDays: 22,
      lopDays: 0,
      totalLeaves: 22,
      leavesTaken: 0,
      remainingLeaves: 22,
      earnings: [{ type: 'Basic Salary', amount: 0 }],
      deductions: []
    });
    setSelectedEmployee('');
  };
 
  const editSalaryRecord = async (record) => {
    try {
      console.log('Editing salary record:', record);
      // Fetch full salary details from backend
      const data = await authService.getSalaryById(record._id);
      const salaryDetails = data.salary;
      console.log('Salary details loaded:', salaryDetails);
      
      setEditingRecord(salaryDetails);
      setFormData({
        employeeId: salaryDetails.employeeId,
        month: salaryDetails.month,
        year: salaryDetails.year,
        basicSalary: salaryDetails.basicSalary,
        paidDays: salaryDetails.paidDays || 22,
        lopDays: salaryDetails.lopDays || 0,
        totalLeaves: salaryDetails.totalLeaves || 22,
        leavesTaken: salaryDetails.leavesTaken || 0,
        remainingLeaves: salaryDetails.remainingLeaves || 22,
        earnings: salaryDetails.earnings && salaryDetails.earnings.length > 0 
          ? salaryDetails.earnings 
          : [{ type: 'Basic Salary', amount: salaryDetails.basicSalary }],
        deductions: salaryDetails.deductions || []
      });
      setSelectedEmployee(salaryDetails.employeeId);
      setShowAddForm(true);
    } catch (error) {
      console.error('Error loading salary details:', error);
      alert('Error loading salary details for editing');
    }
  };
 
  const deleteSalaryRecord = async (recordId) => {
    if (window.confirm('Are you sure you want to delete this salary record?')) {
      try {
        await authService.deleteSalary(recordId);
        alert('Salary record deleted successfully!');
        loadSalaryRecords();
      } catch (error) {
        console.error('Error deleting salary record:', error);
        alert('Error deleting salary record');
      }
    }
  };
 
  const sendPayslip = async (recordId) => {
    if (window.confirm('Are you sure you want to send this payslip? This will mark the record as paid and email the employee.')) {
      try {
        await authService.sendPayslip(recordId);
        alert('Payslip sent successfully and status updated to Paid!');
        loadSalaryRecords();
      } catch (error) {
        console.error('Error sending payslip:', error);
        alert(error.response?.data?.message || 'Error sending payslip');
      }
    }
  };
 
  const downloadPayslip = async (recordId) => {
    try {
      // For downloaded payslips, we need to use the payslip ID, not salary ID
      // First, get the salary record to check status
      const salaryData = await authService.getSalaryById(recordId);
      const salary = salaryData.salary;
      
      if (salary.status !== 'paid') {
        alert('Payslip can only be downloaded for paid records. Please send the payslip first.');
        return;
      }

      // Download the payslip
      const blob = await authService.downloadPayslip(recordId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `payslip-${salary.employeeId}-${salary.month}-${salary.year}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading payslip:', error);
      alert('Error downloading payslip');
    }
  };
 
  const viewPayslipHistory = async (employee) => {
    try {
      const data = await authService.getEmployeeSalaryHistory(employee.id);
      setSelectedEmployeeHistory({
        ...employee,
        history: data.salaries
      });
      setShowPayslipHistory(true);
    } catch (error) {
      console.error('Error loading salary history:', error);
      alert('Error loading salary history');
    }
  };
 
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
 
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear + i);
 
  const getStatusBadge = (status) => {
    const statusConfig = {
      draft: { class: 'status-draft', label: 'Draft' },
      paid: { class: 'status-paid', label: 'Paid' }
    };
    const config = statusConfig[status] || statusConfig.draft;
    return <span className={`status-badge ${config.class}`}>{config.label}</span>;
  };

  // Debug function to check backend connection
  const checkBackendConnection = async () => {
    try {
      const employees = await authService.getEmployeesForSalary();
      console.log('Backend connection successful. Employees:', employees);
      alert('Backend connection is working!');
    } catch (error) {
      console.error('Backend connection failed:', error);
      alert('Backend connection failed. Please check if the server is running.');
    }
  };
 
  return (
    <div className="salary-management">
      {/* Header Section */}
      <div className="management-header">
        <div className="header-actions">
          <button
            className="btn-primary"
            onClick={() => {
              setEditingRecord(null);
              resetForm();
              setShowAddForm(true);
            }}
          >
            + Add Salary Record
          </button>
          <button 
            className="btn-debug" 
            onClick={checkBackendConnection}
            style={{marginLeft: '10px', background: '#6c757d'}}
          >
            Test Connection
          </button>
        </div>
      </div>
 
      {/* Records Table */}
      <div className="records-section">
        <div className="table-container">
          <table className="salary-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Employee ID</th>
                <th>Designation</th>
                <th>Net Pay</th>
                <th>Period</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="loading-cell">
                    Loading salary records...
                  </td>
                </tr>
              ) : salaryRecords.map(record => (
                <tr key={record._id} className="table-row">
                  <td>
                    <div className="employee-cell">
                      <div className="employee-avatar">
                        {record.name?.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="employee-details">
                        <span className="employee-name">{record.name}</span>
                        <span className="employee-email">{record.email}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="employee-id">{record.employeeId}</span>
                  </td>
                  <td>
                    <span className="designation">{record.designation}</span>
                  </td>
                  <td>
                    <span className="net-pay">${record.netPay?.toLocaleString()}</span>
                  </td>
                  <td>
                    <span className="period">{record.month} {record.year}</span>
                  </td>
                  <td>
                    {getStatusBadge(record.status)}
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="btn-history"
                        onClick={() => viewPayslipHistory({
                          id: record.employeeId,
                          name: record.name,
                          designation: record.designation
                        })}
                        title="View Payment History"
                      >
                        History
                      </button>
                      <button
                        className="btn-edit"
                        onClick={() => editSalaryRecord(record)}
                        title="Edit Record"
                      >
                        Edit
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => deleteSalaryRecord(record._id)}
                        title="Delete Record"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
         
          {!loading && salaryRecords.length === 0 && (
            <div className="empty-table">
              <p>No salary records found. Add your first salary record.</p>
            </div>
          )}
        </div>
      </div>
 
      {/* Add/Edit Salary Record Modal */}
      {showAddForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>{editingRecord ? 'Edit Salary Record' : 'Add Salary Record'}</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowAddForm(false);
                  resetForm();
                  setEditingRecord(null);
                }}
              >
                ×
              </button>
            </div>
 
            <form onSubmit={handleSubmit} className="salary-form">
              <div className="form-section">
                <label className="form-label">Select Employee *</label>
                <select
                  value={selectedEmployee}
                  onChange={(e) => handleEmployeeSelect(e.target.value)}
                  className="form-select"
                  required
                  disabled={!!editingRecord}
                >
                  <option value="">Choose an employee</option>
                  {employees.map(emp => (
                    <option key={emp.employeeId} value={emp.employeeId}>
                      {emp.name} ({emp.employeeId}) - {emp.designation}
                    </option>
                  ))}
                </select>
                {editingRecord && (
                  <div className="form-note">
                    Employee selection is disabled in edit mode
                  </div>
                )}
              </div>
 
              <div className="form-section">
                <h3 className="section-title">Salary Period</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">MONTH *</label>
                    <select
                      value={formData.month}
                      onChange={(e) => handleInputChange('month', e.target.value)}
                      className="form-select"
                      required
                      disabled={!!editingRecord}
                    >
                      {months.map(month => (
                        <option key={month} value={month}>{month}</option>
                      ))}
                    </select>
                    {editingRecord && (
                      <div className="form-note">
                        Month selection is disabled in edit mode
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">YEAR *</label>
                    <select
                      value={formData.year}
                      onChange={(e) => handleInputChange('year', Number(e.target.value))}
                      className="form-select"
                      required
                      disabled={!!editingRecord}
                    >
                      {years.map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                    {editingRecord && (
                      <div className="form-note">
                        Year selection is disabled in edit mode
                      </div>
                    )}
                  </div>
                </div>
              </div>
 
              <div className="form-section">
                <h3 className="section-title">Attendance & Leaves</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">TOTAL LEAVES</label>
                    <input
                      type="number"
                      value={formData.totalLeaves}
                      onChange={(e) => handleInputChange('totalLeaves', Number(e.target.value))}
                      className="form-input"
                      min="0"
                      max="31"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">LEAVES TAKEN</label>
                    <input
                      type="number"
                      value={formData.leavesTaken}
                      onChange={(e) => handleInputChange('leavesTaken', Number(e.target.value))}
                      className="form-input"
                      min="0"
                      max={formData.totalLeaves}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">REMAINING LEAVES</label>
                    <input
                      type="number"
                      value={formData.remainingLeaves}
                      className="form-input"
                      readOnly
                      style={{ backgroundColor: '#f8fafc', color: '#666' }}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">LOP DAYS</label>
                    <input
                      type="number"
                      value={formData.lopDays}
                      onChange={(e) => handleInputChange('lopDays', Number(e.target.value))}
                      className="form-input"
                      min="0"
                      max="31"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">PAID DAYS *</label>
                    <input
                      type="number"
                      value={formData.paidDays}
                      onChange={(e) => handleInputChange('paidDays', Number(e.target.value))}
                      className="form-input"
                      min="0"
                      max="31"
                      required
                    />
                  </div>
                </div>
              </div>
 
              <div className="form-section">
                <h3 className="section-title">Salary Components</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">BASIC SALARY *</label>
                    <input
                      type="number"
                      value={formData.basicSalary}
                      onChange={(e) => handleInputChange('basicSalary', Number(e.target.value))}
                      className="form-input"
                      min="0"
                      required
                    />
                  </div>
                </div>
              </div>
 
              <div className="form-section">
                <h3 className="section-title">Earnings Breakdown</h3>
                {formData.earnings.map((earning, index) => (
                  <div key={index} className="dynamic-item">
                    <input
                      type="text"
                      placeholder="Earning type"
                      value={earning.type}
                      onChange={(e) => handleEarningChange(index, 'type', e.target.value)}
                      className="form-input"
                      disabled={earning.type === 'Basic Salary'}
                    />
                    <input
                      type="number"
                      placeholder="Amount"
                      value={earning.amount}
                      onChange={(e) => handleEarningChange(index, 'amount', Number(e.target.value))}
                      className="form-input"
                      min="0"
                    />
                    {formData.earnings.length > 1 && earning.type !== 'Basic Salary' && (
                      <button
                        type="button"
                        className="remove-btn"
                        onClick={() => removeEarning(index)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" className="add-btn" onClick={addEarning}>
                  + Add Earning
                </button>
              </div>
 
              <div className="form-section">
                <h3 className="section-title">Deductions</h3>
                {formData.deductions.map((deduction, index) => (
                  <div key={index} className="dynamic-item">
                    <input
                      type="text"
                      placeholder="Deduction type"
                      value={deduction.type}
                      onChange={(e) => handleDeductionChange(index, 'type', e.target.value)}
                      className="form-input"
                    />
                    <input
                      type="number"
                      placeholder="Amount"
                      value={deduction.amount}
                      onChange={(e) => handleDeductionChange(index, 'amount', Number(e.target.value))}
                      className="form-input"
                      min="0"
                    />
                    <button
                      type="button"
                      className="remove-btn"
                      onClick={() => removeDeduction(index)}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <button type="button" className="add-btn" onClick={addDeduction}>
                  + Add Deduction
                </button>
              </div>
 
              <div className="salary-summary">
                <h3 className="section-title">Salary Summary</h3>
                <div className="summary-grid">
                  <div className="summary-item">
                    <span>Gross Earnings:</span>
                    <span>${grossEarnings.toFixed(2)}</span>
                  </div>
                  <div className="summary-item">
                    <span>Total Deductions:</span>
                    <span>${totalDeductions.toFixed(2)}</span>
                  </div>
                  <div className="summary-item net-pay-summary">
                    <span>Net Pay:</span>
                    <span>${netPay.toFixed(2)}</span>
                  </div>
                </div>
              </div>
 
              <div className="form-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => {
                    setShowAddForm(false);
                    resetForm();
                    setEditingRecord(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-save" disabled={formLoading}>
                  {formLoading ? 'Saving...' : (editingRecord ? 'Update Salary Record' : 'Save Salary Record')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
 
      {/* Payslip History Modal */}
      {showPayslipHistory && selectedEmployeeHistory && (
        <div className="modal-overlay">
          <div className="modal-content large-modal">
            <div className="modal-header history-header">
              <div className="history-header-content">
                <h2>Payment History - {selectedEmployeeHistory.name}</h2>
                <span className="employee-designation">{selectedEmployeeHistory.designation}</span>
              </div>
              <button
                className="close-btn"
                onClick={() => {
                  setShowPayslipHistory(false);
                  setSelectedEmployeeHistory(null);
                }}
              >
                ×
              </button>
            </div>
 
            <div className="payslip-history">
              <div className="history-table-container">
                <table className="history-table">
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th>Basic Salary</th>
                      <th>Gross Earnings</th>
                      <th>Deductions</th>
                      <th>Net Pay</th>
                      <th>Paid Days</th>
                      <th>LOP Days</th>
                      <th>Leaves Taken</th>
                      <th>Remaining Leaves</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedEmployeeHistory.history?.map(record => (
                      <tr key={record._id}>
                        <td>{record.month} {record.year}</td>
                        <td>${record.basicSalary?.toLocaleString()}</td>
                        <td>${record.grossEarnings?.toLocaleString()}</td>
                        <td>${record.totalDeductions?.toLocaleString()}</td>
                        <td><strong>${record.netPay?.toLocaleString()}</strong></td>
                        <td>{record.paidDays}</td>
                        <td>{record.lopDays}</td>
                        <td>{record.leavesTaken}</td>
                        <td>{record.remainingLeaves}</td>
                        <td>{getStatusBadge(record.status)}</td>
                        <td>
                          <div className="action-buttons compact">
                            <button
                              className="btn-edit"
                              onClick={() => {
                                setShowPayslipHistory(false);
                                editSalaryRecord(record);
                              }}
                            >
                              Edit
                            </button>
                            {record.status === 'paid' && (
                              <button
                                className="btn-download"
                                onClick={() => downloadPayslip(record._id)}
                              >
                                Download
                              </button>
                            )}
                            {record.status === 'draft' && (
                              <button
                                className="btn-send"
                                onClick={() => sendPayslip(record._id)}
                              >
                                Send
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {(!selectedEmployeeHistory.history || selectedEmployeeHistory.history.length === 0) && (
                  <div className="empty-history">
                    <p>No salary history found for this employee.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalaryManagement;