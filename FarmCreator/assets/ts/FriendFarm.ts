import { _decorator, Component, Node, TiledMap, TiledLayer, TiledObjectGroup, SpriteAtlas, Vec2, Vec3, UITransform, Button, Sprite, Layers, Label, Color } from 'cc';
import { FriendManager, FriendData, FriendCropData, FarmMode } from './Friend';
import { Common, common } from './Common';
import { CropIdRange, CropData, CropNode } from './Crop';

const { ccclass, property } = _decorator;

enum LandState {
    Nothing = 0,
    Virgin = 1,
    Dry = 2,
    DryHalf = 3,
    FatHalf = 4,
    Fat = 5,
}

@ccclass('FriendFarmNode')
export class FriendFarmNode extends Node {
    public tileX: number = 0;
    public tileY: number = 0;
    public cropData: FriendCropData = null;
    public friendData: FriendData = null;

    private mSprite: Sprite = null;
    private mButton: Button = null;
    private statusLabel: Label = null;
    private statusNode: Node = null;

    constructor(cropAtlas: SpriteAtlas, cropData: FriendCropData, friendData: FriendData) {
        super();

        this.cropData = cropData;
        this.friendData = friendData;
        this.tileX = cropData.tileX;
        this.tileY = cropData.tileY;

        this.layer = Layers.Enum.UI_2D;
        this.mSprite = this.addComponent(Sprite);
        this.mButton = this.addComponent(Button);
        this.mButton.transition = Button.Transition.SCALE;

        this.updateSpriteFrame(cropAtlas);
        this.createStatusLabel();

        this.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
    }

    private createStatusLabel(): void {
        this.statusNode = new Node("StatusLabel");
        this.statusNode.layer = Layers.Enum.UI_2D;
        this.statusNode.parent = this;

        const uiTransform = this.statusNode.addComponent(UITransform);
        uiTransform.setAnchorPoint(0.5, 0.5);
        this.statusNode.setPosition(0, 60, 0);

        this.statusLabel = this.statusNode.addComponent(Label);
        this.statusLabel.fontSize = 20;
        this.statusLabel.lineHeight = 24;
        this.statusLabel.horizontalAlign = Label.HorizontalAlign.CENTER;

        this.updateStatusLabel();
    }

    private updateStatusLabel(): void {
        if (!this.statusLabel || !this.cropData) return;

        if (this.cropData.wasStolen) {
            this.statusLabel.string = "已偷取";
            this.statusLabel.color = new Color(128, 128, 128, 255);
            this.statusNode.active = true;
        } else if (this.cropData.isMature) {
            this.statusLabel.string = "可偷取!";
            this.statusLabel.color = new Color(255, 215, 0, 255);
            this.statusNode.active = true;
        } else if (this.cropData.needsWater) {
            this.statusLabel.string = "需浇水";
            this.statusLabel.color = new Color(0, 191, 255, 255);
            this.statusNode.active = true;
        } else {
            this.statusNode.active = false;
        }
    }

    public updateSpriteFrame(cropAtlas: SpriteAtlas): void {
        if (!this.cropData) return;

        let spriteFrameName: string;
        if (this.cropData.wasStolen) {
            spriteFrameName = "crop_end";
        } else if (this.cropData.isMature) {
            spriteFrameName = "crop_" + this.cropData.id + "_05";
            const testFrame = cropAtlas.getSpriteFrame(spriteFrameName);
            if (!testFrame) {
                spriteFrameName = "crop_" + this.cropData.id + "_04";
            }
        } else {
            spriteFrameName = "crop_" + this.cropData.id + "_0" + Math.max(1, this.cropData.currentLifecycleIndex);
            const testFrame = cropAtlas.getSpriteFrame(spriteFrameName);
            if (!testFrame) {
                spriteFrameName = "crop_start";
            }
        }

        const spriteFrame = cropAtlas.getSpriteFrame(spriteFrameName);
        if (spriteFrame) {
            this.mSprite.spriteFrame = spriteFrame;
        } else {
            this.mSprite.spriteFrame = cropAtlas.getSpriteFrame("crop_start");
        }

        this.updateStatusLabel();
    }

