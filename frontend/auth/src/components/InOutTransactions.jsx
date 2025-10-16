import React, { useState, useEffect } from "react";
import { authService } from "../services/auth";
import "./InOutTransactions.css";

const typeOptions = ["Income", "Expense"];
const categoryOptions = [
  "Salary",
  "Project Revenue",
  "Operations",
  "Equipment",
  "Service Revenue",
  "Marketing",
  "Product Revenue",
];

const InOutTransactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [newTransaction, setNewTransaction] = useState({
    description: "",
    amount: "",
    type: "",
    category: "",
    remarks: "",
    attachment: null,
  });
  const [filterType, setFilterType] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [search, setSearch] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [totals, setTotals] = useState({
    income: 0,
    expenses: 0,
    net: 0
  });

  // Fetch transactions from backend
  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const filters = {};
      if (filterType) filters.type = filterType;
      if (filterCategory) filters.category = filterCategory;
      if (search) filters.search = search;

      const data = await authService.getTransactions(filters);
      setTransactions(data.transactions || []);
      setTotals(data.totals || { income: 0, expenses: 0, net: 0 });
    } catch (error) {
      console.error('Error fetching transactions:', error);
      setErrorMessage('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  // Load transactions on component mount and when filters change
  useEffect(() => {
    fetchTransactions();
  }, [filterType, filterCategory, search]);

  // Open detail view modal
  const handleViewDetails = (transaction) => {
    setSelectedTransaction(transaction);
    setDetailModalOpen(true);
  };

  // Close detail view modal
  const handleCloseDetailModal = () => {
    setDetailModalOpen(false);
    setSelectedTransaction(null);
  };

  // Download attachment
  const handleDownloadAttachment = async (transactionId, fileName) => {
    try {
      const blob = await authService.downloadAttachment(transactionId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading attachment:', error);
      setErrorMessage('Failed to download attachment');
    }
  };

  // Add new transaction
  const handleAddTransaction = async () => {
    if (!newTransaction.description || !newTransaction.amount || !newTransaction.type || !newTransaction.category) {
      setErrorMessage("Please fill in all required fields: Description, Amount, Type, and Category");
      return;
    }

    try {
      await authService.createTransaction(newTransaction);
      
      setSuccessMessage("Transaction added successfully!");
      setNewTransaction({ 
        description: "", 
        amount: "", 
        type: "", 
        category: "", 
        remarks: "",
        attachment: null 
      });
      setOpen(false);
      
      // Refresh the transactions list
      fetchTransactions();
    } catch (error) {
      console.error('Error adding transaction:', error);
      setErrorMessage('Failed to add transaction');
    }
  };

  // Delete transaction
  const handleDeleteTransaction = async (transactionId) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        await authService.deleteTransaction(transactionId);
        setSuccessMessage('Transaction deleted successfully');
        fetchTransactions(); // Refresh the list
      } catch (error) {
        console.error('Error deleting transaction:', error);
        setErrorMessage('Failed to delete transaction');
      }
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const allowedTypes = ['.pdf', '.jpg', '.jpeg', '.png', '.doc', '.docx', '.xlsx'];
      const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
      
      if (!allowedTypes.includes(fileExtension)) {
        setErrorMessage('Please select a valid file type: PDF, JPG, PNG, DOC, DOCX, XLSX');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setErrorMessage('File size must be less than 5MB');
        return;
      }

      setNewTransaction({
        ...newTransaction,
        attachment: file
      });
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-GB');
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN').format(amount);
  };

  // Close messages after timeout
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => setErrorMessage(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  return (
    <div className="transactions-container">
      {/* Header */}
      <div className="transactions-header">
        <h1 className="transactions-title">Transactions</h1>
        <p className="transactions-subtitle">
          Track all income and expense transactions with receipts
        </p>
      </div>

      {/* Messages */}
      {successMessage && (
        <div className="message-container">
          <div className="success-message">{successMessage}</div>
        </div>
      )}
      
      {errorMessage && (
        <div className="message-container">
          <div className="error-message">{errorMessage}</div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="summary-cards">
        <div className="summary-card income">
          <div className="summary-icon income">↑</div>
          <div className="summary-content">
            <h3>Total Income</h3>
            <p className="summary-amount income">₹{formatCurrency(totals.income)}</p>
          </div>
        </div>
        
        <div className="summary-card expenses">
          <div className="summary-icon expenses">↓</div>
          <div className="summary-content">
            <h3>Total Expenses</h3>
            <p className="summary-amount expenses">₹{formatCurrency(totals.expenses)}</p>
          </div>
        </div>
        
        <div className="summary-card net">
          <div className="summary-icon net">📅</div>
          <div className="summary-content">
            <h3>Net Income</h3>
            <p className={`summary-amount net ${totals.net >= 0 ? 'positive' : 'negative'}`}>
              ₹{formatCurrency(totals.net)}
            </p>
          </div>
        </div>
      </div>

      {/* Header Actions */}
      <div className="header-actions">
        <h2 className="section-title">Transaction History ({transactions.length} records)</h2>
        <button className="add-transaction-btn" onClick={() => setOpen(true)}>
          <span>+</span>
          Add Transaction
        </button>
      </div>

      {/* Search and Filters */}
      <div className="filters-container">
        <div className="search-input">
          <input
            type="text"
            className="form-input"
            placeholder="Search transactions or remarks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <div className="filter-select">
          <select
            className="form-input"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
          >
            <option value="">All Types</option>
            {typeOptions.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>
        
        <div className="filter-select">
          <select
            className="form-input"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="">All Categories</option>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="table-container">
        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
          </div>
        ) : (
          <table className="transactions-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Remarks</th>
                <th>Attachment</th>
                <th>Type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((transaction) => (
                <tr 
                  key={transaction._id} 
                  className="table-row"
                  onClick={() => handleViewDetails(transaction)}
                >
                  <td>{formatDate(transaction.date)}</td>
                  <td>
                    <div style={{ fontWeight: '500' }}>
                      {transaction.description}
                    </div>
                  </td>
                  <td>
                    <span className={`chip ${transaction.type === "Income" ? 'income' : 'default'}`}>
                      {transaction.category}
                    </span>
                  </td>
                  <td style={{ 
                    color: transaction.type === "Income" ? '#059669' : '#dc2626',
                    fontWeight: 'bold'
                  }}>
                    ₹{formatCurrency(transaction.amount)}
                  </td>
                  <td>
                    {transaction.remarks ? (
                      <div 
                        title={transaction.remarks}
                        style={{ 
                          maxWidth: '150px', 
                          overflow: 'hidden', 
                          textOverflow: 'ellipsis', 
                          whiteSpace: 'nowrap' 
                        }}
                      >
                        {transaction.remarks}
                      </div>
                    ) : (
                      <div style={{ color: '#6b7280', fontStyle: 'italic' }}>
                        No remarks
                      </div>
                    )}
                  </td>
                  <td>
                    {transaction.attachment ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ color: '#3b82f6' }}>📎</span>
                        <div style={{ fontSize: '0.75rem', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {transaction.attachment.originalName}
                        </div>
                      </div>
                    ) : (
                      <div style={{ color: '#6b7280', fontStyle: 'italic' }}>
                        No file
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`chip outlined ${transaction.type.toLowerCase()}`}>
                      {transaction.type}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button 
                        className="icon-btn primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewDetails(transaction);
                        }}
                        title="View Details"
                      >
                        👁️
                      </button>
                      <button 
                        className="icon-btn error"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTransaction(transaction._id);
                        }}
                        title="Delete Transaction"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              
              {transactions.length === 0 && (
                <tr>
                  <td colSpan="8" className="empty-cell">
                    No transactions found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Transaction Modal */}
      {open && (
        <div className="modal-overlay" onClick={() => setOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">➕ Add New Transaction</h3>
            </div>
            
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label required">Description</label>
                <input
                  type="text"
                  className="form-input"
                  value={newTransaction.description}
                  onChange={(e) => setNewTransaction({ ...newTransaction, description: e.target.value })}
                  placeholder="Enter transaction description"
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label required">Amount</label>
                <input
                  type="number"
                  className="form-input"
                  value={newTransaction.amount}
                  onChange={(e) => setNewTransaction({ ...newTransaction, amount: e.target.value })}
                  placeholder="Enter amount"
                  required
                />
              </div>
              
              <div className="form-group">
                <label className="form-label required">Type</label>
                <select
                  className="form-input"
                  value={newTransaction.type}
                  onChange={(e) => setNewTransaction({ ...newTransaction, type: e.target.value })}
                  required
                >
                  <option value="">Select Type</option>
                  {typeOptions.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label required">Category</label>
                <select
                  className="form-input"
                  value={newTransaction.category}
                  onChange={(e) => setNewTransaction({ ...newTransaction, category: e.target.value })}
                  required
                >
                  <option value="">Select Category</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <textarea
                  className="form-input"
                  value={newTransaction.remarks}
                  onChange={(e) => setNewTransaction({ ...newTransaction, remarks: e.target.value })}
                  placeholder="Add any additional notes or details..."
                  rows="3"
                />
              </div>
              
              <div className="form-group">
                <label className="form-label">Attach Receipt (Optional)</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xlsx"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                  id="attachment-upload"
                />
                <label htmlFor="attachment-upload" className="file-upload-btn">
                  {newTransaction.attachment ? `📎 ${newTransaction.attachment.name}` : '📎 Choose file (PDF, Image, Document)'}
                </label>
                {newTransaction.attachment && (
                  <div className="file-info">
                    ✅ File selected: {newTransaction.attachment.name}
                  </div>
                )}
                <div className="file-hint">
                  Max file size: 5MB • Supported: PDF, JPG, PNG, DOC, XLSX
                </div>
              </div>
            </div>
            
            <div className="modal-actions">
              <button 
                className="add-transaction-btn"
                style={{ background: '#6b7280' }}
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>
              <button 
                className="add-transaction-btn"
                onClick={handleAddTransaction}
                disabled={!newTransaction.description || !newTransaction.amount || !newTransaction.type || !newTransaction.category}
              >
                Add Transaction
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transaction Detail Modal */}
      {detailModalOpen && selectedTransaction && (
        <div className="modal-overlay" onClick={handleCloseDetailModal}>
          <div className="modal-content detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">📄 Transaction Details</h3>
              <button className="icon-btn" onClick={handleCloseDetailModal}>✕</button>
            </div>
            
            <div className="modal-body">
              <div className="detail-card">
                <div className="detail-card-content">
                  <div className="detail-grid">
                    {/* Left Column */}
                    <div className="detail-section">
                      <div className="detail-item">
                        <h4>Date</h4>
                        <p>{formatDate(selectedTransaction.date)}</p>
                      </div>
                      
                      <div className="detail-item">
                        <h4>Description</h4>
                        <p>{selectedTransaction.description}</p>
                      </div>
                      
                      <div className="detail-item">
                        <h4>Category</h4>
                        <span className={`chip ${selectedTransaction.type === "Income" ? 'income' : 'default'}`}>
                          {selectedTransaction.category}
                        </span>
                      </div>
                      
                      <div className="detail-item">
                        <h4>Type</h4>
                        <span className={`chip outlined ${selectedTransaction.type.toLowerCase()}`}>
                          {selectedTransaction.type}
                        </span>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="detail-section">
                      <div className="detail-item">
                        <h4>Amount</h4>
                        <p className={`amount-large ${selectedTransaction.type === "Income" ? 'amount-income' : 'amount-expense'}`}>
                          ₹{formatCurrency(selectedTransaction.amount)}
                        </p>
                      </div>
                      
                      <div className="detail-item">
                        <h4>Attachment</h4>
                        {selectedTransaction.attachment ? (
                          <div className="attachment-section">
                            <span>📎</span>
                            <span style={{ flex: 1 }}>{selectedTransaction.attachment.originalName}</span>
                            <button
                              className="download-btn"
                              onClick={() => handleDownloadAttachment(selectedTransaction._id, selectedTransaction.attachment.originalName)}
                            >
                              ⬇️ Download
                            </button>
                          </div>
                        ) : (
                          <p style={{ color: '#6b7280', fontStyle: 'italic' }}>No attachment</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="divider"></div>

                  {/* Remarks Section */}
                  <div className="detail-item">
                    <h4>Remarks</h4>
                    <div className="remarks-section">
                      <p>{selectedTransaction.remarks || "No remarks provided"}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="modal-actions">
              <button 
                className="add-transaction-btn"
                onClick={handleCloseDetailModal}
                style={{ width: '100%' }}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InOutTransactions;