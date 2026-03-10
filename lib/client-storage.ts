import type { StorageLike } from "@/lib/chat.shared";

class MemoryStorage implements StorageLike {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

class SafeBrowserStorage implements StorageLike {
  private readonly fallback = new MemoryStorage();
  private storageAvailable = false;
  private checkedAvailability = false;

  private getStorage(): StorageLike {
    if (typeof window === "undefined") {
      return this.fallback;
    }

    if (!this.checkedAvailability) {
      this.checkedAvailability = true;

      try {
        const testKey = "__storage_probe__";
        window.localStorage.setItem(testKey, "1");
        window.localStorage.removeItem(testKey);
        this.storageAvailable = true;
      } catch {
        this.storageAvailable = false;
      }
    }

    return this.storageAvailable ? window.localStorage : this.fallback;
  }

  getItem(key: string): string | null {
    try {
      return this.getStorage().getItem(key);
    } catch {
      this.storageAvailable = false;
      return this.fallback.getItem(key);
    }
  }

  setItem(key: string, value: string): void {
    try {
      this.getStorage().setItem(key, value);
    } catch {
      this.storageAvailable = false;
      this.fallback.setItem(key, value);
    }
  }

  removeItem(key: string): void {
    try {
      this.getStorage().removeItem(key);
    } catch {
      this.storageAvailable = false;
      this.fallback.removeItem(key);
    }
  }
}

let sharedClientStorage: StorageLike | null = null;

export function getClientStorage(): StorageLike {
  if (!sharedClientStorage) {
    sharedClientStorage = new SafeBrowserStorage();
  }

  return sharedClientStorage;
}