    onTouchStart(event: Event): void {
        console.log(`好友作物点击: (${this.tileX}, ${this.tileY}), 成熟: ${this.cropData.isMature}, 需要浇水: ${this.cropData.needsWater}`);

        if (!this.cropData || !this.friendData) return;

        if (this.cropData.wasStolen) {
            console.log("该作物已被偷取");
            return;
        }

        if (FriendManager.canStealFromFriend(this.friendData, this.cropData)) {
            const stolenGold = FriendManager.stealCrop(this.friendData, this.cropData);
            if (stolenGold > 0) {
                common.addGold(stolenGold);
                console.log(`偷取成功！获得 ${stolenGold} 金币`);
            }
        } else if (FriendManager.canWaterFriend(this.friendData, this.cropData)) {
            const reward = FriendManager.waterFriendCrop(this.friendData, this.cropData);
            if (reward > 0) {
                common.addGold(reward);
                console.log(`浇水成功！获得 ${reward} 金币`);
            }
        } else {
            console.log("该作物当前无法操作");
        }

        this.updateSpriteFrame(common.cropAtlas);
        common.audioController.playSoundClick();
    }
}

@ccclass('FriendFarm')
export class FriendFarm extends Component {
    @property(TiledMap)
    mapNode: TiledMap = null;

    @property(TiledLayer)
    soilLayer: TiledLayer = null;

    @property(SpriteAtlas)
    cropAtlas: SpriteAtlas = null;

    private contentWidth: number = 0;
    private contentHeight: number = 0;
    private widthCount: number = 0;
    private heightCount: number = 0;
    private offsetX: number = 0;
    private offsetY: number = 0;

    private friendCrops: FriendFarmNode[] = [];
    private currentFriend: FriendData | null = null;

    onLoad(): void {
        console.log("FriendFarm onLoad");

        this.contentWidth = this.node.getComponent(UITransform).width;
        this.contentHeight = this.node.getComponent(UITransform).height;

        this.offsetX = (this.contentWidth - this.mapNode.getTileSize().x) / 2;
        this.offsetY = (this.contentHeight - this.mapNode.getTileSize().y) / 2;

        const layerSize = this.soilLayer.getLayerSize();
        this.widthCount = layerSize.width;
        this.heightCount = layerSize.height;

        this.initLands();
        this.node.active = false;
    }

    initLands(): void {
        for (let x = 0; x < this.widthCount; x++) {
            for (let y = 0; y < this.heightCount; y++) {
                this.soilLayer.setTileGIDAt(LandState.Fat, x, y, 1);
            }
        }
        this.soilLayer.markForUpdateRenderData();
    }

    showFriendFarm(friend: FriendData): void {
        console.log(`显示好友农场: ${friend.name}`);

        this.currentFriend = friend;
        this.clearFarm();

        for (const cropData of friend.crops) {
            if (cropData.tileX < this.widthCount && cropData.tileY < this.heightCount) {
                this.addFriendCrop(cropData);
            }
        }

        this.node.active = true;
    }

    hideFriendFarm(): void {
        console.log("隐藏好友农场");
        this.node.active = false;
        this.currentFriend = null;
        this.clearFarm();
    }

    clearFarm(): void {
        for (const cropNode of this.friendCrops) {
            cropNode.removeFromParent();
            cropNode.destroy();
        }
        this.friendCrops = [];
    }

    addFriendCrop(cropData: FriendCropData): void {
        if (!this.currentFriend) return;

        const cropNode = new FriendFarmNode(this.cropAtlas, cropData, this.currentFriend);

        const cropUITransform = cropNode.getComponent(UITransform);
        cropUITransform.anchorX = 0.5;
        cropUITransform.anchorY = 0;

        const tilePos = this.soilLayer.getPositionAt(cropData.tileX, cropData.tileY);
        cropNode.setPosition(tilePos.x - this.offsetX, tilePos.y - this.offsetY);

        this.node.addChild(cropNode);
        this.friendCrops.push(cropNode);
    }

    update(deltaTime: number): void {
        if (!this.currentFriend || !this.node.active) return;

        FriendManager.updateFriendCrops(this.currentFriend, deltaTime);

        for (const cropNode of this.friendCrops) {
            cropNode.updateSpriteFrame(this.cropAtlas);
        }
    }

    getCurrentFriend(): FriendData | null {
        return this.currentFriend;
    }

    isActive(): boolean {
        return this.node.active;
    }
}
