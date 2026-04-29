import { _decorator, Component, TiledMap, TiledLayer, SpriteAtlas, Vec2, Node, Vec3, UITransform, UIOpacity, TiledObjectGroup, AudioClip, SpriteFrame, Layers, Color, Label, Button, Sprite } from 'cc';
import { CropNode, CropIdRange } from './Crop';
import { Common, common } from './Common';
import { FriendManager, FriendData, FriendCropData, FarmMode } from './Friend';

const { ccclass, property } = _decorator;


////////////////////////////////////////////////////////////////
// 土地相关
////////////////////////////////////////////////////////////////
// 土地的状态标识
enum LandState {
    Nothing = 0,
    Virgin = 1,
    Dry = 2,
    DryHalf = 3,
    FatHalf = 4,
    Fat = 5,
}

// 默认初始化作物的行数
const YCountOfCrops = 2;

////////////////////////////////////////////////////////////////


@ccclass('Soil')
export class Soil extends Component {
    @property(TiledMap)
    mapNode: TiledMap = null;

    @property(TiledLayer)
    soilLayer: TiledLayer = null;

    @property(TiledObjectGroup)
    cropLayer: TiledObjectGroup = null;

    @property(SpriteAtlas)
    cropAtlas: SpriteAtlas = null;

    // 扩建牌
    @property({ type: Node })
    extendBrand: Node = null;

    // 尺寸
    private ContentWidth: number = 0;
    private ContentHeight: number = 0;

    // 土地行列数
    private WidthCount: number = 0;
    private HeightCount: number = 0;

    // 扩建牌所在土地的位置序号
    private ExtendBrandTileX: number = 0;
    private ExtendBrandTileY: number = 0;


    // 位置偏移
    private OffsetX: number = 0;
    private OffsetY: number = 0;

    // 土地上种植的作物
    private crops: CropNode[] = [];

    // 好友系统相关
    private farmMode: FarmMode = FarmMode.Player;
    private currentFriend: FriendData | null = null;
    private friendCrops: Node[] = [];

    // 好友UI节点
    private friendEntryButton: Node = null;
    private friendListPanel: Node = null;
    private backButton: Node = null;
    private goldDisplay: Node = null;
    private viewLabel: Node = null;
    private friendItems: Node[] = [];
    private isFriendListOpen: boolean = false;

    onLoad() {
        //////////////////////////////////
        // 学习测试用的隐藏掉
        var cropLayer = this.node.getChildByName("cropLayer");
        if (cropLayer) {
            const uiOpacity = cropLayer.getComponent(UIOpacity) || cropLayer.addComponent(UIOpacity);
            uiOpacity.opacity = 0;
            cropLayer.active = false;
        }
        //////////////////////////////////

        common.cropAtlas = this.cropAtlas;
        this.ContentWidth = this.node.getComponent(UITransform).width;
        this.ContentHeight = this.node.getComponent(UITransform).height;

        this.OffsetX = (this.ContentWidth - this.mapNode.getTileSize().x) / 2;
        this.OffsetY = (this.ContentHeight - this.mapNode.getTileSize().y) / 2;

        this.initLands();
        //var gid = this.soilLayer.getTileGIDAt(0, 1);

        let layer: TiledLayer = this.soilLayer;
        let layerSize = layer.getLayerSize();
        this.WidthCount = layerSize.width;
        this.HeightCount = layerSize.height;

        // 初始化扩建牌
        this.ExtendBrandTileX = 0;
        this.ExtendBrandTileY = YCountOfCrops;
        this.initExtendBrand();

        this.initCrops();

        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);

