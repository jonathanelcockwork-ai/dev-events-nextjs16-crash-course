import mongoose, { Types } from 'mongoose';
import EventModel, { EventDocument } from './event.model';

// Strongly-typed booking attributes
export interface BookingAttrs {
  eventId: Types.ObjectId | string;
  email: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface BookingDocument extends BookingAttrs, mongoose.Document {}

// Basic email regex for validation (reasonable for most use cases)
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const BookingSchema = new mongoose.Schema<BookingDocument>(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    email: { type: String, required: true, trim: true, validate: { validator: (v: unknown) => typeof v === 'string' && EMAIL_REGEX.test(v), message: 'Invalid email' } },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// Pre-save hook: ensure the referenced Event exists before saving a booking.
BookingSchema.pre<BookingDocument>('save', async function () {
  // Verify that the referenced Event exists
  const eventId = this.eventId as Types.ObjectId | string;
  const exists = await EventModel.findById(eventId).select('_id').lean().exec();
  if (!exists) throw new Error('Referenced event does not exist');
});

const BookingModel = (mongoose.models.Booking as mongoose.Model<BookingDocument>) || mongoose.model<BookingDocument>('Booking', BookingSchema);

export default BookingModel;
