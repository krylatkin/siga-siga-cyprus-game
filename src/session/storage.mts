const key = 'siga-siga-game-v1';
type GameStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export function createGameStorage(getStorage: () => GameStorage) {
  return {
    load() {
      try {
        const storage = getStorage();
        const snapshot: unknown = JSON.parse(storage.getItem(key) ?? 'null');
        return { snapshot, theme: storage.getItem('siga-skin') || 'classic' };
      } catch {
        // Keep the original value when storage is unavailable or JSON is invalid.
        return null;
      }
    },
    save(snapshot: object) {
      try {
        getStorage().setItem(key, JSON.stringify(snapshot));
        return true;
      } catch {
        return false;
      }
    },
  };
}
