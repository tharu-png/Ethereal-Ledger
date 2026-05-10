import { SupabaseStorage } from './SupabaseStorage.js';
import { Subscription } from '../models/Subscription.js';

export class DashboardService {
  constructor() {
    this.subscriptions = new SupabaseStorage('subscriptions');
    this.categories = new SupabaseStorage('categories');
    this.CATEGORY_MAP = {
      ent: { name: 'Entertainment', icon: 'movie', color: '#FFD700' },
      work: { name: 'Work', icon: 'work', color: '#00BFFF' },
      soft: { name: 'Software', icon: 'developer-board', color: '#32CD32' },
      util: { name: 'Utility', icon: 'bolt', color: '#FF4500' },
      life: { name: 'Life', icon: 'favorite', color: '#9370DB' },
      uncategorized: { name: 'Other', icon: 'folder', color: '#B0BEC5' }
    };
  }

  async getDashboardData(userId) {
    const [subscriptions, categories] = await Promise.all([
      this.subscriptions.findAll({ userId }),
      this.categories.findAll({ userId })
    ]);

    const activeSubs = subscriptions.filter(s => s.status === 'active');
    console.log(`[DEBUG] Dashboard requested for user ${userId}. Found ${activeSubs.length} active subscriptions.`);

    return {
      totalMonthlyBurn: this.calculateMonthlyBurn(activeSubs),
      totalYearlyCommitment: this.calculateYearlyCommitment(activeSubs),
      activeSubscriptionsCount: activeSubs.length,
      upcomingRenewals: this.getUpcomingRenewals(activeSubs, categories, 30),
      categoryDistribution: this.getCategoryDistribution(activeSubs, categories),
      pulseTrend: this.calculatePulseTrend(activeSubs),
      zombies: this.getZombieSubscriptions(activeSubs, categories),
      healthScore: this.calculateHealthScore(activeSubs)
    };
  }

  calculateMonthlyBurn(subscriptions) {
    return subscriptions.reduce((total, sub) => {
      const subscription = Subscription.fromJSON(sub);
      return total + subscription.getMonthlyCost();
    }, 0);
  }

  calculateYearlyCommitment(subscriptions) {
    return subscriptions.reduce((total, sub) => {
      const subscription = Subscription.fromJSON(sub);
      return total + subscription.getYearlyCost();
    }, 0);
  }

