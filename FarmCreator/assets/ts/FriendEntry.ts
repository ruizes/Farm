import { _decorator, Component, Node, Button, Label, Color } from 'cc';
import { common } from './Common';
import { FriendManager, FriendData, FarmMode } from './Friend';

const { ccclass, property } = _decorator;

@ccclass('FriendEntry')
export class FriendEntry extends Component {
    @property({ type: Node })
    friendListNode: Node = null;

    @property({ type: Node })
    ownFarmNode: Node = null;

    @property({ type: Node })
    friendFarmNode: Node = null;

    @property({ type: Node })
    backButtonNode: Node = null;

    @property({ type: Label })
    goldLabel: Label = null;

    @property({ type: Label })
    currentViewLabel: Label = null;

    private isFriendListOpen: boolean = false;

    onLoad(): void {
        console.log("FriendEntry onLoad");

        FriendManager.init();

        if (!FriendManager.initialized) {
            console.error("好友系统初始化失败");
        }

        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);

        if (this.backButtonNode) {
            this.backButtonNode.on(Node.EventType.TOUCH_START, this.onBackButtonClick, this);
            this.backButtonNode.active = false;
        }

        if (this.friendListNode) {
            this.friendListNode.active = false;
        }

        if (this.friendFarmNode) {
            this.friendFarmNode.active = false;
        }

        this.updateGoldDisplay();

        common.onGoldChange((newGold, oldGold, change) => {
            this.updateGoldDisplay();
        });

        this.updateCurrentViewLabel("我的农场");
    }

    onTouchStart(event: Event): void {
        console.log("点击了好友入口");
        common.audioController.playSoundClick();
        this.toggleFriendList();
    }

    toggleFriendList(): void {
        this.isFriendListOpen = !this.isFriendListOpen;

        if (this.friendListNode) {
            this.friendListNode.active = this.isFriendListOpen;
        }

        if (this.isFriendListOpen) {
            this.refreshFriendList();
        }
    }

    refreshFriendList(): void {
        if (!this.friendListNode) return;

        const friendItems = this.friendListNode.children;
        for (let i = 0; i < friendItems.length && i < FriendManager.friends.length; i++) {
            const friendItem = friendItems[i];
            const friend = FriendManager.friends[i];

            if (friendItem && friend) {
                this.setupFriendItem(friendItem, friend, i);
            }
        }
    }

    setupFriendItem(friendItem: Node, friend: FriendData, index: number): void {
        const nameLabel = friendItem.getComponentInChildren(Label);
        if (nameLabel) {
            nameLabel.string = friend.name;
        }

        const statusLabel = friendItem.getChildByName("StatusLabel")?.getComponent(Label);
        if (statusLabel) {
            const hasMatureCrops = friend.crops.some(crop => crop.isMature && !crop.wasStolen);
            const needsWaterCrops = friend.crops.some(crop => crop.needsWater && crop.waterHelpCount < 2);

            if (hasMatureCrops && needsWaterCrops) {
                statusLabel.string = "有作物可偷取/需浇水";
                statusLabel.color = new Color(255, 215, 0, 255);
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

        friendItem.off(Node.EventType.TOUCH_START);
        friendItem.on(Node.EventType.TOUCH_START, () => {
            this.onFriendItemClick(friend);
        }, this);
    }

    onFriendItemClick(friend: FriendData): void {
        console.log(`点击了好友: ${friend.name}`);
        common.audioController.playSoundClick();

        this.isFriendListOpen = false;
        if (this.friendListNode) {
            this.friendListNode.active = false;
        }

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

        if (this.backButtonNode) {
            this.backButtonNode.active = true;
        }

        this.updateCurrentViewLabel(`${friend.name} 的农场`);
    }

    onBackButtonClick(event: Event): void {
        console.log("点击返回按钮");
        common.audioController.playSoundClick();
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

        if (this.backButtonNode) {
            this.backButtonNode.active = false;
        }

        this.updateCurrentViewLabel("我的农场");
    }

    updateGoldDisplay(): void {
        if (this.goldLabel) {
            this.goldLabel.string = `金币: ${common.gold}`;
        }
    }

    updateCurrentViewLabel(text: string): void {
        if (this.currentViewLabel) {
            this.currentViewLabel.string = text;
        }
    }

    isInFriendFarm(): boolean {
        return FriendManager.farmMode === FarmMode.Friend;
    }

    getCurrentFriend(): FriendData | null {
        return FriendManager.currentViewingFriend;
    }
}
