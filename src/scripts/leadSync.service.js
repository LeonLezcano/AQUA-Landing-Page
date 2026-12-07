import { CloudFirstFirestoreSyncEngine } from './cloudSync.engine.js';

export class LeadSyncService {
  constructor() {
    this.remote = { adapter: null, uid: null, collectionName: 'aqua_leads' };
    this.tombstones = new Set();
  }

  configureRemote({ adapter, uid, collectionName = 'aqua_leads' } = {}) {
    this.remote = { adapter: adapter || null, uid: uid || null, collectionName };
  }

  async submitLead(leadData) {
    const item = {
      id: leadData.id || `LEAD-${Date.now()}`,
      ...leadData,
      updatedAt: new Date().toISOString()
    };
    try {
      if (typeof localStorage !== 'undefined') {
        const existing = JSON.parse(localStorage.getItem('aqua_leads') || '[]');
        existing.push(item);
        localStorage.setItem('aqua_leads', JSON.stringify(existing));
      }
    } catch {}

    if (this.remote.adapter && this.remote.uid) {
      return CloudFirstFirestoreSyncEngine.upsertDedicated({
        adapter: this.remote.adapter,
        uid: this.remote.uid,
        collectionName: this.remote.collectionName,
        ownerField: 'ownerId',
        item,
        schemaVersion: 1
      });
    }
    return { synced: false, payload: item };
  }

  async syncLeadsWithCloud(localLeads = []) {
    return CloudFirstFirestoreSyncEngine.syncDedicatedCollection({
      adapter: this.remote.adapter,
      uid: this.remote.uid,
      collectionName: this.remote.collectionName,
      ownerField: 'ownerId',
      localItems: localLeads,
      tombstones: this.tombstones,
      schemaVersion: 1
    });
  }
}

export const leadSyncService = new LeadSyncService();
