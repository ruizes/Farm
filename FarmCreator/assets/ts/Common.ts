import { _decorator, SpriteAtlas, resources, Asset, } from 'cc';
import { AudioController } from './AudioController';
const { ccclass, property } = _decorator;

export type GoldChangeCallback = (newGold: number, oldGold: number, change: number) => void;

@ccclass('Common')
export class Common {
    public cropAtlas: SpriteAtlas = null;
    public audioController: AudioController = null;
    private _gold: number = 100;
    private _goldChangeCallbacks: GoldChangeCallback[] = [];

    public get gold(): number {
        return this._gold;
    }

    public set gold(value: number) {
        const oldValue = this._gold;
        const change = value - oldValue;
        this._gold = value;
        this.notifyGoldChange(oldValue, change);
    }

    public addGold(amount: number): number {
        if (amount <= 0) return this._gold;
        const oldValue = this._gold;
        this._gold += amount;
        this.notifyGoldChange(oldValue, amount);
        console.log(`获得 ${amount} 金币，当前金币: ${this._gold}`);
        return this._gold;
    }

    public subtractGold(amount: number): boolean {
        if (amount <= 0 || this._gold < amount) return false;
        const oldValue = this._gold;
        this._gold -= amount;
        this.notifyGoldChange(oldValue, -amount);
        console.log(`花费 ${amount} 金币，当前金币: ${this._gold}`);
        return true;
    }

    public onGoldChange(callback: GoldChangeCallback): void {
        if (this._goldChangeCallbacks.indexOf(callback) === -1) {
            this._goldChangeCallbacks.push(callback);
        }
    }

    public offGoldChange(callback: GoldChangeCallback): void {
        const index = this._goldChangeCallbacks.indexOf(callback);
        if (index !== -1) {
            this._goldChangeCallbacks.splice(index, 1);
        }
    }

    private notifyGoldChange(oldValue: number, change: number): void {
        for (const callback of this._goldChangeCallbacks) {
            try {
                callback(this._gold, oldValue, change);
            } catch (e) {
                console.error("金币变更回调错误:", e);
            }
        }
    }

    public static getRandomNumber(min: number, max: number): number {
        return Math.floor(Math.random() * (max - min + 1) + min);
    }

    public static RealTimeToGameTime(day: number): number {
        return day / 60;
    }

    public static async loadResourceAsync<T extends Asset>(path: string, type: typeof Asset | null): Promise<any> {
        return new Promise((resolve, reject) => {
            resources.load(path, type, (err, asset) => {
                if (err) {
                    console.error(`资源加载失败 ${path}：`, err);
                    resolve(null);
                } else {
                    resolve(asset);
                }
            });
        });
    }
}
export let common: Common = new Common();


@ccclass('NaturalEnv')
export class NaturalEnv {
    public Temperature: number = 0;
    public Water: number = 0;
    public Fuel: number = 0;
    public Bug: number = 0;
    public Light: number = 0;
    public Wind: number = 0;
}