import mongoose from 'mongoose';

const ticketSchema = new mongoose.Schema({
  propertyID: {
    type: String,
    required: true,
    trim: true
  },
  raisedBy: {
    type: String,
    required: true,
    trim: true
  },
  tenantChatId: {
    type: String,
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    enum: ['Plumbing', 'Electrical', 'HVAC', 'Structural', 'Appliance', 'Pest Control', 'Cleaning', 'Security', 'Other'],
    required: true
  },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    required: true,
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['open', 'in-progress', 'completed'],
    required: true,
    default: 'open'
  },
  imageUrl: {
    type: String,
    required: true
  },
  airtableRecordId: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Index for faster queries
ticketSchema.index({ propertyID: 1, status: 1 });
ticketSchema.index({ tenantChatId: 1 });

const Ticket = mongoose.model('Ticket', ticketSchema);

export default Ticket;
