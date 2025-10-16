import express from 'express';
import Employee from '../models/Employee.js';
import Salary from '../models/Salary.js';
import Payslip from '../models/Payslip.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get employee profile details
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const employee = await Employee.findOne({ employeeId: req.user.personId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.json({
      employee: {
        employeeId: employee.employeeId,
        name: employee.name,
        email: employee.email,
        designation: employee.designation,
        department: employee.department,
        phone: employee.phone,
        address: employee.address,
        joiningDate: employee.joiningDate,
        createdAt: employee.createdAt
      }
    });
  } catch (error) {
    console.error('Error fetching employee profile:', error);
    res.status(500).json({ message: 'Server error while fetching employee profile' });
  }
});

// Get employee salary history
router.get('/salary-history', authenticateToken, async (req, res) => {
  try {
    const salaries = await Salary.find({ employeeId: req.user.personId })
      .sort({ year: -1, month: -1 })
      .select('month year basicSalary grossEarnings totalDeductions netPay status payDate');

    res.json({ salaries });
  } catch (error) {
    console.error('Error fetching salary history:', error);
    res.status(500).json({ message: 'Server error while fetching salary history' });
  }
});

// Get employee payslips
router.get('/payslips', authenticateToken, async (req, res) => {
  try {
    const payslips = await Payslip.find({ employeeId: req.user.personId })
      .sort({ year: -1, month: -1 })
      .select('month year payDate netPay grossEarnings totalDeductions createdAt');

    res.json({ payslips });
  } catch (error) {
    console.error('Error fetching payslips:', error);
    res.status(500).json({ message: 'Server error while fetching payslips' });
  }
});

// Get detailed payslip by ID
router.get('/payslip/:id', authenticateToken, async (req, res) => {
  try {
    const payslip = await Payslip.findOne({ 
      _id: req.params.id, 
      employeeId: req.user.personId 
    });

    if (!payslip) {
      return res.status(404).json({ message: 'Payslip not found' });
    }

    res.json({ payslip });
  } catch (error) {
    console.error('Error fetching payslip details:', error);
    res.status(500).json({ message: 'Server error while fetching payslip details' });
  }
});

// Get current month salary
router.get('/current-salary', authenticateToken, async (req, res) => {
  try {
    const currentDate = new Date();
    const currentMonth = currentDate.toLocaleString('default', { month: 'long' });
    const currentYear = currentDate.getFullYear();

    const currentSalary = await Salary.findOne({
      employeeId: req.user.personId,
      month: currentMonth,
      year: currentYear
    });

    res.json({ currentSalary });
  } catch (error) {
    console.error('Error fetching current salary:', error);
    res.status(500).json({ message: 'Server error while fetching current salary' });
  }
});

// Get salary statistics
router.get('/salary-stats', authenticateToken, async (req, res) => {
  try {
    const salaries = await Salary.find({ employeeId: req.user.personId });
    
    const stats = {
      totalSalaries: salaries.length,
      totalEarned: salaries.reduce((sum, salary) => sum + salary.netPay, 0),
      averageSalary: salaries.length > 0 ? salaries.reduce((sum, salary) => sum + salary.netPay, 0) / salaries.length : 0,
      highestSalary: salaries.length > 0 ? Math.max(...salaries.map(s => s.netPay)) : 0,
      paidMonths: salaries.filter(s => s.status === 'paid').length
    };

    res.json({ stats });
  } catch (error) {
    console.error('Error fetching salary stats:', error);
    res.status(500).json({ message: 'Server error while fetching salary statistics' });
  }
});

export default router;