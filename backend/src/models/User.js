export class User {
  constructor(data = {}) {
    this.id = data.id || crypto.randomUUID();
    this.email = data.email || '';
    this.name = data.name || '';
    this.avatarUrl = data.avatarUrl || null;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
    
    this.preferences = {
      darkMode: data.preferences?.darkMode ?? false,
      pushNotifications: data.preferences?.pushNotifications ?? true,
      emailDigests: data.preferences?.emailDigests ?? false,
      defaultAlertDays: data.preferences?.defaultAlertDays ?? 3,
      currency: data.preferences?.currency || 'USD',
      ...data.preferences
    };
    
    this.subscriptionTier = data.subscriptionTier || 'free';
    this.tierExpiresAt = data.tierExpiresAt || null;
    
    this.security = {
      twoFactorEnabled: data.security?.twoFactorEnabled ?? false,
      passkeysEnabled: data.security?.passkeysEnabled ?? false,
      lastPasswordReset: data.security?.lastPasswordReset || null,
      ...data.security
    };
    
    this.metadata = {
      lastLoginAt: data.metadata?.lastLoginAt || null,
      loginCount: data.metadata?.loginCount || 0,
      ...data.metadata
    };
  }

  toJSON() {
    return {
      id: this.id,
      email: this.email,
      name: this.name,
      avatarUrl: this.avatarUrl,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      preferences: this.preferences,
      subscriptionTier: this.subscriptionTier,
      tierExpiresAt: this.tierExpiresAt,
      security: this.security,
      metadata: this.metadata
    };
  }

  static fromJSON(data) {
    return new User(data);
  }
}
