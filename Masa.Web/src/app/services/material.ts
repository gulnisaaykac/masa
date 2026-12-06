import { Injectable } from '@angular/core';

export interface StudyMaterial {
  id: number;
  courseId: number;
  name: string;
  file: Blob;
  type: string;
  addedAt: Date;
  backendMaterialId?: number;
}

@Injectable({
  providedIn: 'root'
})
export class MaterialService {

  private dbName = 'MasaMaterials';
  private storeName = 'materials';

  private dbPromise: Promise<IDBDatabase>;

  constructor() {
    this.dbPromise = this.openDatabase();
  }

  private openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(this.storeName)) {
          const store = db.createObjectStore(this.storeName, {
            keyPath: 'id'
          });

          store.createIndex('courseId', 'courseId', { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async addMaterial(
  courseId: number,
  file: File,
  backendMaterialId?: number
): Promise<void> {
  const db = await this.dbPromise;

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(this.storeName, 'readwrite');
    const store = transaction.objectStore(this.storeName);

    store.add({
      id: Date.now(),
      courseId,
      backendMaterialId,
      name: file.name,
      file,
      type: file.type,
      addedAt: new Date()
    });

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

  async getMaterialsByCourse(courseId: number): Promise<StudyMaterial[]> {
    const db = await this.dbPromise;

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.index('courseId').getAll(courseId);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

async getAllMaterials(): Promise<StudyMaterial[]> {
  const db = await this.dbPromise;

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(this.storeName, 'readonly');
    const store = transaction.objectStore(this.storeName);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

  async getMaterialById(id: number): Promise<StudyMaterial | undefined> {
  const db = await this.dbPromise;

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(this.storeName, 'readonly');
    const store = transaction.objectStore(this.storeName);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

  async deleteMaterial(id: number): Promise<void> {
    const db = await this.dbPromise;

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);

      store.delete(id);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  getFile(material: StudyMaterial): Blob {
    return material.file;
  }
}
