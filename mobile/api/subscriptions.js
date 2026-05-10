import client from './client';

export const getSubscriptions = (userId, filters = {}) => {
  const params = new URLSearchParams({ userId, ...filters });
  return client.get(`/subscriptions?${params}`);
};

export const getSubscription = (id) => client.get(`/subscriptions/${id}`);

export const createSubscription = (data) => client.post('/subscriptions', data);

export const updateSubscription = (id, data) => client.put(`/subscriptions/${id}`, data);

export const deleteSubscription = (id) => client.delete(`/subscriptions/${id}`);

export const updateSubscriptionStatus = (id, status) =>
  client.patch(`/subscriptions/${id}/status`, { status });

export const markAsUsed = (id) => client.patch(`/subscriptions/${id}/last-used`);
