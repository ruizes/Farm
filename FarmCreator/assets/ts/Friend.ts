import { _decorator, SpriteAtlas } from 'cc';
import { Common, common } from './Common';
import { CropNode, CropIdRange } from './Crop';

const { ccclass, property } = _decorator;

export enum FriendWaterStatus {
    NotNeeded = 0,
    Needed = 1,
}

export class FriendCropData {
    public id: number = 0;
    public tileX: number = 0;
    public tileY: number = 0;
    public isMature: boolean = false;
    public needsWater: boolean = false;
    public currentLifecycleIndex: number = 0;
    public plantTime: number = 0;
    public lifecycleStartTime: number = 0;
    public harvestTimes: number = 0;
    public value: number = 10;
    public name: string = '';
    public wasStolen: boolean = false;
    public waterHelpCount: number = 0;

    constructor(cropId: number, x: number, y: number) {
        this.id = cropId;
        this.tileX = x;
        this.tileY = y;
        this.plantTime = Date.now();
        this.lifecycleStartTime = Date.now();
        this.value = Common.getRandomNumber(8, 20);
    }
}

export class FriendData {
    public id: number = 0;
    public name: string = '';
    public avatar: string = '';
    public level: number = 1;
    public crops: FriendCropData[] = [];
    public lastVisitTime: number = 0;
    public stolenToday: number = 0;
    public waterHelpToday: number = 0;

    constructor(id: number, name: string, level: number) {
        this.id = id;
        this.name = name;
        this.level = level;
    }
}

export enum FarmMode {
    Player = 0,
    Friend = 1,
}

@ccclass('FriendManager')
export class FriendManager {
    public static friends: FriendData[] = [];
    public static currentViewingFriend: FriendData | null = null;
    public static farmMode: FarmMode = FarmMode.Player;
    public static initialized: boolean = false;

    public static init(): void {
        if (FriendManager.initialized) return;

        console.log("初始化好友系统...");

        const friend1 = new FriendData(1, "小明", 5);
        const friend2 = new FriendData(2, "小红", 8);
        const friend3 = new FriendData(3, "小刚", 3);

        FriendManager.friends = [friend1, friend2, friend3];

        for (const friend of FriendManager.friends) {
            FriendManager.initFriendCrops(friend);
        }

        FriendManager.initialized = true;
        console.log("好友系统初始化完成");
    }

    public static initFriendCrops(friend: FriendData): void {
        friend.crops = [];
        const widthCount = 4;
        const heightCount = 2;

        for (let x = 0; x < widthCount; x++) {
            for (let y = 0; y < heightCount; y++) {
                const cropId = Common.getRandomNumber(CropIdRange.Low, CropIdRange.High);
                const cropData = new FriendCropData(cropId, x, y);

                const randomMinutes = Common.getRandomNumber(0, 120);
                cropData.lifecycleStartTime = Date.now() - randomMinutes * 60 * 1000;
                cropData.plantTime = cropData.lifecycleStartTime;

                if (Common.getRandomNumber(1, 10) <= 6) {
                    cropData.isMature = true;
                }

                if (Common.getRandomNumber(1, 10) <= 7) {
                    cropData.needsWater = true;
                }

                friend.crops.push(cropData);
            }
        }
    }

    public static getFriendById(id: number): FriendData | null {
        for (const friend of FriendManager.friends) {
            if (friend.id === id) {
                return friend;
            }
        }
        return null;
    }

    public static setCurrentFriend(friend: FriendData | null): void {
        FriendManager.currentViewingFriend = friend;
        if (friend) {
            FriendManager.farmMode = FarmMode.Friend;
            friend.lastVisitTime = Date.now();
        } else {
            FriendManager.farmMode = FarmMode.Player;
        }
    }

    public static canStealFromFriend(friend: FriendData, crop: FriendCropData): boolean {
        if (!crop.isMature) return false;
        if (crop.wasStolen) return false;
        if (friend.stolenToday >= 10) return false;
        return true;
    }

    public static stealCrop(friend: FriendData, crop: FriendCropData): number {
        if (!FriendManager.canStealFromFriend(friend, crop)) {
            return 0;
        }

        const stolenValue = Math.floor(crop.value * 0.3);
        crop.wasStolen = true;
        crop.isMature = false;
        friend.stolenToday++;

        console.log(`从 ${friend.name} 偷取了作物，获得 ${stolenValue} 金币（今日已偷: ${friend.stolenToday}/10）`);
        return stolenValue;
    }

    public static canWaterFriend(friend: FriendData, crop: FriendCropData): boolean {
        if (!crop.needsWater) return false;
        if (crop.waterHelpCount >= 5) return false;
        if (friend.waterHelpToday >= 20) return false;
        return true;
    }

    public static waterFriendCrop(friend: FriendData, crop: FriendCropData): number {
        if (!FriendManager.canWaterFriend(friend, crop)) {
            return 0;
        }

        const reward = 5;
        crop.needsWater = false;
        crop.waterHelpCount++;
        friend.waterHelpToday++;

        console.log(`帮助 ${friend.name} 浇水，获得 ${reward} 金币（今日已浇水: ${friend.waterHelpToday}/20）`);
        return reward;
    }

    public static updateFriendCrops(friend: FriendData, deltaTime: number): void {
        for (const crop of friend.crops) {
            if (crop.wasStolen) continue;

            const lifecycleDays = 15;
            const minutes = Common.RealTimeToGameTime(lifecycleDays);
            const timeNow = Date.now();

            if (!crop.isMature && 
                (timeNow - crop.lifecycleStartTime) > minutes * 60 * 1000) {
                crop.isMature = true;
            }

            if (Common.getRandomNumber(1, 1000) <= 1) {
                if (!crop.needsWater && crop.waterHelpCount < 2) {
                    crop.needsWater = true;
                }
            }
        }
    }
}
