import { readPersistence } from './persistence.js';

describe('readPersistence', () => {
  it('readPersistence_unset_returnsInMemory', () => {
    const persistence = readPersistence({});

    expect(persistence).toEqual({ kind: 'in-memory' });
  });

  it('readPersistence_postgresWithUrl_returnsPostgres', () => {
    const persistence = readPersistence({
      PERSISTENCE: 'postgres',
      DATABASE_URL: 'postgresql://localhost/estore',
    });

    expect(persistence).toEqual({
      kind: 'postgres',
      databaseUrl: 'postgresql://localhost/estore',
    });
  });

  it('readPersistence_postgresWithoutUrl_throws', () => {
    expect(() => readPersistence({ PERSISTENCE: 'postgres' })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('readPersistence_unknownValue_throws', () => {
    expect(() => readPersistence({ PERSISTENCE: 'sqlserver' })).toThrow(
      /PERSISTENCE/,
    );
  });
});
