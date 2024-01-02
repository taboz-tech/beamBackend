const { Schema, model } = require("mongoose");

const TransactionsSchema = new Schema(
  {
    
    items: {
      type: [
        {
          code: String,
          name: String,
          unitPrice: Number,
          quantity: Number,
          totalPrice: Number,
        },
      ],
      required: true,
    },
    customerDetails: {
      type: {
        email: String,
        name: String,
        phone: String,
      },
      required: true,
    },
    amountTendered: {
      type: Number,
      required: true,
    },
    paymentMode: {
      type: String,
      required: true,
    },
    change: {
      type: Number,
      required: true,
    },
    discountAmount: {
      type: Number,
      required: true,
    },
    staffName: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: ["pending", "completed", "cancelled"],
    },
  },
  { timestamps: true }
);

// Export model
module.exports = model("transactions", TransactionsSchema);
