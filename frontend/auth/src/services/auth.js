import { addCustomer } from '../../../../backend/Controllers/CustomerController';
import api from './api';

export const authService = {
  async login(credentials) {
    const response = await api.post('/auth/login', credentials);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  // Admin-only: Register employee with all details
  async registerEmployee(employeeData) {
    const response = await api.post('/auth/register/employee', employeeData);
    return response.data;
  },

  // Get all employees (admin only)
  async getEmployees() {
    const response = await api.get('/employees');
    return response.data;
  },

  // Get employee by ID
  async getEmployeeById(employeeId) {
    const response = await api.get(`/employees/${employeeId}`);
    return response.data;
  },

  // Update employee
  async updateEmployee(employeeId, employeeData) {
    const response = await api.put(`/employees/${employeeId}`, employeeData);
    return response.data;
  },

  // Delete employee
  async deleteEmployee(employeeId) {
    const response = await api.delete(`/employees/${employeeId}`);
    return response.data;
  },
  async getEmployeesForSalary() {
    const response = await api.get('/salaries/employees');
    return response.data;
  },

  // Get employee details by ID
  async getEmployeeDetails(employeeId) {
    const response = await api.get(`/salaries/employee/${employeeId}`);
    return response.data;
  },

  // Create salary record
  async createSalary(salaryData) {
    const response = await api.post('/salaries', salaryData);
    return response.data;
  },

  // Get all salary records
  async getSalaries() {
    const response = await api.get('/salaries');
    return response.data;
  },

  // Get salary by ID
  async getSalaryById(salaryId) {
    const response = await api.get(`/salaries/${salaryId}`);
    return response.data;
  },

  // Update salary record
  async updateSalary(salaryId, salaryData) {
    const response = await api.put(`/salaries/${salaryId}`, salaryData);
    return response.data;
  },

  // Delete salary record
  async deleteSalary(salaryId) {
    const response = await api.delete(`/salaries/${salaryId}`);
    return response.data;
  },

  // Generate payslip
  async generatePayslip(salaryId) {
    const response = await api.post(`/salaries/${salaryId}/generate-payslip`);
    return response.data;
  },

  // Get payslips for employee
  async getEmployeePayslips(employeeId) {
    const response = await api.get(`/salaries/payslips/${employeeId}`);
    return response.data;
  },

  // Download payslip PDF
  async downloadPayslip(payslipId) {
    const response = await api.get(`/salaries/payslip/${payslipId}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },

  async getCustomers() {
    const response = await api.get('/Customer/customers');
    return response.data;
  },

  async getCustomerById(customerId) {
    const response = await api.get(`/Customer/customers/${customerId}`);
    return response.data;
  },

  async createCustomer(customerData) {
    const response = await api.post('/Customer/add-customer', customerData);
    return response.data;
  },

  async updateCustomer(customerId, customerData) {
    const response = await api.put(`/Customer/customers/${customerId}`, customerData);
    return response.data;
  },

  async deleteCustomer(customerId) {
    const response = await api.delete(`/Customer/customers/${customerId}`);
    return response.data;
  },

  async updateCustomerStatus(customerId, status) {
    const response = await api.patch(`/Customer/customers/${customerId}`, { status });
    return response.data;
  },

   async getEmployeeProfile() {
    const response = await api.get('/employee/profile');
    return response.data;
  },

  // Get salary history
  async getSalaryHistory() {
    const response = await api.get('/employee/salary-history');
    return response.data;
  },

  // Get payslips
  async getPayslips() {
    const response = await api.get('/employee/payslips');
    return response.data;
  },

  // Get payslip details
  async getPayslipDetails(payslipId) {
    const response = await api.get(`/employee/payslip/${payslipId}`);
    return response.data;
  },

  // Get current salary
  async getCurrentSalary() {
    const response = await api.get('/employee/current-salary');
    return response.data;
  },

  // Get salary statistics
  async getSalaryStats() {
    const response = await api.get('/employee/salary-stats');
    return response.data;
  },


  //===================================
  // IN AND OUT
  //===================================

   async getTransactions(filters = {}) {
    const params = new URLSearchParams();
    if (filters.type) params.append('type', filters.type);
    if (filters.category) params.append('category', filters.category);
    if (filters.search) params.append('search', filters.search);

    const response = await api.get(`/transactions?${params.toString()}`);
    return response.data;
  },

  // Get transaction by ID
  async getTransactionById(transactionId) {
    const response = await api.get(`/transactions/${transactionId}`);
    return response.data;
  },

  // Create new transaction
  async createTransaction(transactionData) {
    const formData = new FormData();
    formData.append('description', transactionData.description);
    formData.append('amount', transactionData.amount);
    formData.append('type', transactionData.type);
    formData.append('category', transactionData.category);
    formData.append('remarks', transactionData.remarks);
    
    if (transactionData.attachment) {
      formData.append('attachment', transactionData.attachment);
    }

    const response = await api.post('/transactions', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Update transaction
  async updateTransaction(transactionId, transactionData) {
    const response = await api.put(`/transactions/${transactionId}`, transactionData);
    return response.data;
  },

  // Delete transaction
  async deleteTransaction(transactionId) {
    const response = await api.delete(`/transactions/${transactionId}`);
    return response.data;
  },

  // Download attachment
  async downloadAttachment(transactionId) {
    const response = await api.get(`/transactions/${transactionId}/attachment`, {
      responseType: 'blob'
    });
    return response.data;
  },

  //===================================
  // IN AND OUT
  //===================================

    async getInvoices() {
    const response = await api.get('/billing/invoices');
    return response.data;
  },

  async generateInvoice(invoiceData) {
    const response = await api.post('/billing/generate-invoice', invoiceData, {
      responseType: 'blob'
    });
    return response.data;
  },

  async downloadInvoice(invoiceId) {
    const response = await api.get(`/billing/invoices/${invoiceId}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },

  async deleteInvoice(invoiceId) {
    const response = await api.delete(`/billing/invoices/${invoiceId}`);
    return response.data;
  },

  async verifyPayment(paymentData) {
    const response = await api.post('/billing/verify-payment', paymentData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },

   async getUniqueEmployeeRecords() {
    const response = await api.get('/salaries/unique-employees');
    return response.data;
  },

  // Get employee salary history
  async getEmployeeSalaryHistory(employeeId) {
    const response = await api.get(`/salaries/employee/${employeeId}/history`);
    return response.data;
  },

  // Send payslip (mark as paid)
  async sendPayslip(salaryId) {
    const response = await api.post(`/salaries/${salaryId}/send-payslip`);
    return response.data;
  },

  // Download payslip
  async downloadPayslip(payslipId) {
    const response = await api.get(`/salaries/payslip/${payslipId}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },


  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  getToken() {
    return localStorage.getItem('token');
  },

  async verifyToken() {
    try {
      const response = await api.post('/auth/verify');
      return response.data;
    } catch (error) {
      this.logout();
      throw error;
    }
  }
};
