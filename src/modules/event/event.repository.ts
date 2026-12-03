import { pool } from '../../config/db.js';

export interface EventRecord {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string; // NUMERIC(10,2) comes back as exact string e.g. "1500.00"
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizer extends EventRecord {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

interface EventJoinRow extends EventRecord {
  org_id: number;
  org_name: string;
  org_email: string;
}

export interface CreateEventRepoInput {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
  organizer_id: number;
}

export interface UpdateEventRepoFields {
  title?: string | undefined;
  description?: string | undefined;
  category?: string | undefined;
  date?: string | undefined;
  location?: string | undefined;
  total_seats?: number | undefined;
  available_seats?: number | undefined;
  price?: number | undefined;
}

export const createEvent = async (data: CreateEventRepoInput): Promise<EventRecord> => {
  const query = `
    INSERT INTO events (
      title, description, category, date, location,
      total_seats, available_seats, price, organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *
  `;
  const result = await pool.query<EventRecord>(query, [
    data.title,
    data.description,
    data.category,
    data.date,
    data.location,
    data.total_seats,
    data.price,
    data.organizer_id,
  ]);
  return result.rows[0]!;
};

export const findAllEvents = async (search?: string): Promise<EventRecord[]> => {
  if (search) {
    const query = `
      SELECT * FROM events
      WHERE title ILIKE $1 OR description ILIKE $1
      ORDER BY created_at DESC
    `;
    const result = await pool.query<EventRecord>(query, [`%${search}%`]);
    return result.rows;
  }

  const result = await pool.query<EventRecord>('SELECT * FROM events ORDER BY created_at DESC');
  return result.rows;
};

export const findEventById = async (id: number): Promise<EventRecord | null> => {
  const result = await pool.query<EventRecord>('SELECT * FROM events WHERE id = $1', [id]);
  return result.rows[0] ?? null;
};

export const findEventByIdWithOrganizer = async (
  id: number
): Promise<EventWithOrganizer | null> => {
  const query = `
    SELECT
      e.id, e.title, e.description, e.category, e.date, e.location,
      e.total_seats, e.available_seats, e.price, e.organizer_id,
      e.created_at, e.updated_at,
      u.id AS org_id, u.name AS org_name, u.email AS org_email
    FROM events e
    JOIN users u ON e.organizer_id = u.id
    WHERE e.id = $1
  `;
  const result = await pool.query<EventJoinRow>(query, [id]);
  const row = result.rows[0];
  if (!row) return null;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.org_id,
      name: row.org_name,
      email: row.org_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

export const getConfirmedSoldTickets = async (eventId: number): Promise<number> => {
  const query = `
    SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
    FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
  `;
  const result = await pool.query<{ sold: number }>(query, [eventId]);
  return result.rows[0]?.sold ?? 0;
};

export const countConfirmedBookings = async (eventId: number): Promise<number> => {
  const query = `
    SELECT COUNT(*)::int AS count
    FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
  `;
  const result = await pool.query<{ count: number }>(query, [eventId]);
  return result.rows[0]?.count ?? 0;
};

export const updateEventById = async (
  id: number,
  fields: UpdateEventRepoFields
): Promise<EventRecord> => {
  const setClauses: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  const allowedKeys: Array<keyof UpdateEventRepoFields> = [
    'title',
    'description',
    'category',
    'date',
    'location',
    'total_seats',
    'available_seats',
    'price',
  ];

  for (const key of allowedKeys) {
    const val = fields[key];
    if (val !== undefined) {
      setClauses.push(`${key} = $${paramIndex}`);
      values.push(val);
      paramIndex++;
    }
  }

  setClauses.push('updated_at = NOW()');
  values.push(id);

  const query = `
    UPDATE events
    SET ${setClauses.join(', ')}
    WHERE id = $${paramIndex}
    RETURNING *
  `;
  const result = await pool.query<EventRecord>(query, values);
  return result.rows[0]!;
};

export const deleteEventById = async (id: number): Promise<void> => {
  await pool.query('DELETE FROM events WHERE id = $1', [id]);
};