import AsyncStorage from '@react-native-async-storage/async-storage';

const HIDDEN_GROUPS_KEY = '@hiddenGroups';

export interface HiddenGroupsManager {
  getHiddenGroups: () => Promise<string[]>;
  hideGroup: (groupId: string) => Promise<void>;
  showGroup: (groupId: string) => Promise<void>;
  isGroupHidden: (groupId: string) => Promise<boolean>;
  clearAllHiddenGroups: () => Promise<void>;
}

class HiddenGroupsStorage implements HiddenGroupsManager {
  async getHiddenGroups(): Promise<string[]> {
    try {
      const hiddenGroupsJson = await AsyncStorage.getItem(HIDDEN_GROUPS_KEY);
      return hiddenGroupsJson ? JSON.parse(hiddenGroupsJson) : [];
    } catch (error) {
      console.error('Error getting hidden groups:', error);
      return [];
    }
  }

  async hideGroup(groupId: string): Promise<void> {
    try {
      const hiddenGroups = await this.getHiddenGroups();
      if (!hiddenGroups.includes(groupId)) {
        hiddenGroups.push(groupId);
        await AsyncStorage.setItem(HIDDEN_GROUPS_KEY, JSON.stringify(hiddenGroups));
        console.log(`Group ${groupId} has been hidden`);
      }
    } catch (error) {
      console.error('Error hiding group:', error);
      throw error;
    }
  }

  async showGroup(groupId: string): Promise<void> {
    try {
      const hiddenGroups = await this.getHiddenGroups();
      const updatedGroups = hiddenGroups.filter(id => id !== groupId);
      await AsyncStorage.setItem(HIDDEN_GROUPS_KEY, JSON.stringify(updatedGroups));
      console.log(`Group ${groupId} is now visible`);
    } catch (error) {
      console.error('Error showing group:', error);
      throw error;
    }
  }

  async isGroupHidden(groupId: string): Promise<boolean> {
    try {
      const hiddenGroups = await this.getHiddenGroups();
      return hiddenGroups.includes(groupId);
    } catch (error) {
      console.error('Error checking if group is hidden:', error);
      return false;
    }
  }

  async clearAllHiddenGroups(): Promise<void> {
    try {
      await AsyncStorage.removeItem(HIDDEN_GROUPS_KEY);
      console.log('All hidden groups cleared');
    } catch (error) {
      console.error('Error clearing hidden groups:', error);
      throw error;
    }
  }
}

export const hiddenGroupsManager = new HiddenGroupsStorage();
