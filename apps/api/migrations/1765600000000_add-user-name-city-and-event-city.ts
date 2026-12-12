import type { MigrationBuilder } from 'node-pg-migrate';

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.addColumns('users', {
    name: { type: 'text', notNull: true, default: '' },
    city: { type: 'text', notNull: true, default: '' },
  });

  pgm.sql(`
    UPDATE users
       SET name = CASE WHEN name = '' THEN split_part(email, '@', 1) ELSE name END,
           city = CASE WHEN city = '' THEN 'Bangalore' ELSE city END
  `);

  pgm.alterColumn('users', 'name', { default: null });
  pgm.alterColumn('users', 'city', { default: null });

  pgm.addColumns('events', {
    city: { type: 'text', notNull: true, default: '' },
  });

  pgm.sql(`
    UPDATE events
       SET city = CASE
         WHEN venue ILIKE '%bengaluru%' OR venue ILIKE '%bangalore%' THEN 'Bangalore'
         WHEN venue ILIKE '%hyderabad%' THEN 'Hyderabad'
         WHEN venue ILIKE '%chennai%' THEN 'Chennai'
         WHEN venue ILIKE '%pune%' THEN 'Pune'
         WHEN venue ILIKE '%mumbai%' THEN 'Mumbai'
         ELSE 'Bangalore'
       END
     WHERE city = ''
  `);

  pgm.alterColumn('events', 'city', { default: null });
  pgm.createIndex('events', 'city');
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropIndex('events', 'city');
  pgm.dropColumns('events', ['city']);
  pgm.dropColumns('users', ['name', 'city']);
}