  getUpcomingRenewals(subscriptions, categories, daysThreshold = 30) {
    const now = new Date();
    const threshold = new Date(now.getTime() + daysThreshold * 24 * 60 * 60 * 1000);

    return subscriptions
      .filter(sub => {
        if (!sub.nextBillingDate) return false;
        const renewal = new Date(sub.nextBillingDate);
        return renewal >= now && renewal <= threshold;
      })
      .map(sub => {
        const subscription = Subscription.fromJSON(sub);
        const renewal = new Date(sub.nextBillingDate);
        const daysUntil = Math.ceil((renewal - now) / (1000 * 60 * 60 * 24));

        const catId = sub.categoryId || 'uncategorized';
        const category = categories.find(c => c.id === catId) || this.CATEGORY_MAP[catId] || this.CATEGORY_MAP.uncategorized;

        return {
          ...sub,
          daysUntilRenewal: daysUntil,
          isUrgent: daysUntil <= 3,
          category: {
            id: catId,
            name: category.name,
            icon: category.icon,
            color: category.color || this.CATEGORY_MAP[catId]?.color || '#c6c6c6'
          },
          formattedDate: renewal.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          })
        };
      })
      .sort((a, b) => a.daysUntilRenewal - b.daysUntilRenewal);

    console.log(`[DEBUG] Returning ${renewals.length} renewals. Example category for first:`, renewals[0]?.category?.name);
    return renewals;
  }

  getCategoryDistribution(subscriptions, categories) {
    const totalMonthly = this.calculateMonthlyBurn(subscriptions);

    const distribution = {};
    subscriptions.forEach(sub => {
      const catId = sub.categoryId || 'uncategorized';
      if (!distribution[catId]) {
        const category = categories.find(c => c.id === catId) || this.CATEGORY_MAP[catId] || this.CATEGORY_MAP.uncategorized;
        distribution[catId] = {
          id: catId,
          name: category.name,
          icon: category.icon,
          color: category.color || this.CATEGORY_MAP[catId]?.color || '#c6c6c6',
          count: 0,
          monthlyTotal: 0
        };
      }
      distribution[catId].count++;
      const subscription = Subscription.fromJSON(sub);
      distribution[catId].monthlyTotal += subscription.getMonthlyCost();
    });

    return Object.values(distribution).map(cat => ({
      ...cat,
      percentage: totalMonthly > 0
        ? Math.round((cat.monthlyTotal / totalMonthly) * 100)
        : 0
    })).sort((a, b) => b.monthlyTotal - a.monthlyTotal);
  }

  calculatePulseTrend(subscriptions) {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    const thisMonthSubs = subscriptions.filter(sub => {
      const created = new Date(sub.createdAt);
      return created.getMonth() === currentMonth && created.getFullYear() === currentYear;
    });

    const lastMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const lastMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear;

    const lastMonthSubs = subscriptions.filter(sub => {
      const created = new Date(sub.createdAt);
      return created.getMonth() === lastMonth && created.getFullYear() === lastMonthYear;
    });

    const thisMonthCost = this.calculateMonthlyBurn(thisMonthSubs);
    const lastMonthCost = this.calculateMonthlyBurn(lastMonthSubs);

    const change = lastMonthCost > 0
      ? ((thisMonthCost - lastMonthCost) / lastMonthCost) * 100
      : 0;

    return {
      percentage: Math.round(change),
      direction: change >= 0 ? 'up' : 'down',
      thisMonthCost,
      lastMonthCost
    };
  }

  getZombieSubscriptions(subscriptions, categories, daysThreshold = 60) {
    return subscriptions
      .filter(sub => {
        if (!sub.metadata?.lastUsedAt) return false;
        const lastUsed = new Date(sub.metadata.lastUsedAt);
        const daysSince = (new Date() - lastUsed) / (1000 * 60 * 60 * 24);
        return daysSince > daysThreshold;
      })
      .map(sub => {
        const lastUsed = new Date(sub.metadata.lastUsedAt);
        const daysSince = Math.floor((new Date() - lastUsed) / (1000 * 60 * 60 * 24));
        const subscription = Subscription.fromJSON(sub);

        const catId = sub.categoryId || 'uncategorized';
        const category = categories?.find(c => c.id === catId) || this.CATEGORY_MAP[catId] || this.CATEGORY_MAP.uncategorized;

        return {
          ...sub,
          daysSinceUsed: daysSince,
          category: {
            id: catId,
            name: category.name,
            icon: category.icon,
            color: category.color || this.CATEGORY_MAP[catId]?.color || '#c6c6c6'
          },
          monthlyCost: subscription.getMonthlyCost(),
          yearlyWaste: subscription.getYearlyCost()
        };
      })
      .sort((a, b) => b.daysSinceUsed - a.daysSinceUsed);
  }

  calculateHealthScore(subscriptions) {
    if (subscriptions.length === 0) return 100;

    const zombies = this.getZombieSubscriptions(subscriptions);
    const zombiePenalty = (zombies.length / subscriptions.length) * 30;

    const duplicateCategories = this.detectCategoryOverlap(subscriptions);
    const overlapPenalty = duplicateCategories.length * 5;

    const score = Math.max(0, Math.min(100, 100 - zombiePenalty - overlapPenalty));

    return {
      score: Math.round(score),
      maxScore: 100,
      zombiePenalty: Math.round(zombiePenalty),
      overlapPenalty,
      improvementSuggestion: zombies.length > 0
        ? `You have ${zombies.length} unused subscription${zombies.length > 1 ? 's' : ''}. Canceling would save $${Math.round(zombies.reduce((sum, z) => sum + z.yearlyWaste, 0))}/year.`
        : 'Your subscription health is excellent!'
    };
  }

  detectCategoryOverlap(subscriptions) {
    const categoryGroups = {};
    subscriptions.forEach(sub => {
      const catId = sub.categoryId || 'uncategorized';
      if (!categoryGroups[catId]) categoryGroups[catId] = [];
      categoryGroups[catId].push(sub);
    });

    return Object.entries(categoryGroups)
      .filter(([_, subs]) => subs.length > 2)
      .map(([catId, subs]) => ({
        categoryId: catId,
        count: subs.length,
        subscriptions: subs.map(s => s.name)
      }));
  }

  async getCalendarData(userId, year, month) {
    const [subscriptions, categories] = await Promise.all([
      this.subscriptions.findAll({ userId, status: 'active' }),
      this.categories.findAll({ userId })
    ]);

    const startOfMonth = new Date(year, month - 1, 1);
    const endOfMonth = new Date(year, month, 0);

    const renewals = subscriptions.filter(sub => {
      if (!sub.nextBillingDate) return false;
      const renewal = new Date(sub.nextBillingDate);
      return renewal >= startOfMonth && renewal <= endOfMonth;
    });

    const dailyTotal = {};
    renewals.forEach(sub => {
      const day = new Date(sub.nextBillingDate).getDate();
      if (!dailyTotal[day]) dailyTotal[day] = 0;
      dailyTotal[day] += sub.amount;
    });

    return {
      year,
      month,
      renewals: renewals.map(sub => {
        const category = categories.find(c => c.id === sub.categoryId);
        return {
          ...sub,
          day: new Date(sub.nextBillingDate).getDate(),
          category: category ? { name: category.name, icon: category.icon } : { name: 'Uncategorized', icon: 'folder' }
        };
      }),
      dailyTotals: dailyTotal,
      monthlyForecast: renewals.reduce((sum, sub) => {
        const s = Subscription.fromJSON(sub);
        return sum + s.getMonthlyCost();
      }, 0)
    };
  }
}
