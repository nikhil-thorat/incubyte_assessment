import type { MigrationBuilder } from 'node-pg-migrate';

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.createTable('users', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    email: { type: 'text', notNull: true, unique: true },
    password_hash: { type: 'text', notNull: true },
    role: {
      type: 'text',
      notNull: true,
      default: 'user',
      check: "role IN ('user', 'admin')",
    },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });

  pgm.createTable('events', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    event_code: { type: 'text', notNull: true, unique: true },
    name: { type: 'text', notNull: true },
    venue: { type: 'text', notNull: true },
    category: { type: 'text', notNull: true },
    starts_at: { type: 'timestamptz', notNull: true },
    ticket_price_minor: {
      type: 'integer',
      notNull: true,
      check: 'ticket_price_minor >= 0',
    },
    available_seats: {
      type: 'integer',
      notNull: true,
      check: 'available_seats >= 0',
    },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    updated_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });

  pgm.createTable('bookings', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    user_id: {
      type: 'uuid',
      notNull: true,
      references: 'users',
      onDelete: 'RESTRICT',
    },
    event_id: {
      type: 'uuid',
      notNull: true,
      references: 'events',
      onDelete: 'RESTRICT',
    },
    tickets: { type: 'integer', notNull: true, check: 'tickets >= 1' },
    total_price_minor: {
      type: 'integer',
      notNull: true,
      check: 'total_price_minor >= 0',
    },
    status: {
      type: 'text',
      notNull: true,
      default: 'confirmed',
      check: "status IN ('confirmed', 'cancelled')",
    },
    booked_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
  });

  pgm.createIndex('events', 'starts_at');
  pgm.createIndex('bookings', ['user_id', 'booked_at']);
  pgm.createIndex('bookings', 'event_id');
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable('bookings');
  pgm.dropTable('events');
  pgm.dropTable('users');
}
