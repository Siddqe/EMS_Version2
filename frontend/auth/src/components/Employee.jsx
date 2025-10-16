import React, { useState, useEffect } from 'react';
import { authService } from '../services/auth';
import { useAuth } from '../context/AuthContext';
import './Employee.css';

const EmployeeManagement = () => {
  const { user, logout } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    // User fields
    personId: '',
    email: '',
    password: '',
    // Employee fields
    name: '',
    designation: '',
    department: '',
    phone: '',
    address: '',
    joiningDate: ''
  });

  // Load employees on component mount
  const loadEmployees = async () => {
    setLoading(true);
    try {
      const data = await authService.getEmployees();
      setEmployees(data.employees);
    } catch (error) {
      console.error('Error loading employees:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleDeleteEmployee = async (employeeId) => {
    if (window.confirm('Are you sure you want to delete this employee?')) {
      try {
        await authService.deleteEmployee(employeeId);
        loadEmployees();
      } catch (error) {
        console.error('Error deleting employee:', error);
      }
    }
  };

const handleAddEmployee = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const response = await authService.registerEmployee(formData);
      setSuccess('Employee registered successfully!');
      
      // Reset form
      setFormData({
        personId: '',
        email: '',
        password: '',
        name: '',
        designation: '',
        department: '',
        phone: '',
        address: '',
        joiningDate: ''
      });
      console.log('Employee added:', response);
      setShowAddForm(false);
      loadEmployees();
    } catch (error) {
      setError(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  const departments = ['Engineering', 'Management', 'Design', 'HR', 'Finance', 'Marketing', 'Sales'];
  const designations = [
    'Senior Developer',
    'Junior Developer',
    'Project Manager',
    'UI/UX Designer',
    'HR Manager',
    'Finance Analyst',
    'Sales Executive'
  ];

  const filteredEmployees = employees.filter(employee =>
    employee.employeeId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employee.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employee.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    employee.department?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="employee-management">
      {/* Search and Filters */}
      <div className="search-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search employees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
        </div>
        <div className="filters">
          <select className="filter-select">
            <option>All Status</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
          <select className="filter-select">
            <option>All Departments</option>
            <option>Engineering</option>
            <option>Management</option>
            <option>Design</option>
            <option>Sales</option>
            <option>HR</option>
          </select>
        </div>
      </div>

      {/* Header with Add Button */}
      <div className="section-header">
        <h3>Employees ({filteredEmployees.length})</h3>
        <button
          className="add-employee-btn"
          onClick={() => setShowAddForm(true)}
        >
          <span className="btn-icon">+</span>
          Add Employee
        </button>
      </div>

      {/* Employees Table */}
      <div className="employees-table-container">
        <table className="employees-table">
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Name</th>
              <th>Designation</th>
              <th>Department</th>
              <th>Phone</th>
              <th>Joining Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="loading-cell">
                  Loading employees...
                </td>
              </tr>
            ) : filteredEmployees.length === 0 ? (
              <tr>
                <td colSpan="7" className="empty-cell">
                  No employees found
                </td>
              </tr>
            ) : (
              filteredEmployees.map(employee => (
                <tr key={employee._id || employee.employeeId} className="employee-row">
                  <td>
                    <div className="employee-info">
                      <div className="employee-id">{employee.employeeId}</div>
                    </div>
                  </td>
                  <td>
                    <div className="employee-info">
                      <div className="employee-name">{employee.name}</div>
                      <div className="employee-email">{employee.email}</div>
                    </div>
                  </td>
                  <td>{employee.designation}</td>
                  <td>
                    <span className="department-badge">{employee.department}</span>
                  </td>
                  <td>{employee.phone}</td>
                  <td>{employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString() : 'N/A'}</td>
                  <td>
                    <div className="action-buttons">
                      <button 
                        className="edit-btn"
                        onClick={() => alert('Edit functionality would go here')}
                      >
                        Edit
                      </button>
                      <button
                        className="delete-btn"
                        onClick={() => handleDeleteEmployee(employee.employeeId)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Employee Popup */}
      {showAddForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Add New Employee</h3>
              <button 
                className="close-btn"
                onClick={() => setShowAddForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddEmployee} className="employee-form">
              <div className="form-group">
                <label htmlFor="employeeId">Employee ID</label>
                <input
                  type="text"
                  id="personId"
                  name="personId"
                  value={formData.personId}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Full Name *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter employee name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email Address *</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="Enter email address"
                    required
                  />
                </div>
              </div>

              <div className='form-row'>
                <div className="form-group">
                     <label htmlFor="address">Address *</label>
                        <textarea
                            type="text"
                            id="address"
                            name="address"
                            value={formData.address}
                            onChange={handleInputChange}
                            placeholder="Enter address"
                            required
                        />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="designation">Designation *</label>
                  <select
                    id="designation"
                    name="designation"
                    value={formData.designation}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select designation</option>
                    {designations.map(desig => (
                        <option key={desig} value={desig}>{desig}</option>
                        ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="department">Department *</label>
                  <select
                    id="department"
                    name="department"
                    value={formData.department}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select department</option>
                    {departments.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                        ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="phone">Phone Number *</label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Enter phone number"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="joiningDate">Joining Date *</label>
                  <input
                    type="date"
                    id="joiningDate"
                    name="joiningDate"
                    value={formData.joiningDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className='form-row'>
                <div className="form-group">
                        <label htmlFor="password">Password *</label>
                        <input
                            type="text"
                            id="password"
                            name="password"
                            value={formData.password}
                            onChange={handleInputChange}
                            placeholder="Enter password"
                            minLength="6"
                            required
                        />
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowAddForm(false)}
                >
                  Cancel
                </button>
                <button type="submit"disabled={loading} className="submit-btn">
                  {loading ? 'Adding Employee...' : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeManagement;