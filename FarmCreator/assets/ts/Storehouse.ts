import { _decorator, Component, Node, Label, Sprite, SpriteAtlas, Button, UITransform, UIOpacity, Vec3, Layers, Color } from 'cc';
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
    }

    start() {
        this.initStorehousePanel();
    }

    initStorehousePanel() {
        if (!this.storehousePanel) {
            this.createStorehousePanel();
        }
    }

    createStorehousePanel() {
        const canvas = this.findCanvas();
        if (!canvas) {
            console.error("找不到Canvas节点！");
            return;
        }

        // 创建遮罩层（阻止点击穿透）
        const maskNode = new Node('StorehouseMask');
        maskNode.layer = Layers.Enum.UI_2D;
        const maskTransform = maskNode.addComponent(UITransform);
        maskTransform.setContentSize(2048, 1536);
        maskNode.setPosition(new Vec3(0, 0, 90));
        
        const maskSprite = maskNode.addComponent(Sprite);
        maskSprite.color = new Color(0, 0, 0, 150);
        
        // 遮罩层也要拦截点击
        maskNode.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
        }, this);
        
        canvas.addChild(maskNode);

        // 创建仓库面板
        const panel = new Node('StorehousePanel');
        panel.layer = Layers.Enum.UI_2D;
        
        const panelTransform = panel.addComponent(UITransform);
        panelTransform.setContentSize(700, 500);
        panel.setPosition(new Vec3(0, 0, 95));
        
        // 添加背景
        const bgNode = new Node('Background');
        bgNode.layer = Layers.Enum.UI_2D;
        const bgTransform = bgNode.addComponent(UITransform);
        bgTransform.setContentSize(700, 500);
        bgNode.setPosition(new Vec3(0, 0, 0));
        
        const bgSprite = bgNode.addComponent(Sprite);
        bgSprite.color = new Color(70, 70, 90, 255);
        
        panel.addChild(bgNode);
        
        // 拦截面板点击
        panel.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
        }, this);
        
        panel.active = false;
        canvas.addChild(panel);
        this.storehousePanel = panel;
        
        // 保存遮罩引用
        (this as any)._maskNode = maskNode;
        maskNode.active = false;
        
        this.createCloseButton(panel);
        this.createTitle(panel);
        this.createSelectedSeedInfo(panel);
    }

    findCanvas(): Node | null {
        let node: Node | null = this.node;
        while (node) {
            if (node.name === 'Canvas') {
                return node;
            }
            node = node.parent;
        }
        return null;
    }

    createCloseButton(parent: Node) {
        const closeBtn = new Node('CloseButton');
        closeBtn.layer = Layers.Enum.UI_2D;
        
        const closeTransform = closeBtn.addComponent(UITransform);
        closeTransform.setContentSize(50, 50);
        closeBtn.setPosition(new Vec3(300, 200, 1));
        
        const closeSprite = closeBtn.addComponent(Sprite);
        closeSprite.color = new Color(200, 50, 50, 255);
        
        const closeLabel = closeBtn.addComponent(Label);
        closeLabel.string = "X";
        closeLabel.fontSize = 28;
        closeLabel.color = new Color(255, 255, 255, 255);
        
        const closeButton = closeBtn.addComponent(Button);
        closeButton.transition = Button.Transition.SCALE;
        closeButton.target = closeBtn;
        
        closeBtn.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
            this.closeStorehouse();
        }, this);
        
        parent.addChild(closeBtn);
    }

    createTitle(parent: Node) {
        const titleNode = new Node('Title');
        titleNode.layer = Layers.Enum.UI_2D;
        
        const titleTransform = titleNode.addComponent(UITransform);
        titleTransform.setContentSize(200, 40);
        titleNode.setPosition(new Vec3(0, 200, 1));
        
        const titleLabel = titleNode.addComponent(Label);
        titleLabel.string = "仓库 - 选择种子";
        titleLabel.fontSize = 28;
        titleLabel.color = new Color(255, 255, 255, 255);
        
        parent.addChild(titleNode);
    }

    createSelectedSeedInfo(parent: Node) {
        const infoNode = new Node('SelectedSeedInfo');
        infoNode.layer = Layers.Enum.UI_2D;
        
        const infoTransform = infoNode.addComponent(UITransform);
        infoTransform.setContentSize(400, 30);
        infoNode.setPosition(new Vec3(0, -200, 1));
        
        const infoLabel = infoNode.addComponent(Label);
        infoLabel.string = "当前选择: 无";
        infoLabel.fontSize = 20;
        infoLabel.color = new Color(255, 215, 0, 255);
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

    getAtlas(): SpriteAtlas | null {
        if (this.cropAtlas) {
            return this.cropAtlas;
        }
        if (common.cropAtlas) {
            return common.cropAtlas;
        }
        return null;
    }

    createInventoryItems() {
        if (!this.storehousePanel) return;
        
        // 清理旧的
        for (let i = 0; i < this._items.length; i++) {
            if (this._items[i].node && this._items[i].node.isValid) {
                this._items[i].node.destroy();
            }
        }
        this._items = [];
        
        const inventory = playerData.inventory;
        if (inventory.length === 0) {
            // 显示空提示
            const emptyNode = new Node('EmptyHint');
            emptyNode.layer = Layers.Enum.UI_2D;
            const emptyTransform = emptyNode.addComponent(UITransform);
            emptyTransform.setContentSize(300, 40);
            emptyNode.setPosition(new Vec3(0, 0, 1));
            
            const emptyLabel = emptyNode.addComponent(Label);
            emptyLabel.string = "背包为空，请先到商店购买种子！";
            emptyLabel.fontSize = 20;
            emptyLabel.color = new Color(255, 200, 200, 255);
            
            this.storehousePanel.addChild(emptyNode);
            
            const emptyItem = new StorehouseItem();
            emptyItem.node = emptyNode;
            this._items.push(emptyItem);
            return;
        }

        const startX = -240;
        const startY = 120;
        const gapX = 160;
        const gapY = -140;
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
                1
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
        itemTransform.setContentSize(140, 120);
        
        const bgSprite = itemNode.addComponent(Sprite);
        // 已选择的高亮
        if (this._selectedSeedId === crop.CropId) {
            bgSprite.color = new Color(80, 60, 40, 255);
        } else {
            bgSprite.color = new Color(60, 60, 80, 255);
        }
        
        // 拦截商品项点击
        itemNode.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
        }, this);

        // 图标
        const iconNode = new Node('Icon');
        iconNode.layer = Layers.Enum.UI_2D;
        const iconTransform = iconNode.addComponent(UITransform);
        iconTransform.setContentSize(50, 50);
        iconNode.setPosition(new Vec3(0, 25, 1));
        
        const iconSprite = iconNode.addComponent(Sprite);
        const atlas = this.getAtlas();
        if (atlas) {
            const spriteFrame = atlas.getSpriteFrame(`crop_${crop.CropId}_04`);
            if (spriteFrame) {
                iconSprite.spriteFrame = spriteFrame;
            } else {
                const defaultFrame = atlas.getSpriteFrame('crop_start');
                if (defaultFrame) {
                    iconSprite.spriteFrame = defaultFrame;
                }
            }
        }
        
        itemNode.addChild(iconNode);
        
        // 名称
        const nameNode = new Node('NameLabel');
        nameNode.layer = Layers.Enum.UI_2D;
        const nameTransform = nameNode.addComponent(UITransform);
        nameTransform.setContentSize(120, 20);
        nameNode.setPosition(new Vec3(0, -10, 1));
        
        const nameLabel = nameNode.addComponent(Label);
        nameLabel.string = crop.CropName;
        nameLabel.fontSize = 16;
        nameLabel.color = new Color(255, 255, 255, 255);
        itemNode.addChild(nameNode);
        
        // 数量
        const countNode = new Node('CountLabel');
        countNode.layer = Layers.Enum.UI_2D;
        const countTransform = countNode.addComponent(UITransform);
        countTransform.setContentSize(120, 18);
        countNode.setPosition(new Vec3(0, -30, 1));
        
        const countLabel = countNode.addComponent(Label);
        countLabel.string = `数量: ${count}`;
        countLabel.fontSize = 12;
        countLabel.color = new Color(0, 255, 100, 255);
        itemNode.addChild(countNode);
        
        // 选择按钮
        const selectBtnNode = new Node('SelectButton');
        selectBtnNode.layer = Layers.Enum.UI_2D;
        const selectTransform = selectBtnNode.addComponent(UITransform);
        selectTransform.setContentSize(100, 30);
        selectBtnNode.setPosition(new Vec3(0, -55, 1));
        
        const selectBtnSprite = selectBtnNode.addComponent(Sprite);
        // 已选择的按钮颜色不同
        if (this._selectedSeedId === crop.CropId) {
            selectBtnSprite.color = new Color(255, 150, 0, 255);
        } else {
            selectBtnSprite.color = new Color(0, 100, 200, 255);
        }
        
        const selectBtnLabel = selectBtnNode.addComponent(Label);
        selectBtnLabel.string = "选择";
        selectBtnLabel.fontSize = 18;
        selectBtnLabel.color = new Color(255, 255, 255, 255);
        
        const selectButton = selectBtnNode.addComponent(Button);
        selectButton.transition = Button.Transition.SCALE;
        selectButton.target = selectBtnNode;
        
        const cropId = crop.CropId;
        selectBtnNode.on(Node.EventType.TOUCH_START, (event) => {
            event.propagationStopped = true;
            this.selectSeed(cropId);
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
        
        // 重新刷新显示以更新高亮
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
            this._selectedSeedId = playerData.selectedSeedId;
            this.createInventoryItems();
            this.updateSelectedSeedInfo();
            
            // 显示遮罩
            const maskNode = (this as any)._maskNode;
            if (maskNode) {
                maskNode.active = true;
            }
            
            this.storehousePanel.active = true;
            this._isOpen = true;
            console.log("仓库已打开");
        } else {
            this.initStorehousePanel();
            if (this.storehousePanel) {
                this.openStorehouse();
            }
        }
    }

    closeStorehouse() {
        if (this.storehousePanel) {
            this.storehousePanel.active = false;
            
            // 隐藏遮罩
            const maskNode = (this as any)._maskNode;
            if (maskNode) {
                maskNode.active = false;
            }
            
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
