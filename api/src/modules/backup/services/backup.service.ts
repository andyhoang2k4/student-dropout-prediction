import { Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import * as archiver from 'archiver';
import type { Writable } from 'stream';

@Injectable()
export class BackupService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  async streamBackupZip(output: Writable): Promise<void> {
    const archive = archiver('zip', { zlib: { level: 6 } });
    archive.pipe(output);

    const db = this.connection.db;
    if (!db) {
      throw new Error('Database connection not ready');
    }

    const collections = await db.listCollections().toArray();

    for (const col of collections) {
      if (col.name.startsWith('system.')) continue;

      const docs = await db.collection(col.name).find().toArray();
      const json = JSON.stringify(docs, null, 2);
      archive.append(json, { name: `${col.name}.json` });
    }

    await archive.finalize();
  }
}
