import mongoose from 'mongoose';

const userSessionSchema = new mongoose.Schema({
  chatId: {
    type: String,
    required: true,
    unique: true
  },
  state: {
    type: String,
    enum: ['idle', 'awaiting_image', 'awaiting_property_id', 'reviewing_ticket', 'editing_field'],
    default: 'idle'
  },
  tenantName: {
    type: String,
    default: null
  },
  propertyID: {
    type: String,
    default: null
  },
  currentTicket: {
    type: Object,
    default: null
  },
  editingField: {
    type: String,
    default: null
  },
  lastActivity: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Auto-update lastActivity on save
userSessionSchema.pre('save', function(next) {
  this.lastActivity = new Date();
  next();
});

const UserSession = mongoose.model('UserSession', userSessionSchema);

export default UserSession;
