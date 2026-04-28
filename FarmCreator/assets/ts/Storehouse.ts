import { _decorator, Component, Node, Label, Sprite, SpriteAtlas, Button, UITransform, UIOpacity, Vec3, Layers } from 'cc';
import { common } from './Common';
import { CropData } from './Crop';
import { playerData, InventoryItem } from './PlayerData';
const { ccclass, property } = _decorator;

@ccclass('StorehouseItem')
export class StorehouseItem {
    public cropId: number = 0;
    public cropData: CropData = null!;
    public node: Node = null!;
    public countLabel: Label = null!;
    public selectButton: Button = null!;
    public sprite: Sprite = null!;
}

@ccclass('Storehouse')
export class Storehouse extends Component {
    @property({ type: Node })
    storehousePanel: Node = null!;

    @property({ type: SpriteAtlas })
    cropAtlas: SpriteAtlas = null!;

    private _isOpen: boolean = false;
    private _items: StorehouseItem[] = [];
    private _selectedSeedId: number = 0;

    onLoad() {
        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        
        if (this.storehousePanel) {
            this.storehousePanel.active = false;
        }
        
        this.initStorehousePanel();
    }

    initStorehousePanel() {
        if (!this.storehousePanel) {
            this.createStorehousePanel();
        }
    }

    createStorehousePanel() {
        const panel = new Node('StorehousePanel');
        panel.layer = Layers.Enum.UI_2D;
        
        const panelTransform = panel.addComponent(UITransform);
        panelTransform.setContentSize(600, 400);
        panel.setPosition(new Vec3(0, 0, 100));
        
        const panelOpacity = panel.addComponent(UIOpacity);
        panelOpacity.opacity = 255;
        
        panel.active = false;
        this.node.parent?.addChild(panel);
        this.storehousePanel = panel;
        
        this.createCloseButton(panel);
        this.createTitle(panel);
        this.createSelectedSeedInfo(panel);
    }

    createCloseButton(parent: Node) {
        const closeBtn = new Node('CloseButton');
        closeBtn.layer = Layers.Enum.UI_2D;
        
        const closeTransform = closeBtn.addComponent(UITransform);
        closeTransform.setContentSize(60, 60);
        closeBtn.setPosition(new Vec3(270, 170, 0));
        
        const closeLabel = closeBtn.addComponent(Label);
        closeLabel.string = "X";
        closeLabel.fontSize = 30;
        closeLabel.color.set(255, 255, 255, 255);
        
        const closeButton = closeBtn.addComponent(Button);
        closeButton.transition = Button.Transition.SCALE;
        
        closeBtn.on(Node.EventType.TOUCH_START, () => {
            this.closeStorehouse();
        }, this);
        
        parent.addChild(closeBtn);
    }

    createTitle(parent: Node) {
        const titleNode = new Node('Title');
        titleNode.layer = Layers.Enum.UI_2D;
        
        const titleTransform = titleNode.addComponent(UITransform);
        titleTransform.setContentSize(200, 40);
        titleNode.setPosition(new Vec3(0, 180, 0));
        
        const titleLabel = titleNode.addComponent(Label);
        titleLabel.string = "仓库 - 选择种子";
        titleLabel.fontSize = 24;
        titleLabel.color.set(255, 255, 255, 255);
        
        parent.addChild(titleNode);
    }

    createSelectedSeedInfo(parent: Node) {
        const infoNode = new Node('SelectedSeedInfo');
        infoNode.layer = Layers.Enum.UI_2D;
        
        const infoTransform = infoNode.addComponent(UITransform);
        infoTransform.setContentSize(400, 30);
        infoNode.setPosition(new Vec3(0, -180, 0));
        
        const infoLabel = infoNode.addComponent(Label);
        infoLabel.string = "当前选择: 无";
        infoLabel.fontSize = 16;
        infoLabel.color.set(255, 215, 0, 255);
        infoLabel.name = "InfoLabel";
        
        parent.addChild(infoNode);
    }

    updateSelectedSeedInfo() {
        if (!this.storehousePanel) return;
        
        const infoNode = this.storehousePanel.getChildByName('SelectedSeedInfo');
        if (!infoNode) return;
        
        const infoLabel = infoNode.getComponentInChildren(Label);
        if (infoLabel) {
            if (this._selectedSeedId > 0) {
                const cropData = this.getCropDataById(this._selectedSeedId);
                const count = playerData.getInventoryCount(this._selectedSeedId);
                if (cropData) {
                    infoLabel.string = `当前选择: ${cropData.CropName} (数量: ${count})`;
                }
            } else {
                infoLabel.string = "当前选择: 无";
            }
        }
    }

    getCropDataById(cropId: number): CropData | null {
        for (let i = 0; i < CropData.AllCrops.length; i++) {
            if (CropData.AllCrops[i].CropId === cropId) {
                return CropData.AllCrops[i];
            }
        }
        return null;
    }

