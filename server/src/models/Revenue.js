import mongoose from 'mongoose';

const revenueSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, required: true },
    note: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

revenueSchema.index({ user: 1, date: -1 });

export default mongoose.model('Revenue', revenueSchema);
