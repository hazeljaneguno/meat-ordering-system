import { fail } from '../middleware/errors.js';
export const activeStatuses = ['Out for delivery','On the way to your house'];
export function point(value) {
  if (value == null) return null;
  const { latitude, longitude } = value;
  if (typeof latitude !== 'number' || typeof longitude !== 'number' || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude)>85 || Math.abs(longitude)>180) fail('Invalid map location',400);
  return {latitude,longitude};
}
export function eta(minutes) {
  if (!Number.isInteger(minutes) || minutes<1 || minutes>360) fail('Enter 1 to 360 delivery minutes',400);
  return new Date(Date.now()+minutes*60000);
}
