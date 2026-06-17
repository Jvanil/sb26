// reportsService.js
// Firestore reads/writes for civic reports.
//
// Schema:
//   images: string[]        — every photo submitted for this issue
//   description: string     — set once, from the first report's AI read
//   location: {lat,lng,address} — set once, from the first report
//   issueType, severity, status, count, createdAt, updatedAt
//
// Duplicate-detection note: true pixel-level "is this the same photo"
// matching needs image embeddings and a vector index, which is overkill
// for a simple version of this page. Instead we use the AI's issueType
// (derived from the image) plus straight-line distance as a practical
// stand-in for "same issue, same place" — it catches the common case
// (five people photographing the same pothole) without extra infra.

import { db } from '../../../helpers/firebase.js';
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  query,
  where,
  getDocs,
  serverTimestamp,
  increment,
  arrayUnion,
} from 'firebase/firestore';

const REPORTS_COLLECTION = 'reports';
const NEARBY_RADIUS_METERS = 100;

export const SEVERITY_RANK = { low: 1, medium: 2, high: 3 };

function distanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Look for open reports of the same issue type within ~100m.
// Note: Firestore may prompt you to create a composite index the first
// time this query runs in a fresh project — that's expected, just follow
// the link it gives in the console.
export async function findSimilarReports({ issueType, lat, lng }) {
  const reportsQuery = query(
    collection(db, REPORTS_COLLECTION),
    where('issueType', '==', issueType),
    where('status', '==', 'open')
  );

  const snapshot = await getDocs(reportsQuery);
  const nearby = [];

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    if (!data.location) return;
    const distance = distanceMeters(lat, lng, data.location.lat, data.location.lng);
    if (distance <= NEARBY_RADIUS_METERS) {
      nearby.push({ id: docSnap.id, ...data, distanceMeters: Math.round(distance) });
    }
  });

  return nearby.sort((a, b) => a.distanceMeters - b.distanceMeters);
}

// Brand new report — the "no, this is a different issue" / "no matches found" path.
export async function createReport({ imageUrl, lat, lng, address, issueType, severity, description }) {
  const docRef = await addDoc(collection(db, REPORTS_COLLECTION), {
    images: [imageUrl],
    location: { lat, lng, address: address || null },
    issueType,
    severity,
    description,
    status: 'open',
    count: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

// "Yes, same event" path — adds this photo to the existing report's image
// list, bumps the count, and raises severity if this read came back worse.
// The original description and location are left untouched on purpose.
export async function mergeIntoReport(reportId, { imageUrl, severity }) {
  const reportRef = doc(db, REPORTS_COLLECTION, reportId);
  await updateDoc(reportRef, {
    images: arrayUnion(imageUrl),
    count: increment(1),
    severity,
    updatedAt: serverTimestamp(),
  });
}