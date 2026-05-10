import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', '..', 'data');

export class FileStorage {
  constructor(entityName) {
    this.entityName = entityName;
    this.filePath = path.join(DATA_DIR, `${entityName}.json`);
    this.ensureDataDir();
  }

  async ensureDataDir() {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
    } catch (error) {
      console.error(`Failed to create data directory: ${error.message}`);
    }
  }

  async readAll() {
    try {
      const data = await fs.readFile(this.filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  async writeAll(data) {
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  async findAll(filter = {}) {
    let items = await this.readAll();
    
    if (Object.keys(filter).length > 0) {
      items = items.filter(item => {
        return Object.entries(filter).every(([key, value]) => {
          if (typeof value === 'object' && value !== null) {
            return this.deepCompare(item[key], value);
          }
          return item[key] === value;
        });
      });
    }
    
    return items;
  }

  async findById(id) {
    const items = await this.readAll();
    return items.find(item => item.id === id) || null;
  }

  async findOne(filter = {}) {
    const items = await this.findAll(filter);
    return items[0] || null;
  }

  async create(data) {
    const items = await this.readAll();
    items.push(data);
    await this.writeAll(items);
    return data;
  }

  async update(id, updates) {
    const items = await this.readAll();
    const index = items.findIndex(item => item.id === id);
    
    if (index === -1) {
      return null;
    }
    
    items[index] = {
      ...items[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };
    
    await this.writeAll(items);
    return items[index];
  }

  async delete(id) {
    const items = await this.readAll();
    const index = items.findIndex(item => item.id === id);
    
    if (index === -1) {
      return false;
    }
    
    items.splice(index, 1);
    await this.writeAll(items);
    return true;
  }

  async count(filter = {}) {
    const items = await this.findAll(filter);
    return items.length;
  }

  async exists(id) {
    const item = await this.findById(id);
    return item !== null;
  }

  deepCompare(obj, filter) {
    if (typeof filter !== 'object' || filter === null) {
      return obj === filter;
    }
    
    for (const [key, value] of Object.entries(filter)) {
      if (typeof value === 'object' && value !== null) {
        if (!this.deepCompare(obj?.[key], value)) {
          return false;
        }
      } else if (obj?.[key] !== value) {
        return false;
      }
    }
    
    return true;
  }
}
