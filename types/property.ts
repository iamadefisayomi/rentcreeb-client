// Types only. Listings live in the RentCreeb backend; lib/adapters.ts converts them to this shape.
import type { NewPropertySchemaType } from "@/sections/dashboard/formSchemas";

export interface PropertyDocument extends Omit<NewPropertySchemaType, 'location' | 'paymentFrequency' | "images"> {
  _id: string;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  slug?: string;
  views: number | null;
  favorites?: number;
  isFeatured?: boolean;
  images?: string[];
  priority: number | null;
  inquiries: number | null;
  location?: {
    type: 'Point';
    coordinates: [number, number];
  } | null;
  isApproved?: boolean;
  approvedAt?: Date;
  isDeleted?: boolean;
  isAvailable?: boolean;

  // computed
  averageRating?: number;
  reviewCount?: number;
  paymentFrequency?: 'yearly' | 'quarterly' | 'monthly' | null;
}
