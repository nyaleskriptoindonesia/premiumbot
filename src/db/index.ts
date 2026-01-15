import { MongoClient, Db, Collection } from 'mongodb';
import { config, logger } from '../config/index.js';
import type { TrackedTokenDoc, AlertMessageDoc } from '../types/index.js';

let client: MongoClient | null = null;
let db: Db | null = null;

export interface Collections {
  tokens: Collection<TrackedTokenDoc>;
  alerts: Collection<AlertMessageDoc>;
}

let collections: Collections | null = null;

/**
 * Connect to MongoDB
 */
export async function connectToDatabase(): Promise<Db> {
  if (db) {
    return db;
  }

  try {
    logger.info('🔌 Connecting to MongoDB...');
    
    client = new MongoClient(config.mongodb.uri);
    await client.connect();
    
    db = client.db(config.mongodb.dbName);
    
    // Initialize collections
    collections = {
      tokens: db.collection<TrackedTokenDoc>('tokens'),
      alerts: db.collection<AlertMessageDoc>('alerts'),
    };
    
    // Create indexes
    await createIndexes();
    
    logger.info('✅ Connected to MongoDB successfully');
    return db;
  } catch (error) {
    logger.fatal({ error }, '❌ Failed to connect to MongoDB');
    process.exit(1);
  }
}

/**
 * Create database indexes for efficient queries
 */
async function createIndexes(): Promise<void> {
  if (!collections) return;
  
  // Tokens collection indexes
  await collections.tokens.createIndex({ tokenAddress: 1 }, { unique: true });
  await collections.tokens.createIndex({ isActive: 1 });
  await collections.tokens.createIndex({ detectedAt: -1 });
  await collections.tokens.createIndex({ lastUpdated: -1 });
  
  // Alerts collection indexes
  await collections.alerts.createIndex({ tokenAddress: 1 });
  await collections.alerts.createIndex({ messageId: 1 });
  await collections.alerts.createIndex({ createdAt: -1 });
  
  logger.info('📊 Database indexes created');
}

/**
 * Get collections
 */
export function getCollections(): Collections {
  if (!collections) {
    throw new Error('Database not connected. Call connectToDatabase() first.');
  }
  return collections;
}

/**
 * Get database instance
 */
export function getDatabase(): Db {
  if (!db) {
    throw new Error('Database not connected. Call connectToDatabase() first.');
  }
  return db;
}

/**
 * Disconnect from MongoDB
 */
export async function disconnectFromDatabase(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    collections = null;
    logger.info('🔌 Disconnected from MongoDB');
  }
}

/**
 * Health check
 */
export async function isDatabaseHealthy(): Promise<boolean> {
  try {
    if (!db) return false;
    await db.command({ ping: 1 });
    return true;
  } catch {
    return false;
  }
}
