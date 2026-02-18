import mongoose, { Types } from 'mongoose';

// Strongly-typed event attributes
export interface EventAttrs {
  title: string;
  slug?: string;
  description: string;
  overview: string;
  image: string;
  venue: string;
  location: string;
  date: string; // stored as ISO date string
  time: string; // normalized to HH:MM (24h)
  mode: string;
  audience: string;
  agenda: string[];
  organizer: string;
  tags: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

// Document type returned by Mongoose
export interface EventDocument extends EventAttrs, mongoose.Document {}

// Simple slugify helper: strip unsafe chars and replace spaces with dashes
function slugify(value: string): string {
  return value
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// Normalize time strings to `HH:MM` 24-hour format.
function normalizeTime(input: string): string {
  const s = input.trim();
  // Match H:MM, HH:MM optionally with am/pm
  const m = s.match(/^(\d{1,2}):(\d{2})(?:\s*(am|pm))?$/i);
  if (!m) {
    // Try compact hour like '9am' or '21'
    const m2 = s.match(/^(\d{1,2})(?:\s*(am|pm))?$/i);
    if (!m2) throw new Error('Invalid time format');
    let hour = parseInt(m2[1], 10);
    const meridian = m2[2]?.toLowerCase();
    if (meridian === 'pm' && hour < 12) hour += 12;
    if (meridian === 'am' && hour === 12) hour = 0;
    return `${hour.toString().padStart(2, '0')}:00`;
  }
  let hour = parseInt(m[1], 10);
  const minute = parseInt(m[2], 10);
  const meridian = m[3]?.toLowerCase();
  if (meridian === 'pm' && hour < 12) hour += 12;
  if (meridian === 'am' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) throw new Error('Invalid time value');
  return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}

// Basic non-empty string validator for required fields
const nonEmptyString = {
  validator: (v: unknown) => typeof v === 'string' && v.trim().length > 0,
  message: 'Field is required and cannot be empty',
};

const EventSchema = new mongoose.Schema<EventDocument>(
  {
    title: { type: String, required: true, trim: true, validate: nonEmptyString },
    slug: { type: String, required: true, unique: true, index: true },
    description: { type: String, required: true, validate: nonEmptyString },
    overview: { type: String, required: true, validate: nonEmptyString },
    image: { type: String, required: true, validate: nonEmptyString },
    venue: { type: String, required: true, validate: nonEmptyString },
    location: { type: String, required: true, validate: nonEmptyString },
    date: { type: String, required: true, validate: nonEmptyString },
    time: { type: String, required: true, validate: nonEmptyString },
    mode: { type: String, required: true, validate: nonEmptyString },
    audience: { type: String, required: true, validate: nonEmptyString },
    agenda: {
      type: [String],
      required: true,
      validate: {
        validator: (arr: unknown) => Array.isArray(arr) && (arr as string[]).length > 0,
        message: 'Agenda must be a non-empty array of strings',
      },
    },
    organizer: { type: String, required: true, validate: nonEmptyString },
    tags: {
      type: [String],
      required: true,
      validate: {
        validator: (arr: unknown) => Array.isArray(arr) && (arr as string[]).length > 0,
        message: 'Tags must be a non-empty array of strings',
      },
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// Ensure a unique index on slug for fast lookups.
EventSchema.index({ slug: 1 }, { unique: true });

// Pre-save hook:
// - Generate or update `slug` only when `title` changed.
// - Normalize `date` into ISO format and `time` into `HH:MM` 24-hour string.
EventSchema.pre<EventDocument>('save', async function () {
  // Generate slug only if title was modified or slug is missing
  if (this.isModified('title') || !this.slug) {
    this.slug = slugify(this.title);
  }

  // Normalize and validate date -> store as ISO string
  const dateObj = new Date(this.date);
  if (Number.isNaN(dateObj.getTime())) throw new Error('Invalid date format');
  // Keep date as ISO date string (UTC)
  this.date = dateObj.toISOString();

  // Normalize time string to consistent `HH:MM` format
  this.time = normalizeTime(this.time);
});

// Create or reuse the model to avoid OverwriteModelError in dev HMR
const EventModel = (mongoose.models.Event as mongoose.Model<EventDocument>) || mongoose.model<EventDocument>('Event', EventSchema);

export default EventModel;
