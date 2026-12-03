import { pool } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';

export interface BookingRecord {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
  updated_at: Date;
}

export interface MyBookingItem {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
}

interface EventLockRow {
  id: number;
  date: Date;
  available_seats: number;
  price: string;
  organizer_id: number;
}

interface MyBookingJoinRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: 'confirmed' | 'cancelled';
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

interface BookingCancelLockRow extends BookingRecord {
  event_date: Date;
}

export const createBookingWithTransaction = async (
  eventId: number,
  attendeeId: number,
  ticketsBooked: number
): Promise<BookingRecord> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Lock the event row to prevent race-condition overselling
    const eventResult = await client.query<EventLockRow>(
      'SELECT id, date, available_seats, price, organizer_id FROM events WHERE id = $1 FOR UPDATE',
      [eventId]
    );

    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, 'Event not found');
    }

    if (event.organizer_id === attendeeId) {
      throw new AppError(403, 'Forbidden: Organizers cannot book tickets for their own events');
    }

    if (new Date(event.date) <= new Date()) {
      throw new AppError(400, 'Cannot book tickets for an event that has already passed');
    }

    if (event.available_seats < ticketsBooked) {
      throw new AppError(400, 'Insufficient available seats for this event');
    }

    const totalPrice = (Number(event.price) * ticketsBooked).toFixed(2);

    await client.query(
      'UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2',
      [ticketsBooked, eventId]
    );

    const bookingResult = await client.query<BookingRecord>(
      `
      INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
      VALUES ($1, $2, $3, $4, 'confirmed')
      RETURNING *
      `,
      [eventId, attendeeId, ticketsBooked, totalPrice]
    );

    await client.query('COMMIT');
    return bookingResult.rows[0]!;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const findBookingsByUserId = async (userId: number): Promise<MyBookingItem[]> => {
  const query = `
    SELECT
      b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
      e.id AS event_id, e.title AS event_title, e.date AS event_date, e.location AS event_location
    FROM bookings b
    JOIN events e ON b.event_id = e.id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC
  `;

  const result = await pool.query<MyBookingJoinRow>(query, [userId]);

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

export const cancelBookingWithTransaction = async (
  bookingId: number,
  userId: number
): Promise<BookingRecord> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const bookingResult = await client.query<BookingCancelLockRow>(
      `
      SELECT b.*, e.date AS event_date
      FROM bookings b
      JOIN events e ON b.event_id = e.id
      WHERE b.id = $1
      FOR UPDATE OF b, e
      `,
      [bookingId]
    );

    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    if (booking.attendee_id !== userId) {
      throw new AppError(403, 'Forbidden: You can only cancel your own bookings');
    }

    if (booking.status === 'cancelled') {
      throw new AppError(409, 'Booking is already cancelled');
    }

    if (new Date(booking.event_date) <= new Date()) {
      throw new AppError(400, 'Cannot cancel booking after the event has started or passed');
    }

    const updatedBookingResult = await client.query<BookingRecord>(
      `
      UPDATE bookings
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [bookingId]
    );

    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1, updated_at = NOW()
      WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id]
    );

    await client.query('COMMIT');
    return updatedBookingResult.rows[0]!;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};