-- CreateTable
CREATE TABLE "Customer" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Customer_email_key" ON "Customer"("email");

-- AlterTable User - Remove CUSTOMER from Role enum and bookings relation
-- Note: This migration assumes you have no CUSTOMER users in production yet
-- If you have CUSTOMER users, you need to migrate them to Customer table first

-- Update Booking table to use customerId instead of userId
ALTER TABLE "Booking" RENAME COLUMN "userId" TO "customerId";

-- Drop old foreign key constraint
ALTER TABLE "Booking" DROP CONSTRAINT "Booking_userId_fkey";

-- Add new foreign key constraint
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
