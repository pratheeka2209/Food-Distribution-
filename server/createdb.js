import pg from 'pg';
const { Client } = pg;

const client = new Client({
  host: 'localhost',
  port: 5433,
  user: 'postgres',
  password: '2209',
  database: 'postgres', // connect to default db first
});

try {
  await client.connect();
  await client.query('CREATE DATABASE foodshare');
  console.log('✅ Database "foodshare" created successfully!');
  await client.end();
} catch (err) {
  if (err.message.includes('already exists')) {
    console.log('✅ Database "foodshare" already exists.');
  } else {
    console.error('❌ Error:', err.message);
  }
  await client.end();
}
