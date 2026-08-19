import { NPCProfile } from '../simulation/types'

export const locations = {
  home: [0, 0, 0] as [number, number, number],
  cafe: [-10, 0, -15] as [number, number, number],
  park: [15, 0, -15] as [number, number, number],
  shop: [-5, 0, 10] as [number, number, number],
  office: [25, 0, 15] as [number, number, number],
  gym: [10, 0, 10] as [number, number, number],
  artStudio: [-20, 0, 5] as [number, number, number],
  apartments: [0, 0, 20] as [number, number, number],
}

export const initialNPCs: NPCProfile[] = [
  {
    id: 'npc_1', name: 'Maya', ageBand: 'Young', occupation: 'Café Worker', color: '#ffca3a',
    homeLocation: locations.apartments, workLocation: locations.cafe,
    personalityProfile: { kindness: 0.8, ambition: 0.4, riskTolerance: 0.3, sociality: 0.9, patience: 0.7, empathy: 0.8, discipline: 0.5 },
    baseSchedule: [
      { startHour: 6, action: 'GoHome' },
      { startHour: 8, action: 'Work', locationId: 'cafe' },
      { startHour: 15, action: 'Eat', locationId: 'shop' },
      { startHour: 16, action: 'Relax', locationId: 'park' },
      { startHour: 20, action: 'Sleep', locationId: 'apartments' }
    ]
  },
  {
    id: 'npc_2', name: 'Arjun', ageBand: 'Adult', occupation: 'Office Worker', color: '#1982c4',
    homeLocation: locations.home, workLocation: locations.office,
    personalityProfile: { kindness: 0.4, ambition: 0.9, riskTolerance: 0.6, sociality: 0.4, patience: 0.3, empathy: 0.4, discipline: 0.9 },
    baseSchedule: [
      { startHour: 7, action: 'GoHome' },
      { startHour: 8, action: 'Work', locationId: 'office' },
      { startHour: 13, action: 'Eat', locationId: 'cafe' },
      { startHour: 14, action: 'Work', locationId: 'office' },
      { startHour: 19, action: 'Exercise', locationId: 'gym' },
      { startHour: 22, action: 'Sleep', locationId: 'home' }
    ]
  },
  {
    id: 'npc_3', name: 'Ravi', ageBand: 'Young', occupation: 'Delivery Worker', color: '#ff595e',
    homeLocation: locations.apartments, workLocation: locations.shop,
    personalityProfile: { kindness: 0.7, ambition: 0.5, riskTolerance: 0.8, sociality: 0.7, patience: 0.4, empathy: 0.6, discipline: 0.6 },
    baseSchedule: [
      { startHour: 8, action: 'GoHome' },
      { startHour: 9, action: 'Work', locationId: 'shop' },
      { startHour: 14, action: 'Eat', locationId: 'cafe' },
      { startHour: 15, action: 'Work', locationId: 'shop' },
      { startHour: 18, action: 'Socialize', locationId: 'park' },
      { startHour: 23, action: 'Sleep', locationId: 'apartments' }
    ]
  },
  {
    id: 'npc_4', name: 'Anika', ageBand: 'Young', occupation: 'Student', color: '#8ac926',
    homeLocation: locations.home, workLocation: locations.cafe,
    personalityProfile: { kindness: 0.6, ambition: 0.7, riskTolerance: 0.5, sociality: 0.8, patience: 0.5, empathy: 0.7, discipline: 0.4 },
    baseSchedule: [
      { startHour: 9, action: 'GoHome' },
      { startHour: 10, action: 'Work', locationId: 'cafe' },
      { startHour: 14, action: 'Eat', locationId: 'park' },
      { startHour: 15, action: 'Relax', locationId: 'park' },
      { startHour: 23, action: 'Sleep', locationId: 'home' }
    ]
  },
  {
    id: 'npc_5', name: 'Dev', ageBand: 'Adult', occupation: 'Shopkeeper', color: '#011627',
    homeLocation: locations.apartments, workLocation: locations.shop,
    personalityProfile: { kindness: 0.5, ambition: 0.8, riskTolerance: 0.2, sociality: 0.6, patience: 0.8, empathy: 0.5, discipline: 0.8 },
    baseSchedule: [
      { startHour: 6, action: 'GoHome' },
      { startHour: 7, action: 'Work', locationId: 'shop' },
      { startHour: 19, action: 'Eat', locationId: 'cafe' },
      { startHour: 21, action: 'Sleep', locationId: 'apartments' }
    ]
  },
  {
    id: 'npc_6', name: 'Priya', ageBand: 'Adult', occupation: 'Office Worker', color: '#6a4c93',
    homeLocation: locations.apartments, workLocation: locations.office,
    personalityProfile: { kindness: 0.5, ambition: 0.8, riskTolerance: 0.4, sociality: 0.5, patience: 0.7, empathy: 0.6, discipline: 0.9 },
    baseSchedule: [
      { startHour: 7, action: 'GoHome' },
      { startHour: 9, action: 'Work', locationId: 'office' },
      { startHour: 13, action: 'Eat', locationId: 'cafe' },
      { startHour: 14, action: 'Work', locationId: 'office' },
      { startHour: 18, action: 'Relax', locationId: 'park' },
      { startHour: 22, action: 'Sleep', locationId: 'apartments' }
    ]
  },
  {
    id: 'npc_7', name: 'Karthik', ageBand: 'Adult', occupation: 'Fitness Enthusiast', color: '#e71d36',
    homeLocation: locations.home, workLocation: locations.gym,
    personalityProfile: { kindness: 0.5, ambition: 0.7, riskTolerance: 0.7, sociality: 0.6, patience: 0.4, empathy: 0.4, discipline: 0.9 },
    baseSchedule: [
      { startHour: 5, action: 'GoHome' },
      { startHour: 6, action: 'Exercise', locationId: 'gym' },
      { startHour: 10, action: 'Eat', locationId: 'cafe' },
      { startHour: 12, action: 'Work', locationId: 'gym' },
      { startHour: 18, action: 'Socialize', locationId: 'park' },
      { startHour: 22, action: 'Sleep', locationId: 'home' }
    ]
  },
  {
    id: 'npc_8', name: 'Meera', ageBand: 'Young', occupation: 'Artist', color: '#2ec4b6',
    homeLocation: locations.apartments, workLocation: locations.artStudio,
    personalityProfile: { kindness: 0.8, ambition: 0.5, riskTolerance: 0.6, sociality: 0.5, patience: 0.6, empathy: 0.9, discipline: 0.3 },
    baseSchedule: [
      { startHour: 10, action: 'GoHome' },
      { startHour: 11, action: 'Work', locationId: 'artStudio' },
      { startHour: 15, action: 'Eat', locationId: 'cafe' },
      { startHour: 16, action: 'Relax', locationId: 'park' },
      { startHour: 20, action: 'Work', locationId: 'artStudio' },
      { startHour: 2, action: 'Sleep', locationId: 'apartments' }
    ]
  },
  {
    id: 'npc_9', name: 'Sameer', ageBand: 'Elder', occupation: 'Retired', color: '#ff9f1c',
    homeLocation: locations.home, workLocation: locations.park,
    personalityProfile: { kindness: 0.9, ambition: 0.1, riskTolerance: 0.1, sociality: 0.6, patience: 0.9, empathy: 0.8, discipline: 0.7 },
    baseSchedule: [
      { startHour: 6, action: 'GoHome' },
      { startHour: 8, action: 'Explore', locationId: 'park' },
      { startHour: 12, action: 'Eat', locationId: 'cafe' },
      { startHour: 14, action: 'Sit', locationId: 'park' },
      { startHour: 18, action: 'Socialize', locationId: 'shop' },
      { startHour: 21, action: 'Sleep', locationId: 'home' }
    ]
  },
  {
    id: 'npc_10', name: 'Neha', ageBand: 'Young', occupation: 'Content Creator', color: '#fdffb6',
    homeLocation: locations.apartments, workLocation: locations.park,
    personalityProfile: { kindness: 0.6, ambition: 0.9, riskTolerance: 0.8, sociality: 0.9, patience: 0.3, empathy: 0.6, discipline: 0.5 },
    baseSchedule: [
      { startHour: 9, action: 'GoHome' },
      { startHour: 11, action: 'Explore', locationId: 'park' },
      { startHour: 14, action: 'Eat', locationId: 'cafe' },
      { startHour: 16, action: 'Socialize', locationId: 'shop' },
      { startHour: 20, action: 'Work', locationId: 'apartments' },
      { startHour: 1, action: 'Sleep', locationId: 'apartments' }
    ]
  }
]
