export class Category {
  constructor(data = {}) {
    this.id = data.id || crypto.randomUUID();
    this.userId = data.userId || '';
    this.name = data.name || '';
    this.description = data.description || '';
    this.icon = data.icon || 'folder';
    this.color = data.color || null;
    this.sortOrder = data.sortOrder || 0;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      name: this.name,
      description: this.description,
      icon: this.icon,
      color: this.color,
      sortOrder: this.sortOrder,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  static fromJSON(data) {
    return new Category(data);
  }
}

export const DEFAULT_CATEGORIES = [
  { name: 'Entertainment', description: 'Digital Streaming & Recreation', icon: 'movie' },
  { name: 'Work', description: 'Professional Tools & Logistics', icon: 'work' },
  { name: 'Software', description: 'SaaS & Development Licenses', icon: 'developer_board' },
  { name: 'Utility', description: 'Core Infrastructure & Power', icon: 'bolt' },
  { name: 'Life', description: 'Wellness, Health & Vitality', icon: 'favorite' }
];
