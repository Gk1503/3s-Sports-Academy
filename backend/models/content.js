import mongoose from 'mongoose';

const { Schema } = mongoose;

// Image reference stored on content documents. Files live in the storage provider, never in MongoDB.
export const imageRef = new Schema(
  { url: String, thumbUrl: String, key: String, provider: { type: String, default: 'static' }, width: Number, height: Number },
  { _id: false },
);

const programSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    summary: { type: String, trim: true, maxlength: 300 },
    description: { type: String, trim: true, maxlength: 3000 },
    objectives: [{ type: String, trim: true, maxlength: 200 }],
    skills: [{ type: String, trim: true, maxlength: 80 }],
    level: { type: String, trim: true, maxlength: 80 },
    image: imageRef,
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);
programSchema.index({ slug: 1 }, { unique: true });
programSchema.index({ isPublished: 1, order: 1 });
export const Program = mongoose.model('Program', programSchema);

const coachPublicSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    designation: { type: String, trim: true, maxlength: 80 },
    specialization: { type: String, trim: true, maxlength: 120 },
    bio: { type: String, trim: true, maxlength: 2000 },
    experience: { type: String, trim: true, maxlength: 60 },
    qualifications: [{ type: String, trim: true, maxlength: 160 }],
    photo: imageRef,
    isHeadCoach: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);
coachPublicSchema.index({ isPublished: 1, order: 1 });
export const CoachPublicProfile = mongoose.model('CoachPublicProfile', coachPublicSchema);

const facilitySchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000 },
    image: imageRef,
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);
facilitySchema.index({ isPublished: 1, order: 1 });
export const Facility = mongoose.model('Facility', facilitySchema);

const testimonialSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    text: { type: String, required: true, trim: true, maxlength: 600 },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    roleLabel: { type: String, trim: true, maxlength: 60 },
    // Must be confirmed (permission obtained from the player/parent) before it can appear publicly.
    consentConfirmed: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);
testimonialSchema.index({ isPublished: 1, order: 1 });
export const Testimonial = mongoose.model('Testimonial', testimonialSchema);

const galleryCategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    slug: { type: String, required: true, lowercase: true, trim: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);
galleryCategorySchema.index({ slug: 1 }, { unique: true });
export const GalleryCategory = mongoose.model('GalleryCategory', galleryCategorySchema);

const galleryItemSchema = new Schema(
  {
    caption: { type: String, trim: true, maxlength: 200 },
    category: { type: Schema.Types.ObjectId, ref: 'GalleryCategory', required: true },
    kind: { type: String, enum: ['image', 'video'], default: 'image' },
    media: { type: imageRef, required: true },
    order: { type: Number, default: 0 },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true },
);
galleryItemSchema.index({ isPublished: 1, category: 1, order: 1 });
export const GalleryItem = mongoose.model('GalleryItem', galleryItemSchema);

// Singleton document holding editable website content and contact details.
const settingsSchema = new Schema(
  {
    _id: { type: String, default: 'site' },
    academyName: { type: String, default: '3S Sports Cricket Academy' },
    tagline: String,
    hero: { title: String, subtitle: String, image: imageRef, video: { desktopUrl: String, mobileUrl: String, posterUrl: String, mobilePosterUrl: String } },
    about: { intro: String, vision: String, mission: String, philosophy: String, methodology: String },
    mentor: { name: String, designation: String, message: String, photo: imageRef },
    contact: { phone: String, email: String, whatsapp: String, address: String, mapEmbedUrl: String, mapLabel: String },
    social: { instagram: String, youtube: String, facebook: String },
    // Stats render publicly only when verified values are entered.
    stats: [{ _id: false, label: String, value: String }],
    trainingLevels: [{ _id: false, title: String, description: String }],
    footerCredit: String,
  },
  { timestamps: true },
);
export const SiteSettings = mongoose.model('SiteSettings', settingsSchema);
