import { _decorator, Component, Node, Button, Label, Color, Sprite, UITransform, Layers, Vec3, Size } from 'cc';
import { common } from './Common';
import { FriendManager, FriendData, FarmMode } from './Friend';

const { ccclass, property } = _decorator;

@ccclass('FriendEntry')
export class FriendEntry extends Component {
    @property({ type: Node, tooltip: "自己的农场节点（可选，会自动隐藏/显示）" })
    ownFarmNode: Node = null;

    @property({ type: Node, tooltip: "好友农场节点（可选）" })
    friendFarmNode: Node = null;

    private friendListPanel: Node = null;
    private friendEntryButton: Node = null;
    private backButton: Node = null;
    private goldDisplay: Node = null;
    private viewLabel: Node = null;

    private isFriendListOpen: boolean = false;
    private friendItems: Node[] = [];

    onLoad(): void {
        console.log("FriendEntry onLoad - 自动初始化好友系统UI");

        FriendManager.init();

        if (!FriendManager.initialized) {
            console.error("好友系统初始化失败");
        }

        this.createFriendEntryButton();
        this.createFriendListPanel();
        this.createBackButton();
        this.createGoldDisplay();
        this.createViewLabel();

        if (this.friendFarmNode) {
            this.friendFarmNode.active = false;
        }

        this.updateGoldDisplay();

        common.onGoldChange((newGold, oldGold, change) => {
            this.updateGoldDisplay();
        });

        this.updateCurrentViewLabel("我的农场");

        console.log("好友系统UI初始化完成");
    }

    private createFriendEntryButton(): void {
        this.friendEntryButton = new Node("FriendEntryButton");
        this.friendEntryButton.layer = Layers.Enum.UI_2D;
        this.friendEntryButton.parent = this.node;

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

        this.friendEntryButton.on(Node.EventType.TOUCH_START, this.onEntryButtonClick, this);

        console.log("好友入口按钮已创建");
    }

    private createFriendListPanel(): void {
        this.friendListPanel = new Node("FriendListPanel");
        this.friendListPanel.layer = Layers.Enum.UI_2D;
        this.friendListPanel.parent = this.node;

        const uiTransform = this.friendListPanel.addComponent(UITransform);
        uiTransform.setContentSize(300, 400);
        uiTransform.setAnchorPoint(0.5, 0.5);

        this.friendListPanel.setPosition(0, 0, 0);

        const bgSprite = this.friendListPanel.addComponent(Sprite);

        this.createFriendListTitle();
        this.createFriendItems();
        this.createCloseButton();

        this.friendListPanel.active = false;

        console.log("好友列表面板已创建");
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

            const uiTransform = itemNode.getComponent(UITransform);
            if (!uiTransform) continue;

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
            statusLabel.string = "🟡 有作物可偷取/需浇水";
            statusLabel.color = new Color(255, 165, 0, 255);
        } else if (hasMatureCrops) {
            statusLabel.string = "🟡 有作物可偷取!";
            statusLabel.color = new Color(255, 215, 0, 255);
        } else if (needsWaterCrops) {
            statusLabel.string = "💧 有作物需浇水";
            statusLabel.color = new Color(0, 191, 255, 255);
        } else {
            statusLabel.string = "⚪ 暂无操作";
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
        this.backButton.parent = this.node;

        const uiTransform = this.backButton.addComponent(UITransform);
        uiTransform.setContentSize(100, 50);
        uiTransform.setAnchorPoint(0.5, 0.5);

        this.backButton.setPosition(-280, 220, 0);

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
        this.goldDisplay.parent = this.node;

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
        this.viewLabel.parent = this.node;

        const uiTransform = this.viewLabel.addComponent(UITransform);
        uiTransform.setContentSize(200, 40);
        uiTransform.setAnchorPoint(0.5, 1);

        this.viewLabel.setPosition(0, 260, 0);

        const label = this.viewLabel.addComponent(Label);
        label.fontSize = 26;
        label.color = new Color(80, 80, 80, 255);
        label.horizontalAlign = Label.HorizontalAlign.CENTER;
    }

    onEntryButtonClick(event: Event): void {
        console.log("点击了好友入口按钮");
        if (common.audioController) {
            common.audioController.playSoundClick();
        }
        this.toggleFriendList();
    }

    toggleFriendList(): void {
        this.isFriendListOpen = !this.isFriendListOpen;

        if (this.friendListPanel) {
            this.friendListPanel.active = this.isFriendListOpen;
        }

        if (this.isFriendListOpen) {
            this.refreshFriendList();
        }
    }

    closeFriendList(): void {
        this.isFriendListOpen = false;
        if (this.friendListPanel) {
            this.friendListPanel.active = false;
        }
    }

    refreshFriendList(): void {
        const friends = FriendManager.friends;
        for (let i = 0; i < this.friendItems.length && i < friends.length; i++) {
            this.updateFriendItemStatus(this.friendItems[i], friends[i]);
        }
    }

    onFriendItemClick(friend: FriendData): void {
        console.log(`点击了好友: ${friend.name}`);
        if (common.audioController) {
            common.audioController.playSoundClick();
        }

        this.closeFriendList();
        this.enterFriendFarm(friend);
    }

    enterFriendFarm(friend: FriendData): void {
        console.log(`进入好友农场: ${friend.name}`);

        FriendManager.setCurrentFriend(friend);

        if (this.ownFarmNode) {
            this.ownFarmNode.active = false;
        }

        if (this.friendFarmNode) {
            const friendFarmComponent = this.friendFarmNode.getComponent("FriendFarm");
            if (friendFarmComponent) {
                friendFarmComponent.showFriendFarm(friend);
            }
            this.friendFarmNode.active = true;
        }

        if (this.backButton) {
            this.backButton.active = true;
        }

        if (this.friendEntryButton) {
            this.friendEntryButton.active = false;
        }

        this.updateCurrentViewLabel(`${friend.name} 的农场`);
    }

    onBackButtonClick(event: Event): void {
        console.log("点击返回按钮");
        if (common.audioController) {
            common.audioController.playSoundClick();
        }
        this.returnToOwnFarm();
    }

    returnToOwnFarm(): void {
        console.log("返回自己的农场");

        FriendManager.setCurrentFriend(null);

        if (this.friendFarmNode) {
            const friendFarmComponent = this.friendFarmNode.getComponent("FriendFarm");
            if (friendFarmComponent) {
                friendFarmComponent.hideFriendFarm();
            }
            this.friendFarmNode.active = false;
        }

        if (this.ownFarmNode) {
            this.ownFarmNode.active = true;
        }

        if (this.backButton) {
            this.backButton.active = false;
        }

        if (this.friendEntryButton) {
            this.friendEntryButton.active = true;
        }

        this.updateCurrentViewLabel("我的农场");
    }

    updateGoldDisplay(): void {
        if (!this.goldDisplay) return;

        const label = this.goldDisplay.getComponent(Label);
        if (label) {
            label.string = `💰 金币: ${common.gold}`;
        }
    }

    updateCurrentViewLabel(text: string): void {
        if (!this.viewLabel) return;

        const label = this.viewLabel.getComponent(Label);
        if (label) {
            label.string = text;
        }
    }

    isInFriendFarm(): boolean {
        return FriendManager.farmMode === FarmMode.Friend;
    }

    getCurrentFriend(): FriendData | null {
        return FriendManager.currentViewingFriend;
    }
}