    createInventoryItems() {
        if (!this.storehousePanel) return;
        
        for (let i = 0; i < this._items.length; i++) {
            this._items[i].node.destroy();
        }
        this._items = [];
        
        const inventory = playerData.inventory;
        const startX = -220;
        const startY = 120;
        const gapX = 150;
        const gapY = -120;
        const itemsPerRow = 4;

        for (let i = 0; i < inventory.length; i++) {
            const item = inventory[i];
            const cropData = this.getCropDataById(item.cropId);
            
            if (!cropData) continue;
            
            const row = Math.floor(i / itemsPerRow);
            const col = i % itemsPerRow;
            
            const itemNode = this.createInventoryItemNode(cropData, item.count);
            itemNode.setPosition(new Vec3(
                startX + col * gapX,
                startY + row * gapY,
                0
            ));
            
            this.storehousePanel.addChild(itemNode);
            
            const storehouseItem = new StorehouseItem();
            storehouseItem.cropId = item.cropId;
            storehouseItem.cropData = cropData;
            storehouseItem.node = itemNode;
            this._items.push(storehouseItem);
        }
    }

    createInventoryItemNode(crop: CropData, count: number): Node {
        const itemNode = new Node(`InventoryItem_${crop.CropId}`);
        itemNode.layer = Layers.Enum.UI_2D;
        
        const itemTransform = itemNode.addComponent(UITransform);
        itemTransform.setContentSize(120, 100);
        
        const bgSprite = itemNode.addComponent(Sprite);
        bgSprite.color.set(50, 50, 50, 200);
        
        const iconNode = new Node('Icon');
        iconNode.layer = Layers.Enum.UI_2D;
        const iconTransform = iconNode.addComponent(UITransform);
        iconTransform.setContentSize(50, 50);
        iconNode.setPosition(new Vec3(0, 15, 0));
        
        const iconSprite = iconNode.addComponent(Sprite);
        if (this.cropAtlas) {
            const spriteFrame = this.cropAtlas.getSpriteFrame(`crop_${crop.CropId}_04`);
            if (spriteFrame) {
                iconSprite.spriteFrame = spriteFrame;
            }
        }
        
        itemNode.addChild(iconNode);
        
        const nameNode = new Node('NameLabel');
        nameNode.layer = Layers.Enum.UI_2D;
        const nameTransform = nameNode.addComponent(UITransform);
        nameTransform.setContentSize(100, 20);
        nameNode.setPosition(new Vec3(0, -10, 0));
        
        const nameLabel = nameNode.addComponent(Label);
        nameLabel.string = crop.CropName;
        nameLabel.fontSize = 14;
        nameLabel.color.set(255, 255, 255, 255);
        itemNode.addChild(nameNode);
        
        const countNode = new Node('CountLabel');
        countNode.layer = Layers.Enum.UI_2D;
        const countTransform = countNode.addComponent(UITransform);
        countTransform.setContentSize(100, 20);
        countNode.setPosition(new Vec3(0, -30, 0));
        
        const countLabel = countNode.addComponent(Label);
        countLabel.string = `数量: ${count}`;
        countLabel.fontSize = 12;
        countLabel.color.set(0, 255, 0, 255);
        itemNode.addChild(countNode);
        
        const selectBtnNode = new Node('SelectButton');
        selectBtnNode.layer = Layers.Enum.UI_2D;
        const selectTransform = selectBtnNode.addComponent(UITransform);
        selectTransform.setContentSize(80, 25);
        selectBtnNode.setPosition(new Vec3(0, -50, 0));
        
        const selectBtnSprite = selectBtnNode.addComponent(Sprite);
        if (this._selectedSeedId === crop.CropId) {
            selectBtnSprite.color.set(255, 150, 0, 255);
        } else {
            selectBtnSprite.color.set(0, 100, 200, 255);
        }
        
        const selectBtnLabel = selectBtnNode.addComponent(Label);
        selectBtnLabel.string = "选择";
        selectBtnLabel.fontSize = 14;
        selectBtnLabel.color.set(255, 255, 255, 255);
        
        const selectButton = selectBtnNode.addComponent(Button);
        selectButton.transition = Button.Transition.SCALE;
        
        selectBtnNode.on(Node.EventType.TOUCH_START, () => {
            this.selectSeed(crop.CropId);
        }, this);
        
        itemNode.addChild(selectBtnNode);
        
        return itemNode;
    }

    selectSeed(cropId: number) {
        const count = playerData.getInventoryCount(cropId);
        if (count <= 0) {
            console.log("种子数量不足！");
            return;
        }
        
        this._selectedSeedId = cropId;
        playerData.selectedSeedId = cropId;
        
        const cropData = this.getCropDataById(cropId);
        console.log(`选择了种子: ${cropData?.CropName} (${cropId})`);
        
        this.createInventoryItems();
        this.updateSelectedSeedInfo();
        common.audioController.playSoundClick();
    }

    onTouchStart(event: Event) {
        console.log("点击了仓库");
        common.audioController.playSoundClick();
        this.toggleStorehouse();
    }

    toggleStorehouse() {
        if (this._isOpen) {
            this.closeStorehouse();
        } else {
            this.openStorehouse();
        }
    }

    openStorehouse() {
        if (this.storehousePanel) {
            this.storehousePanel.active = true;
            this._isOpen = true;
            this._selectedSeedId = playerData.selectedSeedId;
            this.createInventoryItems();
            this.updateSelectedSeedInfo();
            console.log("仓库已打开");
        }
    }

    closeStorehouse() {
        if (this.storehousePanel) {
            this.storehousePanel.active = false;
            this._isOpen = false;
            console.log("仓库已关闭");
        }
    }

    isOpen(): boolean {
        return this._isOpen;
    }

    getSelectedSeedId(): number {
        return this._selectedSeedId;
    }
}
