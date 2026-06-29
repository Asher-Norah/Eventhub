# Organizer Dashboard — Setup Instructions

## Files to copy into your project

Copy each file from this package into the matching path in your `eventhub/` folder.

```
prisma/schema.prisma                                    → replace existing
lib/prisma.ts                                           → replace existing (or keep if same)
next.config.ts                                          → replace existing

app/api/events/route.ts                                 → NEW
app/api/events/[id]/route.ts                            → NEW
app/api/notifications/route.ts                          → NEW
app/api/upload/route.ts                                 → NEW
app/api/profile/route.ts                                → NEW

app/organizer/dashboard/layout.tsx                      → replace existing
app/organizer/dashboard/page.tsx                        → replace existing
app/organizer/dashboard/components/CreateEventModal.tsx → NEW
app/organizer/dashboard/events/page.tsx                 → NEW
app/organizer/dashboard/events/[id]/page.tsx            → NEW
app/organizer/dashboard/notifications/page.tsx          → NEW
app/organizer/dashboard/profile/page.tsx                → NEW
```

---

## Logo image

The sidebar expects your logo at:

```
public/images/logo.png
```

Place your Eventhub logo PNG there. If your logo has a different filename,
update the `src` in `app/organizer/dashboard/layout.tsx` (line with `<Image src="/images/logo.png"`).

---

## Database migration

After replacing `prisma/schema.prisma`, run:

```bash
npx prisma migrate dev --name add_events_and_notifications
npx prisma generate
```

---

## Uploaded files

Poster images and avatars are saved to `public/uploads/`.
This folder is auto-created by the upload API on first use.
Add it to `.gitignore` if you don't want uploads committed:

```
# .gitignore
public/uploads/
```

---

## Notifications — how they work

Notifications are created in `app/api/bookings/route.ts` (your attendee booking
flow). When an attendee completes a booking, create a Notification record like this:

```ts
await prisma.notification.create({
  data: {
    message: `${attendee.name} booked ${quantity} ${ticketType.name} ticket(s)`,
    organizerId: event.organizerId,
    eventId: event.id,
    bookingId: booking.id,
  },
});
```

The organizer's notification page will then pick it up automatically.

---

## Environment variables

Make sure your `.env` has:

```
DATABASE_URL="postgresql://..."
NODE_ENV="development"
```