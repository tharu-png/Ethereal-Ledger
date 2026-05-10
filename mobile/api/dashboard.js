import client from './client';

export const getDashboard = (userId) =>
  client.get(`/dashboard?userId=${userId}`);

export const getUpcomingRenewals = (userId, days = 30) =>
  client.get(`/dashboard/upcoming?userId=${userId}&days=${days}`);

export const getZombies = (userId, days = 60) =>
  client.get(`/dashboard/zombies?userId=${userId}&days=${days}`);

export const getDistribution = (userId) =>
  client.get(`/dashboard/distribution?userId=${userId}`);

export const getCalendar = (userId, year, month) =>
  client.get(`/dashboard/calendar/${year}/${month}?userId=${userId}`);

export const getHealthScore = (userId) =>
  client.get(`/dashboard/health?userId=${userId}`);
