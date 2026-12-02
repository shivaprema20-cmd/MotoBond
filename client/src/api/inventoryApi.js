import { apiClient } from './client';

export async function fetchCategories() {
  const { data } = await apiClient.get('/products/categories');
  return data.data;
}

export async function fetchProducts(params = {}) {
  const { data } = await apiClient.get('/products', { params });
  return data.data;
}

export async function fetchProductById(id) {
  const { data } = await apiClient.get(`/products/${id}`);
  return data.data;
}

export async function createProduct(payload) {
  const { data } = await apiClient.post('/products', payload);
  return data;
}

export async function updateProduct(id, payload) {
  const { data } = await apiClient.put(`/products/${id}`, payload);
  return data;
}

export async function deactivateProduct(id) {
  const { data } = await apiClient.delete(`/products/${id}`);
  return data;
}

export async function fetchVendors(params = {}) {
  const { data } = await apiClient.get('/vendors', { params });
  return data.data;
}

export async function fetchVendorById(id) {
  const { data } = await apiClient.get(`/vendors/${id}`);
  return data.data;
}

export async function createVendor(payload) {
  const { data } = await apiClient.post('/vendors', payload);
  return data;
}

export async function updateVendor(id, payload) {
  const { data } = await apiClient.put(`/vendors/${id}`, payload);
  return data;
}

export async function deactivateVendor(id) {
  const { data } = await apiClient.delete(`/vendors/${id}`);
  return data;
}

export async function fetchRolls(params = {}) {
  const { data } = await apiClient.get('/rolls', { params });
  return data.data;
}

export async function receiveStock(payload) {
  const { data } = await apiClient.post('/stock/receive', payload);
  return data;
}

export async function cutStock(payload) {
  const { data } = await apiClient.post('/stock/cut', payload);
  return data;
}

export async function adjustStock(payload) {
  const { data } = await apiClient.post('/stock/adjust', payload);
  return data;
}

export async function damageStock(payload) {
  const { data } = await apiClient.post('/stock/damage', payload);
  return data;
}

export async function fetchTransactions(params = {}) {
  const { data } = await apiClient.get('/transactions', { params });
  return data.data;
}

export async function fetchDashboardSummary() {
  const { data } = await apiClient.get('/dashboard/summary');
  return data.data;
}

export async function fetchEnquiries(params = {}) {
  const { data } = await apiClient.get('/enquiries', { params });
  return data.data;
}

export async function submitEnquiry(payload) {
  const { data } = await apiClient.post('/enquiries', payload);
  return data;
}
