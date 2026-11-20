// Types only. Reviews live in the RentCreeb backend; lib/adapters.ts converts them to this shape.

export interface ReviewDocument {
  _id: string;
  propertyId: string;
  userId: string;
  rating: number;
  message: string;
  isApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
}
