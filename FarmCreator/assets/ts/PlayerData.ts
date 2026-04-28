import { _decorator, sys } from 'cc';
import { CropData } from './Crop';
const { ccclass } = _decorator;

@ccclass('InventoryItem')
export class InventoryItem {
    public cropId: number = 0;
    public count: number = 0;

    constructor(cropId: number, count: number = 0) {
        this.cropId = cropId;
        this.count = count;
    }
}

@ccclass('PlayerData')
export class PlayerData {
    public static instance: PlayerData = null!;

    private _gold: number = 1000;
    private _level: number = 1;
    private _experience: number = 0;
    private _inventory: InventoryItem[] = [];
    private _selectedSeedId: number = 0;

    private static readonly STORAGE_KEY = "farm_player_data";

    constructor() {
        this.load();
        this.initDefaultInventory();
    }

    public static getInstance(): PlayerData {
        if (!PlayerData.instance) {
            PlayerData.instance = new PlayerData();
        }
        return PlayerData.instance;
    }

    private initDefaultInventory(): void {
        if (this._inventory.length === 0) {
            this.addToInventory(101, 5);
            this.addToInventory(102, 3);
            this._selectedSeedId = 101;
            this.save();
        }
    }

    public get gold(): number {
        return this._gold;
    }

    public get level(): number {
        return this._level;
    }

    public get experience(): number {
        return this._experience;
    }

    public get inventory(): InventoryItem[] {
        return this._inventory;
    }

    public get selectedSeedId(): number {
        return this._selectedSeedId;
    }

    public set selectedSeedId(id: number) {
        this._selectedSeedId = id;
    }

    public getExperienceForLevel(level: number): number {
        return level * 100;
    }

    public addGold(amount: number): boolean {
        if (amount < 0 && this._gold < Math.abs(amount)) {
            return false;
        }
        this._gold += amount;
        this.save();
        console.log(`金币变化: ${amount}, 当前金币: ${this._gold}`);
        return true;
    }

    public addExperience(amount: number): void {
        this._experience += amount;
        while (this._experience >= this.getExperienceForLevel(this._level)) {
            this._experience -= this.getExperienceForLevel(this._level);
            this._level++;
            console.log(`升级了！当前等级: ${this._level}`);
        }
        this.save();
    }

    public addToInventory(cropId: number, count: number): void {
        const existingItem = this._inventory.find(item => item.cropId === cropId);
        if (existingItem) {
            existingItem.count += count;
        } else {
            this._inventory.push(new InventoryItem(cropId, count));
        }
        this.save();
    }

    public removeFromInventory(cropId: number, count: number): boolean {
        const existingItem = this._inventory.find(item => item.cropId === cropId);
        if (!existingItem || existingItem.count < count) {
            return false;
        }
        existingItem.count -= count;
        if (existingItem.count <= 0) {
            const index = this._inventory.indexOf(existingItem);
            if (index > -1) {
                this._inventory.splice(index, 1);
            }
            if (this._selectedSeedId === cropId) {
                this._selectedSeedId = this._inventory.length > 0 ? this._inventory[0].cropId : 0;
            }
        }
        this.save();
        return true;
    }

    public getInventoryCount(cropId: number): number {
        const item = this._inventory.find(item => item.cropId === cropId);
        return item ? item.count : 0;
    }

    public hasSeed(cropId: number): boolean {
        return this.getInventoryCount(cropId) > 0;
    }

    public useSeed(cropId: number): boolean {
        return this.removeFromInventory(cropId, 1);
    }

    public save(): void {
        const data = {
            gold: this._gold,
            level: this._level,
            experience: this._experience,
            inventory: this._inventory.map(item => ({ cropId: item.cropId, count: item.count })),
            selectedSeedId: this._selectedSeedId
        };
        sys.localStorage.setItem(PlayerData.STORAGE_KEY, JSON.stringify(data));
    }

    public load(): void {
        const savedData = sys.localStorage.getItem(PlayerData.STORAGE_KEY);
        if (savedData) {
            try {
                const data = JSON.parse(savedData);
                this._gold = data.gold ?? 1000;
                this._level = data.level ?? 1;
                this._experience = data.experience ?? 0;
                this._selectedSeedId = data.selectedSeedId ?? 0;
                if (data.inventory) {
                    this._inventory = data.inventory.map((item: any) => 
                        new InventoryItem(item.cropId, item.count)
                    );
                }
                console.log("玩家数据加载成功");
            } catch (e) {
                console.error("解析玩家数据失败", e);
            }
        }
    }

    public reset(): void {
        this._gold = 1000;
        this._level = 1;
        this._experience = 0;
        this._inventory = [];
        this._selectedSeedId = 0;
        this.initDefaultInventory();
    }
}

export let playerData: PlayerData = PlayerData.getInstance();
