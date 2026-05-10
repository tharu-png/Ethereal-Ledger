import client from './client';

export const getUser = async (id) => {
  return client.get(`/users/${id}`);
};

export const updateUser = async (id, userData) => {
  return client.put(`/users/${id}`, userData);
};

export const createUser = async (userData) => {
  return client.post('/users', userData);
};
