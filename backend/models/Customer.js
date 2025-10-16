import mongoose from "mongoose";

const customerSchema = new mongoose.Schema({
  customerId: { type: String, unique: true },
  name: { type: String, required: true },         // Customer name
  email: { type: String, required: true },        // Email address
  phone: { type: String, required: true },        // Contact number
  address: { type: String, required: true },      // Address
  company: { type: String, default: "" },         // Optional company name
  customerType: {                                 // Individual or Corporate
    type: String,
    enum: ["individual", "corporate"],
    default: "individual"
  },
  joinDate: { type: Date, default: Date.now },    // Auto timestamp when added
  status: { type: String, enum: ["active", "inactive"], default: "active" } // optional status
});

// Auto-increment customerId
customerSchema.pre('save', async function(next) {
  if (this.isNew) {
    const lastCustomer = await this.constructor.findOne().sort({ customerId: -1 });
    if (lastCustomer && lastCustomer.customerId) {
      const lastId = parseInt(lastCustomer.customerId.replace('CUST', '')) || 0;
      this.customerId = 'CUST' + String(lastId + 1).padStart(5, '0');
    } else {
      this.customerId = 'CUST00001';
    }
  }
  next();
});

export default mongoose.model("Customer", customerSchema);