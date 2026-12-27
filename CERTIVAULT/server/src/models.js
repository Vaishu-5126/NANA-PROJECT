const { Schema, model } = require('mongoose');

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin', 'student'], default: 'student' },
  },
  { timestamps: true }
);

const certificateSchema = new Schema(
  {
    certificateId: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, required: true },
    originalName: { type: String, required: true },
    fileHash: { type: String, required: true },
    revoked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = {
  User: model('User', userSchema),
  Certificate: model('Certificate', certificateSchema),
};
