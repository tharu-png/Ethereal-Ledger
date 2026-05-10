export class Subscription {
  constructor(data = {}) {
    this.id = data.id || crypto.randomUUID();
    this.userId = data.userId || '';
    this.name = data.name || '';
    this.planName = data.planName || '';
    this.icon = data.icon || 'subscriptions';
    
    this.amount = data.amount || 0;
    this.currency = data.currency || 'USD';
    this.billingCycle = data.billingCycle || 'monthly';
    
    this.nextBillingDate = data.nextBillingDate || null;
    this.startDate = data.startDate || new Date().toISOString();
    
    this.status = data.status || 'active';
    this.categoryId = data.categoryId || null;
    
    this.notificationSettings = {
      enabled: data.notificationSettings?.enabled ?? true,
      daysBefore: data.notificationSettings?.daysBefore ?? 3,
      ...data.notificationSettings
    };
    
    this.metadata = {
      lastUsedAt: data.metadata?.lastUsedAt || null,
      providerUrl: data.metadata?.providerUrl || null,
      notes: data.metadata?.notes || '',
      tags: data.metadata?.tags || [],
      ...data.metadata
    };
    
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      name: this.name,
      planName: this.planName,
      icon: this.icon,
      amount: this.amount,
      currency: this.currency,
      billingCycle: this.billingCycle,
      nextBillingDate: this.nextBillingDate,
      startDate: this.startDate,
      status: this.status,
      categoryId: this.categoryId,
      notificationSettings: this.notificationSettings,
      metadata: this.metadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  static fromJSON(data) {
    return new Subscription(data);
  }

  getYearlyCost() {
    return this.billingCycle === 'yearly' 
      ? this.amount 
      : this.amount * 12;
  }

  getMonthlyCost() {
    return this.billingCycle === 'monthly'
      ? this.amount
      : this.amount / 12;
  }

  isZombie(daysThreshold = 60) {
    if (!this.metadata.lastUsedAt) return false;
    const lastUsed = new Date(this.metadata.lastUsedAt);
    const now = new Date();
    const daysSinceUsed = (now - lastUsed) / (1000 * 60 * 60 * 24);
    return daysSinceUsed > daysThreshold;
  }

  daysUntilRenewal() {
    if (!this.nextBillingDate) return null;
    const renewal = new Date(this.nextBillingDate);
    const now = new Date();
    const diff = renewal - now;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }
}