        this.initFriendSystem();
    }

    private initFriendSystem(): void {
        console.log("初始化好友系统...");

        FriendManager.init();

        this.createFriendEntryButton();
        this.createFriendListPanel();
        this.createBackButton();
        this.createGoldDisplay();
        this.createViewLabel();

        common.onGoldChange((newGold, oldGold, change) => {
            this.updateGoldDisplay();
        });

        this.updateGoldDisplay();
        this.updateCurrentViewLabel("我的农场");

        console.log("好友系统初始化完成！");
    }

    private createFriendEntryButton(): void {
        this.friendEntryButton = new Node("FriendEntryButton");
        this.friendEntryButton.layer = Layers.Enum.UI_2D;
        this.friendEntryButton.parent = this.node.parent || this.node;

        const uiTransform = this.friendEntryButton.addComponent(UITransform);
        uiTransform.setContentSize(120, 50);
        uiTransform.setAnchorPoint(0.5, 0.5);

        this.friendEntryButton.setPosition(-280, 220, 0);

        const sprite = this.friendEntryButton.addComponent(Sprite);
        const button = this.friendEntryButton.addComponent(Button);
        button.transition = Button.Transition.SCALE;

        const labelNode = new Node("Label");
        labelNode.layer = Layers.Enum.UI_2D;
        labelNode.parent = this.friendEntryButton;

        const labelTransform = labelNode.addComponent(UITransform);
        labelTransform.setContentSize(100, 40);

        const label = labelNode.addComponent(Label);
        label.string = "好友列表";
        label.fontSize = 24;
        label.color = new Color(255, 255, 255, 255);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
        label.verticalAlign = Label.VerticalAlign.CENTER;

        this.friendEntryButton.on(Node.EventType.TOUCH_START, this.onFriendEntryClick, this);
    }

    private createFriendListPanel(): void {
        this.friendListPanel = new Node("FriendListPanel");
        this.friendListPanel.layer = Layers.Enum.UI_2D;
        this.friendListPanel.parent = this.node.parent || this.node;

        const uiTransform = this.friendListPanel.addComponent(UITransform);
        uiTransform.setContentSize(300, 400);
        uiTransform.setAnchorPoint(0.5, 0.5);

        this.friendListPanel.setPosition(0, 0, 0);

        const bgSprite = this.friendListPanel.addComponent(Sprite);

        this.createFriendListTitle();
        this.createFriendItems();
        this.createCloseButton();

        this.friendListPanel.active = false;
    }

    private createFriendListTitle(): void {
        const titleNode = new Node("Title");
        titleNode.layer = Layers.Enum.UI_2D;
        titleNode.parent = this.friendListPanel;

        const uiTransform = titleNode.addComponent(UITransform);
        uiTransform.setContentSize(280, 40);
        uiTransform.setAnchorPoint(0.5, 1);

        titleNode.setPosition(0, 180, 0);

        const label = titleNode.addComponent(Label);
        label.string = "我的好友";
        label.fontSize = 28;
        label.color = new Color(50, 50, 50, 255);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
    }

    private createFriendItems(): void {
        const friends = FriendManager.friends;
        const startY = 120;
        const spacing = 90;

        for (let i = 0; i < friends.length; i++) {
            const friend = friends[i];
            const itemNode = this.createFriendItem(friend, i);

            itemNode.setPosition(0, startY - i * spacing, 0);
            itemNode.parent = this.friendListPanel;

            this.friendItems.push(itemNode);
        }
    }

    private createFriendItem(friend: FriendData, index: number): Node {
        const itemNode = new Node(`FriendItem_${friend.name}`);
        itemNode.layer = Layers.Enum.UI_2D;

        const uiTransform = itemNode.addComponent(UITransform);
        uiTransform.setContentSize(260, 80);
        uiTransform.setAnchorPoint(0.5, 0.5);

        const sprite = itemNode.addComponent(Sprite);
        const button = itemNode.addComponent(Button);
        button.transition = Button.Transition.SCALE;

        const nameNode = new Node("NameLabel");
        nameNode.layer = Layers.Enum.UI_2D;
        nameNode.parent = itemNode;

        const nameTransform = nameNode.addComponent(UITransform);
        nameTransform.setContentSize(200, 30);
        nameTransform.setAnchorPoint(0, 0.5);
        nameNode.setPosition(-120, 10, 0);

        const nameLabel = nameNode.addComponent(Label);
        nameLabel.string = `${friend.name} (Lv.${friend.level})`;
        nameLabel.fontSize = 22;
        nameLabel.color = new Color(50, 50, 50, 255);
        nameLabel.horizontalAlign = Label.HorizontalAlign.LEFT;

        const statusNode = new Node("StatusLabel");
        statusNode.layer = Layers.Enum.UI_2D;
        statusNode.parent = itemNode;

        const statusTransform = statusNode.addComponent(UITransform);
        statusTransform.setContentSize(200, 25);
        statusTransform.setAnchorPoint(0, 0.5);
        statusNode.setPosition(-120, -20, 0);

        const statusLabel = statusNode.addComponent(Label);
        statusLabel.fontSize = 16;
        statusLabel.horizontalAlign = Label.HorizontalAlign.LEFT;

        this.updateFriendItemStatus(itemNode, friend);

        itemNode.on(Node.EventType.TOUCH_START, () => {
            this.onFriendItemClick(friend);
        }, this);

        return itemNode;
    }

    private updateFriendItemStatus(itemNode: Node, friend: FriendData): void {
        const statusNode = itemNode.getChildByName("StatusLabel");
        if (!statusNode) return;

        const statusLabel = statusNode.getComponent(Label);
        if (!statusLabel) return;

        const hasMatureCrops = friend.crops.some(crop => crop.isMature && !crop.wasStolen);
        const needsWaterCrops = friend.crops.some(crop => crop.needsWater && crop.waterHelpCount < 2);

        if (hasMatureCrops && needsWaterCrops) {
            statusLabel.string = "有作物可偷取/需浇水";
            statusLabel.color = new Color(255, 165, 0, 255);
        } else if (hasMatureCrops) {
            statusLabel.string = "有作物可偷取!";
            statusLabel.color = new Color(255, 215, 0, 255);
        } else if (needsWaterCrops) {
            statusLabel.string = "有作物需浇水";
            statusLabel.color = new Color(0, 191, 255, 255);
        } else {
            statusLabel.string = "暂无操作";
            statusLabel.color = new Color(128, 128, 128, 255);
        }
    }

    private createCloseButton(): void {
        const closeNode = new Node("CloseButton");
        closeNode.layer = Layers.Enum.UI_2D;
        closeNode.parent = this.friendListPanel;

        const uiTransform = closeNode.addComponent(UITransform);
        uiTransform.setContentSize(60, 40);
        uiTransform.setAnchorPoint(0.5, 0.5);
        closeNode.setPosition(120, 180, 0);

        const sprite = closeNode.addComponent(Sprite);
        const button = closeNode.addComponent(Button);
        button.transition = Button.Transition.SCALE;

        const label = closeNode.addComponent(Label);
        label.string = "关闭";
        label.fontSize = 20;
        label.color = new Color(255, 100, 100, 255);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;

        closeNode.on(Node.EventType.TOUCH_START, () => {
            this.closeFriendList();
        }, this);
    }

    private createBackButton(): void {
        this.backButton = new Node("BackButton");
        this.backButton.layer = Layers.Enum.UI_2D;
        this.backButton.parent = this.node.parent || this.node;

        const uiTransform = this.backButton.addComponent(UITransform);
        uiTransform.setContentSize(100, 50);
        uiTransform.setAnchorPoint(0.5, 0.5);

        this.backButton.setPosition(-280, 150, 0);

        const sprite = this.backButton.addComponent(Sprite);
        const button = this.backButton.addComponent(Button);
        button.transition = Button.Transition.SCALE;

        const label = this.backButton.addComponent(Label);
        label.string = "返回";
        label.fontSize = 22;
        label.color = new Color(255, 255, 255, 255);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;

        this.backButton.on(Node.EventType.TOUCH_START, this.onBackButtonClick, this);

        this.backButton.active = false;
    }

    private createGoldDisplay(): void {
        this.goldDisplay = new Node("GoldDisplay");
        this.goldDisplay.layer = Layers.Enum.UI_2D;
        this.goldDisplay.parent = this.node.parent || this.node;

        const uiTransform = this.goldDisplay.addComponent(UITransform);
        uiTransform.setContentSize(150, 40);
        uiTransform.setAnchorPoint(1, 1);

        this.goldDisplay.setPosition(280, 250, 0);

        const label = this.goldDisplay.addComponent(Label);
        label.fontSize = 24;
        label.color = new Color(255, 215, 0, 255);
        label.horizontalAlign = Label.HorizontalAlign.RIGHT;
    }

    private createViewLabel(): void {
        this.viewLabel = new Node("ViewLabel");
        this.viewLabel.layer = Layers.Enum.UI_2D;
        this.viewLabel.parent = this.node.parent || this.node;

        const uiTransform = this.viewLabel.addComponent(UITransform);
        uiTransform.setContentSize(200, 40);
        uiTransform.setAnchorPoint(0.5, 1);

        this.viewLabel.setPosition(0, 260, 0);

        const label = this.viewLabel.addComponent(Label);
        label.fontSize = 26;
        label.color = new Color(80, 80, 80, 255);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
    }

    private onFriendEntryClick(event: Event): void {
        console.log("点击了好友入口按钮");
        if (common.audioController) {
            common.audioController.playSoundClick();
        }
        this.toggleFriendList();
    }

    private toggleFriendList(): void {
        this.isFriendListOpen = !this.isFriendListOpen;

        if (this.friendListPanel) {
            this.friendListPanel.active = this.isFriendListOpen;
        }

        if (this.isFriendListOpen) {
            this.refreshFriendList();
        }
    }

    private closeFriendList(): void {
        this.isFriendListOpen = false;
        if (this.friendListPanel) {
            this.friendListPanel.active = false;
        }
    }

    private refreshFriendList(): void {
        const friends = FriendManager.friends;
        for (let i = 0; i < this.friendItems.length && i < friends.length; i++) {
            this.updateFriendItemStatus(this.friendItems[i], friends[i]);
        }
    }

    private onFriendItemClick(friend: FriendData): void {
        console.log(`点击了好友: ${friend.name}`);
        if (common.audioController) {
            common.audioController.playSoundClick();
        }

        this.closeFriendList();
        this.enterFriendFarm(friend);
    }

    private enterFriendFarm(friend: FriendData): void {
        console.log(`进入好友农场: ${friend.name}`);

        this.farmMode = FarmMode.Friend;
        this.currentFriend = friend;
        FriendManager.setCurrentFriend(friend);

        this.hideOwnCrops();
        this.showFriendCrops(friend);

        if (this.backButton) {
            this.backButton.active = true;
        }

        if (this.friendEntryButton) {
            this.friendEntryButton.active = false;
        }

        if (this.extendBrand) {
            this.extendBrand.active = false;
        }

        this.updateCurrentViewLabel(`${friend.name} 的农场`);
    }

    private onBackButtonClick(event: Event): void {
        console.log("点击返回按钮");
        if (common.audioController) {
            common.audioController.playSoundClick();
        }
        this.returnToOwnFarm();
    }

    private returnToOwnFarm(): void {
        console.log("返回自己的农场");

        this.farmMode = FarmMode.Player;
        this.currentFriend = null;
        FriendManager.setCurrentFriend(null);

        this.hideFriendCrops();
        this.showOwnCrops();

        if (this.backButton) {
            this.backButton.active = false;
        }

        if (this.friendEntryButton) {
            this.friendEntryButton.active = true;
        }

        if (this.extendBrand) {
            this.extendBrand.active = true;
        }

        this.updateCurrentViewLabel("我的农场");
    }

    private hideOwnCrops(): void {
        for (const crop of this.crops) {
            crop.active = false;
        }
    }

    private showOwnCrops(): void {
        for (const crop of this.crops) {
            crop.active = true;
        }
    }

    private showFriendCrops(friend: FriendData): void {
        this.clearFriendCrops();

        for (const cropData of friend.crops) {
            if (cropData.tileX < this.WidthCount && cropData.tileY < this.HeightCount) {
                this.addFriendCrop(cropData, friend);
            }
        }
    }

    private hideFriendCrops(): void {
        this.clearFriendCrops();
    }

    private clearFriendCrops(): void {
        for (const cropNode of this.friendCrops) {
            cropNode.removeFromParent();
            cropNode.destroy();
        }
        this.friendCrops = [];
    }

    private addFriendCrop(cropData: FriendCropData, friend: FriendData): void {
        const cropNode = new Node(`FriendCrop_${cropData.tileX}_${cropData.tileY}`);
        cropNode.layer = Layers.Enum.UI_2D;

        const uiTransform = cropNode.addComponent(UITransform);
        uiTransform.setAnchorPoint(0.5, 0);

        const sprite = cropNode.addComponent(Sprite);
        const button = cropNode.addComponent(Button);
        button.transition = Button.Transition.SCALE;

        this.updateFriendCropSprite(cropNode, cropData);
        this.createFriendCropStatusLabel(cropNode, cropData);

        cropNode.on(Node.EventType.TOUCH_START, () => {
            this.onFriendCropClick(cropNode, cropData, friend);
        }, this);

        const tilePos = this.soilLayer.getPositionAt(cropData.tileX, cropData.tileY);
        cropNode.setPosition(tilePos.x - this.OffsetX, tilePos.y - this.OffsetY);

        cropNode.parent = this.node;
        this.friendCrops.push(cropNode);
    }

    private updateFriendCropSprite(cropNode: Node, cropData: FriendCropData): void {
        const sprite = cropNode.getComponent(Sprite);
        if (!sprite || !this.cropAtlas) return;

        let spriteFrameName: string;
        if (cropData.wasStolen) {
            spriteFrameName = "crop_end";
        } else if (cropData.isMature) {
            spriteFrameName = "crop_" + cropData.id + "_05";
            const testFrame = this.cropAtlas.getSpriteFrame(spriteFrameName);
            if (!testFrame) {
                spriteFrameName = "crop_" + cropData.id + "_04";
            }
        } else {
            spriteFrameName = "crop_" + cropData.id + "_0" + Math.max(1, cropData.currentLifecycleIndex);
            const testFrame = this.cropAtlas.getSpriteFrame(spriteFrameName);
            if (!testFrame) {
                spriteFrameName = "crop_start";
            }
        }

        const spriteFrame = this.cropAtlas.getSpriteFrame(spriteFrameName);
        if (spriteFrame) {
            sprite.spriteFrame = spriteFrame;
        } else {
            sprite.spriteFrame = this.cropAtlas.getSpriteFrame("crop_start");
        }
    }

    private createFriendCropStatusLabel(cropNode: Node, cropData: FriendCropData): void {
        let statusNode = cropNode.getChildByName("StatusLabel");
        if (!statusNode) {
            statusNode = new Node("StatusLabel");
            statusNode.layer = Layers.Enum.UI_2D;
            statusNode.parent = cropNode;

            const uiTransform = statusNode.addComponent(UITransform);
            uiTransform.setAnchorPoint(0.5, 0.5);
            statusNode.setPosition(0, 60, 0);

            const label = statusNode.addComponent(Label);
            label.fontSize = 20;
            label.lineHeight = 24;
            label.horizontalAlign = Label.HorizontalAlign.CENTER;
        }

        this.updateFriendCropStatusLabel(statusNode, cropData);
    }

    private updateFriendCropStatusLabel(statusNode: Node, cropData: FriendCropData): void {
        const label = statusNode.getComponent(Label);
        if (!label) return;

        if (cropData.wasStolen) {
            label.string = "已偷取";
            label.color = new Color(128, 128, 128, 255);
            statusNode.active = true;
        } else if (cropData.isMature && cropData.needsWater) {
            label.string = "可偷取/需浇水";
            label.color = new Color(255, 165, 0, 255);
            statusNode.active = true;
        } else if (cropData.isMature) {
            label.string = "可偷取!";
            label.color = new Color(255, 215, 0, 255);
            statusNode.active = true;
        } else if (cropData.needsWater) {
            label.string = "需浇水";
            label.color = new Color(0, 191, 255, 255);
            statusNode.active = true;
        } else {
            statusNode.active = false;
        }
    }

    private onFriendCropClick(cropNode: Node, cropData: FriendCropData, friend: FriendData): void {
        console.log(`好友作物点击: (${cropData.tileX}, ${cropData.tileY}), 成熟: ${cropData.isMature}, 需要浇水: ${cropData.needsWater}`);

        if (cropData.wasStolen) {
            console.log("该作物已被偷取");
            return;
        }

        let actionTaken = false;

        if (FriendManager.canStealFromFriend(friend, cropData)) {
            const stolenGold = FriendManager.stealCrop(friend, cropData);
            if (stolenGold > 0) {
                common.addGold(stolenGold);
                console.log(`偷取成功！获得 ${stolenGold} 金币`);
                actionTaken = true;
            }
        } else if (FriendManager.canWaterFriend(friend, cropData)) {
            const reward = FriendManager.waterFriendCrop(friend, cropData);
            if (reward > 0) {
                common.addGold(reward);
                console.log(`浇水成功！获得 ${reward} 金币`);
                actionTaken = true;
            }
        } else {
            console.log("该作物当前无法操作（今日偷取/浇水次数已用完）");
        }

        if (actionTaken) {
            this.updateFriendCropSprite(cropNode, cropData);
            const statusNode = cropNode.getChildByName("StatusLabel");
            if (statusNode) {
                this.updateFriendCropStatusLabel(statusNode, cropData);
            }
        }

        if (common.audioController) {
            common.audioController.playSoundClick();
        }
    }

    private updateGoldDisplay(): void {
        if (!this.goldDisplay) return;

        const label = this.goldDisplay.getComponent(Label);
        if (label) {
            label.string = `金币: ${common.gold}`;
        }
    }

    private updateCurrentViewLabel(text: string): void {
        if (!this.viewLabel) return;

        const label = this.viewLabel.getComponent(Label);
        if (label) {
            label.string = text;
        }
    }

    update(deltaTime: number) {
        if (this.farmMode === FarmMode.Player) {
            for (let i = 0; i < this.crops.length; i++) {
                this.crops[i].onGrowing(null, deltaTime);
            }
        } else if (this.farmMode === FarmMode.Friend && this.currentFriend) {
            FriendManager.updateFriendCrops(this.currentFriend, deltaTime);

            for (const cropNode of this.friendCrops) {
                const cropData = this.findCropDataForNode(cropNode);
                if (cropData) {
                    this.updateFriendCropSprite(cropNode, cropData);
                    const statusNode = cropNode.getChildByName("StatusLabel");
                    if (statusNode) {
                        this.updateFriendCropStatusLabel(statusNode, cropData);
                    }
                }
            }
        }
    }

    private findCropDataForNode(cropNode: Node): FriendCropData | null {
        if (!this.currentFriend) return null;

        for (const cropData of this.currentFriend.crops) {
            if (cropNode.name === `FriendCrop_${cropData.tileX}_${cropData.tileY}`) {
                return cropData;
            }
        }
        return null;
    }

    onTouchStart(event) {
        if (this.farmMode === FarmMode.Friend) {
            return;
        }

        const clickPos = event.getLocation();
        const uiTransform = this.mapNode.node.getComponent(UITransform);
        const localClickPos = uiTransform.convertToNodeSpaceAR(new Vec3(clickPos.x, clickPos.y, 0));

        const tilePos = this.getTilePos(localClickPos);

        console.log(`点击的瓦块坐标为: (${tilePos.x}, ${tilePos.y})`);
    }

    getTilePos(localClickPos: Vec3): Vec2 {
        const tileSize = this.mapNode.getTileSize();
        const layerSize = this.soilLayer.getLayerSize();

        const x = (localClickPos.x - this.mapNode.node.getPosition().x) / tileSize.x;
        const y = (this.mapNode.node.getPosition().y - localClickPos.y) / tileSize.y;

        const tileX = Math.floor((layerSize.height - y + x) / 2);
        const tileY = Math.floor((layerSize.height - y - x) / 2);

        return new Vec2(tileX, tileY);
    }

    // 初始化植物
    initCrops(): void {
        let layerSize = this.soilLayer.getLayerSize();
        for (let x = 0; x < layerSize.width; x++) {
            for (let y = 0; y < YCountOfCrops; y++) {
                this.extendLand(x, y);
                this.addCrop(x, y);
            }
        }
    }

    // 在行列处添加植物
    addCrop(x: number, y: number): void {
        // 创建一个新的精灵节点
        const cropNode = new CropNode(this.cropAtlas, Common.getRandomNumber(CropIdRange.Low, CropIdRange.High));
        if (cropNode.crop == null) {
            return;
        }

        cropNode.setTilePosition(x, y);

        //设置精灵节点的锚点为中下角
        const cropUITransform = cropNode.getComponent(UITransform);
        cropUITransform.anchorX = 0.5;
        cropUITransform.anchorY = 0;

        this.node.addChild(cropNode);
        this.crops.push(cropNode);

        // 使用修复后的getReleasePos函数设置精灵节点的位置
        const tilePos = this.soilLayer.getPositionAt(x, y);
        cropNode.setPosition(tilePos.x - this.OffsetX, tilePos.y - this.OffsetY);
    }

    // 初始化土地
    initLands(): void {
        let layerSize = this.soilLayer.getLayerSize();
        console.log("layersize ", layerSize);

        for (let i = 0; i < layerSize.width; i++) {
            for (let j = 0; j < layerSize.height; j++) {
                this.initLand(i, j);
            }
        }
    }

    // 初始化土地
    initLand(x: number, y: number): void {
        this.soilLayer.setTileGIDAt(LandState.Nothing, x, y, 0);
    }

    // 扩建土地
    extendLand(x: number, y: number): void {
        console.log("扩建土地：", x, y);
        this.soilLayer.setTileGIDAt(LandState.Fat, x, y, 1);
        this.soilLayer.markForUpdateRenderData();
    }

    // 初始化土地上的扩建牌
    initExtendBrand(): void {
        //设置精灵节点的锚点为中下角
        const cropUITransform = this.extendBrand.getComponent(UITransform);
        cropUITransform.anchorX = 0.5;
        cropUITransform.anchorY = 0;

        this.extendBrand.on(Node.EventType.TOUCH_START, this.onTouchExtendBrand, this);
        this.setExtendBrandPosition();
    }

    // 设置扩建牌的位置
    setExtendBrandPosition(): void {
        const uiOpacity = this.extendBrand.getComponent(UIOpacity) || this.extendBrand.addComponent(UIOpacity);

        if (this.ExtendBrandTileX < this.WidthCount && this.ExtendBrandTileY < this.HeightCount) {
            const tilePos = this.soilLayer.getPositionAt(this.ExtendBrandTileX, this.ExtendBrandTileY);
            this.extendBrand.setPosition(tilePos.x - this.OffsetX, tilePos.y - this.OffsetY);
            uiOpacity.opacity = 255;
            this.extendBrand.active = true;
        } else {
            uiOpacity.opacity = 0;
            this.extendBrand.active = false;
        }
    }

    // 点击扩建牌处理事件
    onTouchExtendBrand(event: Event) {
        if (this.ExtendBrandTileX < this.WidthCount && this.ExtendBrandTileY < this.HeightCount) {
            common.audioController.playSoundExtand();  // 播放扩建音效

            this.extendLand(this.ExtendBrandTileX, this.ExtendBrandTileY);
            this.addCrop(this.ExtendBrandTileX, this.ExtendBrandTileY);

            this.ExtendBrandTileX++;
            if (this.ExtendBrandTileX >= this.WidthCount) {
                this.ExtendBrandTileX = 0;
                this.ExtendBrandTileY++;
            }
        } else {
            console.log("全部扩建完毕");
        }
        this.setExtendBrandPosition();
    }

}
