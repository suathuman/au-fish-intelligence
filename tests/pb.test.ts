import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
import { PB_SQL } from '../functions/lib/community';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (f: string) => { prepare(q: string): { all(...a: never[]): unknown[] }; exec(q: string): void } };

describe('PB badge is only shown when it is real', () => {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE posts (id TEXT, user_id TEXT, species TEXT, length_cm INTEGER, hidden INTEGER DEFAULT 0);
    INSERT INTO posts (id, user_id, species, length_cm) VALUES
      ('a1', 'ana', 'Egli', 28), ('a2', 'ana', 'Egli', 34), ('a3', 'ana', 'Egli', NULL),
      ('a4', 'ana', 'Hecht', 80),
      ('b1', 'ben', 'Egli', 40);
    INSERT INTO posts (id, user_id, species, length_cm, hidden) VALUES ('a5', 'ana', 'Egli', 50, 1);`);
  const pb = Object.fromEntries((db.prepare(`SELECT p.id, ${PB_SQL} AS pb FROM posts p WHERE p.hidden = 0`).all() as { id: string; pb: number }[]).map((r) => [r.id, r.pb]));
  it('marks the longest of a species once there are two measured catches', () => {
    expect(pb.a2).toBe(1);
    expect(pb.a1).toBe(0);
    expect(pb.a3).toBe(0); // no length, never a PB
  });
  it('a single measured catch is no record; other anglers and hidden posts do not count', () => {
    expect(pb.a4).toBe(0);
    expect(pb.b1).toBe(0);
  });
});
