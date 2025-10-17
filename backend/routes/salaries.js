import express from 'express';
import Salary from '../models/Salary.js';
import Payslip from '../models/Payslip.js';
import Employee from '../models/Employee.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { sendPayslipEmail } from '../services/emailService.js';
import PDFDocument from 'pdfkit';

const router = express.Router();

// Get all employees for dropdown
router.get('/employees', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const employees = await Employee.find().select('employeeId name email designation department');
    res.json({ employees });
  } catch (error) {
    res.status(500).json({ message: 'Server error while fetching employees' });
  }
});

// Get employee details by ID
router.get('/employee/:employeeId', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const employee = await Employee.findOne({ employeeId: req.params.employeeId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }
    res.json({ employee });
  } catch (error) {
    res.status(500).json({ message: 'Server error while fetching employee' });
  }
});

// Create salary record
router.post('/', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { 
      employeeId, 
      month, 
      year, 
      basicSalary, 
      paidDays, 
      lopDays, 
      totalLeaves,
      leavesTaken,
      remainingLeaves,
      earnings, 
      deductions 
    } = req.body;

    // Check if salary already exists for this employee and month
    const existingSalary = await Salary.findOne({ employeeId, month, year });
    if (existingSalary) {
      return res.status(400).json({ message: 'Salary record already exists for this employee and month' });
    }

    // Get employee details
    const employee = await Employee.findOne({ employeeId });
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const salaryData = {
      employeeId,
      name: employee.name,
      email: employee.email,
      designation: employee.designation,
      month,
      year: year || new Date().getFullYear(),
      basicSalary,
      paidDays: paidDays || 22,
      lopDays: lopDays || 0,
      totalLeaves: totalLeaves || 22,
      leavesTaken: leavesTaken || 0,
      remainingLeaves: remainingLeaves || 22,
      earnings,
      deductions
    };

    const salary = new Salary(salaryData);
    await salary.save();

    res.status(201).json({
      message: 'Salary record created successfully',
      salary
    });
  } catch (error) {
    console.error('Error creating salary:', error);
    res.status(500).json({ message: 'Server error while creating salary record' });
  }
});

// Get all salary records (for admin - show all records)
router.get('/', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const salaries = await Salary.find().sort({ year: -1, month: -1 });
    
    // Get payslip counts for each employee
    const salaryData = await Promise.all(
      salaries.map(async (salary) => {
        const payslipCount = await Payslip.countDocuments({ employeeId: salary.employeeId });
        return {
          ...salary.toObject(),
          payslipCount
        };
      })
    );

    res.json({ salaries: salaryData });
  } catch (error) {
    res.status(500).json({ message: 'Server error while fetching salaries' });
  }
});

// Get unique employee records (latest record per employee)
router.get('/unique-employees', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const salaries = await Salary.aggregate([
      {
        $sort: { year: -1, month: -1, createdAt: -1 }
      },
      {
        $group: {
          _id: "$employeeId",
          latestRecord: { $first: "$$ROOT" }
        }
      },
      {
        $replaceRoot: { newRoot: "$latestRecord" }
      },
      {
        $sort: { name: 1 }
      }
    ]);

    // Get payslip counts for each employee
    const salaryData = await Promise.all(
      salaries.map(async (salary) => {
        const payslipCount = await Payslip.countDocuments({ employeeId: salary.employeeId });
        return {
          ...salary,
          payslipCount
        };
      })
    );

    res.json({ salaries: salaryData });
  } catch (error) {
    res.status(500).json({ message: 'Server error while fetching unique employee records' });
  }
});

// Get salary by ID
router.get('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const salary = await Salary.findById(req.params.id);
    if (!salary) {
      return res.status(404).json({ message: 'Salary record not found' });
    }
    res.json({ salary });
  } catch (error) {
    res.status(500).json({ message: 'Server error while fetching salary' });
  }
});

// Update salary record
router.put('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const salary = await Salary.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!salary) {
      return res.status(404).json({ message: 'Salary record not found' });
    }
    res.json({ message: 'Salary record updated successfully', salary });
  } catch (error) {
    res.status(500).json({ message: 'Server error while updating salary' });
  }
});

// Delete salary record
router.delete('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const salary = await Salary.findByIdAndDelete(req.params.id);
    if (!salary) {
      return res.status(404).json({ message: 'Salary record not found' });
    }
    
    // Also delete associated payslips
    await Payslip.deleteMany({ salaryId: req.params.id });
    
    res.json({ message: 'Salary record deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error while deleting salary' });
  }
});

// Get payslip history for an employee
router.get('/employee/:employeeId/history', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const salaries = await Salary.find({ employeeId: req.params.employeeId })
      .sort({ year: -1, month: -1 });
    res.json({ salaries });
  } catch (error) {
    res.status(500).json({ message: 'Server error while fetching salary history' });
  }
});

// Send payslip (mark as paid and generate payslip)
router.post('/:id/send-payslip', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const salary = await Salary.findById(req.params.id);
    if (!salary) {
      return res.status(404).json({ message: 'Salary record not found' });
    }

    // Update salary status to paid
    salary.status = 'paid';
    await salary.save();

    // Create payslip record
    const payslipData = {
      salaryId: salary._id,
      employeeId: salary.employeeId,
      name: salary.name,
      email: salary.email,
      designation: salary.designation,
      month: salary.month,
      year: salary.year,
      payDate: salary.payDate,
      basicSalary: salary.basicSalary,
      grossEarnings: salary.grossEarnings,
      totalDeductions: salary.totalDeductions,
      netPay: salary.netPay,
      paidDays: salary.paidDays,
      lopDays: salary.lopDays,
      totalLeaves: salary.totalLeaves,
      leavesTaken: salary.leavesTaken,
      remainingLeaves: salary.remainingLeaves,
      earnings: salary.earnings,
      deductions: salary.deductions
    };

    const payslip = new Payslip(payslipData);
    await payslip.save();

    // Send email with payslip
    const emailResult = await sendPayslipEmail(payslip);

    res.json({
      message: 'Payslip sent successfully',
      salary,
      payslip,
      emailSent: emailResult.success
    });
  } catch (error) {
    console.error('Error sending payslip:', error);
    res.status(500).json({ message: 'Server error while sending payslip' });
  }
});

// Download payslip PDF
router.get('/payslip/:id/download', authenticateToken, async (req, res) => {
  try {
    const payslip = await Payslip.findById(req.params.id);
    if (!payslip) {
      return res.status(404).json({ message: 'Payslip not found' });
    }

    // Create PDF
    const doc = new PDFDocument();
    const filename = `payslip-${payslip.employeeId}-${payslip.month}-${payslip.year}.pdf`;
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    
    doc.pipe(res);
    
    // PDF content
    doc.fontSize(20).text('Zynith IT Solutions', { align: 'center' });
    doc.fontSize(16).text('Salary Payslip', { align: 'center' });
    doc.moveDown();
    
    doc.fontSize(12);
    doc.text(`Employee ID: ${payslip.employeeId}`);
    doc.text(`Name: ${payslip.name}`);
    doc.text(`Email: ${payslip.email}`);
    doc.text(`Designation: ${payslip.designation}`);
    doc.text(`Month: ${payslip.month} ${payslip.year}`);
    doc.text(`Pay Date: ${new Date(payslip.payDate).toLocaleDateString()}`);
    doc.moveDown();
    
    // Attendance Summary
    doc.text('Attendance Summary:', { underline: true });
    doc.text(`Total Leaves: ${payslip.totalLeaves}`);
    doc.text(`Leaves Taken: ${payslip.leavesTaken}`);
    doc.text(`Remaining Leaves: ${payslip.remainingLeaves}`);
    doc.text(`Paid Days: ${payslip.paidDays}`);
    doc.text(`LOP Days: ${payslip.lopDays}`);
    doc.moveDown();
    
    // Earnings
    doc.text('Earnings:', { underline: true });
    payslip.earnings.forEach(earning => {
      doc.text(`${earning.type}: $${earning.amount.toFixed(2)}`);
    });
    doc.text(`Gross Earnings: $${payslip.grossEarnings.toFixed(2)}`);
    doc.moveDown();
    
    // Deductions
    doc.text('Deductions:', { underline: true });
    payslip.deductions.forEach(deduction => {
      doc.text(`${deduction.type}: $${deduction.amount.toFixed(2)}`);
    });
    doc.text(`Total Deductions: $${payslip.totalDeductions.toFixed(2)}`);
    doc.moveDown();
    
    // Net Pay
    doc.fontSize(14).text(`Net Pay: $${payslip.netPay.toFixed(2)}`, { align: 'right' });
    
    doc.end();
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ message: 'Server error while generating PDF' });
  }
});

export default router;