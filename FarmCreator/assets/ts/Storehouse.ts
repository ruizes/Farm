import { _decorator, Component, Node, Label, Sprite, SpriteAtlas, Button, UITransform, Vec3, Layers, Color, Event } from 'cc';
import { common } from './Common';
import { CropData } from './Crop';
import { playerData, InventoryItem } from './PlayerData';
const { ccclass, property } = _decorator;

@ccclass('Storehouse')
export class Storehouse extends Component {
    @property({ type: Node })
    storehousePanel: Node = null!;

    @property({ type: SpriteAtlas })
    cropAtlas: SpriteAtlas = null!;

    private _isOpen: boolean = false;
    private _canvas: Node = null!;
    private _items: Node[] = [];
    private _selectedSeedId: number = 0;

    onLoad() {
        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        
        if (this.storehousePanel) {
            this.storehousePanel.active = false;
        }
        
        this._canvas = this.findCanvas();
    }

    start() {
        if (!this.cropAtlas && common.cropAtlas) {
            this.cropAtlas = common.cropAtlas;
        }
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

    // 创建一个简单的矩形节点（用于背景）
    createRectNode(name: string, width: number, height: number, color: Color): Node {
        const node = new Node(name);
        node.layer = Layers.Enum.UI_2D;
        
        const transform = node.addComponent(UITransform);
        transform.setContentSize(width, height);
        transform.anchorX = 0.5;
        transform.anchorY = 0.5;
        
        const sprite = node.addComponent(Sprite);
        sprite.type = Sprite.Type.SIMPLE;
        sprite.sizeMode = Sprite.SizeMode.CUSTOM;
        sprite.color = color;
        
        return node;
    }

    // 创建文字标签
    createLabelNode(name: string, text: string, fontSize: number, color: Color): Node {
        const node = new Node(name);
        node.layer = Layers.Enum.UI_2D;
        
        const label = node.addComponent(Label);
        label.string = text;
        label.fontSize = fontSize;
        label.color = color;
        label.lineHeight = fontSize;
        
        return node;
    }

    // 创建仓库面板
    createStorehousePanel(): void {
        if (!this._canvas) {
            console.error("找不到Canvas节点！");
            return;
        }

        console.log("创建仓库面板...");

        // 1. 创建遮罩层
        const maskNode = this.createRectNode("StorehouseMask", 2048, 1536, new Color(0, 0, 0, 150));
        maskNode.setPosition(new Vec3(0, 0, 80));
        
        maskNode.on(Node.EventType.TOUCH_START, (event: Event) => {
            event.propagationStopped = true;
        }, this);
        
        this._canvas.addChild(maskNode);
        (this as any)._maskNode = maskNode;

        // 2. 创建仓库主面板
        const panelWidth = 700;
        const panelHeight = 500;
        
        const panelNode = this.createRectNode("StorehousePanel", panelWidth, panelHeight, new Color(70, 70, 90, 255));
        panelNode.setPosition(new Vec3(0, 0, 85));
        
        panelNode.on(Node.EventType.TOUCH_START, (event: Event) => {
            event.propagationStopped = true;
        }, this);
        
        this._canvas.addChild(panelNode);
        this.storehousePanel = panelNode;

        // 3. 添加标题
        const titleNode = this.createLabelNode("Title", "仓库 - 选择种子", 32, new Color(255, 255, 255, 255));
        titleNode.setPosition(new Vec3(0, panelHeight/2 - 40, 1));
        panelNode.addChild(titleNode);

        // 4. 添加关闭按钮
        const closeBtn = this.createRectNode("CloseBtn", 60, 60, new Color(200, 50, 50, 255));
        closeBtn.setPosition(new Vec3(panelWidth/2 - 40, panelHeight/2 - 40, 1));
        
        const closeLabel = this.createLabelNode("CloseLabel", "X", 36, new Color(255, 255, 255, 255));
        closeBtn.addChild(closeLabel);
        
        closeBtn.on(Node.EventType.TOUCH_START, (event: Event) => {
            event.propagationStopped = true;
            console.log("点击关闭按钮");
            this.closeStorehouse();
        }, this);
        
        panelNode.addChild(closeBtn);

        // 5. 添加当前选择信息
        const infoNode = this.createLabelNode("SelectedInfo", "当前选择: 无", 22, new Color(255, 215, 0, 255));
        infoNode.setPosition(new Vec3(0, -panelHeight/2 + 30, 1));
        infoNode.name = "SelectedInfo";
        panelNode.addChild(infoNode);
        
        panelNode.active = false;
        console.log("仓库面板创建完成");
    }

    // 更新当前选择信息
    updateSelectedInfo(): void {
        if (!this.storehousePanel) return;
        
        const infoNode = this.storehousePanel.getChildByName("SelectedInfo");
        if (!infoNode) return;
        
        const label = infoNode.getComponent(Label);
        if (label) {
            if (this._selectedSeedId > 0) {
                const cropData = this.getCropDataById(this._selectedSeedId);
                const count = playerData.getInventoryCount(this._selectedSeedId);
                if (cropData) {
                    label.string = `当前选择: ${cropData.CropName} (数量: ${count})`;
                }
            } else {
                label.string = "当前选择: 无";
            }
        }
    }

    // 通过ID获取作物数据
    getCropDataById(cropId: number): CropData | null {
        for (let i = 0; i < CropData.AllCrops.length; i++) {
            if (CropData.AllCrops[i].CropId === cropId) {
                return CropData.AllCrops[i];
            }
        }
        return null;
    }

    // 创建背包物品列表
    createInventoryItems(): void {
        if (!this.storehousePanel) return;

        console.log("创建背包物品列表...");

        // 清理旧的
        for (let i = 0; i < this._items.length; i++) {
            if (this._items[i] && this._items[i].isValid) {
                this._items[i].destroy();
            }
        }
        this._items = [];

        const inventory = playerData.inventory;
        console.log(`背包中有 ${inventory.length} 种物品`);
        
        if (inventory.length === 0) {
            // 显示空提示
            const emptyNode = this.createLabelNode("EmptyHint", "背包为空，请先到商店购买种子！", 24, new Color(255, 200, 200, 255));
            emptyNode.setPosition(new Vec3(0, 0, 1));
            this.storehousePanel.addChild(emptyNode);
            this._items.push(emptyNode);
            return;
        }

        const panelWidth = 700;
        const panelHeight = 500;
        const itemWidth = 150;
        const itemHeight = 130;
        const itemsPerRow = 4;
        const gapX = 20;
        const gapY = 20;
        
        const startX = -panelWidth/2 + itemWidth/2 + 40;
        const startY = panelHeight/2 - itemHeight/2 - 80;

        for (let i = 0; i < inventory.length; i++) {
            const item = inventory[i];
            const cropData = this.getCropDataById(item.cropId);
            
            if (!cropData) continue;
            
            const row = Math.floor(i / itemsPerRow);
            const col = i % itemsPerRow;
            
            const x = startX + col * (itemWidth + gapX);
            const y = startY - row * (itemHeight + gapY);
            
            const itemNode = this.createInventoryItem(cropData, item.count, itemWidth, itemHeight);
            itemNode.setPosition(new Vec3(x, y, 1));
            
            this.storehousePanel.addChild(itemNode);
            this._items.push(itemNode);
        }
        
        console.log("背包物品列表创建完成");
    }

    // 创建单个背包物品
    createInventoryItem(crop: CropData, count: number, width: number, height: number): Node {
        // 判断是否被选中
        const isSelected = this._selectedSeedId === crop.CropId;
        
        // 物品背景
        const bgColor = isSelected ? new Color(80, 60, 40, 255) : new Color(80, 80, 100, 255);
        const itemNode = this.createRectNode(`Item_${crop.CropId}`, width, height, bgColor);
        
        itemNode.on(Node.EventType.TOUCH_START, (event: Event) => {
            event.propagationStopped = true;
        }, this);

        // 1. 作物图标
        const iconWidth = 50;
        const iconHeight = 50;
        const iconNode = new Node("Icon");
        iconNode.layer = Layers.Enum.UI_2D;
        
        const iconTransform = iconNode.addComponent(UITransform);
        iconTransform.setContentSize(iconWidth, iconHeight);
        iconTransform.anchorX = 0.5;
        iconTransform.anchorY = 0.5;
        iconNode.setPosition(new Vec3(0, height/2 - iconHeight/2 - 10, 1));
        
        const iconSprite = iconNode.addComponent(Sprite);
        iconSprite.type = Sprite.Type.SIMPLE;
        iconSprite.sizeMode = Sprite.SizeMode.CUSTOM;
        
        const atlas = this.cropAtlas || common.cropAtlas;
        if (atlas) {
            const spriteFrame = atlas.getSpriteFrame(`crop_${crop.CropId}_04`);
            if (spriteFrame) {
                iconSprite.spriteFrame = spriteFrame;
                iconSprite.sizeMode = Sprite.SizeMode.TRIMMED;
            } else {
                iconSprite.color = new Color(100, 200, 100, 255);
            }
        } else {
            iconSprite.color = new Color(100, 200, 100, 255);
        }
        
        itemNode.addChild(iconNode);

        // 2. 作物名称
        const nameNode = this.createLabelNode("Name", crop.CropName, 18, new Color(255, 255, 255, 255));
        nameNode.setPosition(new Vec3(0, 5, 1));
        itemNode.addChild(nameNode);

        // 3. 数量
        const countNode = this.createLabelNode("Count", `数量: ${count}`, 14, new Color(0, 255, 100, 255));
        countNode.setPosition(new Vec3(0, -15, 1));
        itemNode.addChild(countNode);

        // 4. 选择按钮
        const btnWidth = 100;
        const btnHeight = 35;
        const btnColor = isSelected ? new Color(255, 150, 0, 255) : new Color(0, 100, 200, 255);
        const selectBtn = this.createRectNode("SelectBtn", btnWidth, btnHeight, btnColor);
        selectBtn.setPosition(new Vec3(0, -height/2 + btnHeight/2 + 10, 1));
        
        const selectLabel = this.createLabelNode("SelectLabel", "选择", 20, new Color(255, 255, 255, 255));
        selectBtn.addChild(selectLabel);
        
        const cropId = crop.CropId;
        selectBtn.on(Node.EventType.TOUCH_START, (event: Event) => {
            event.propagationStopped = true;
            console.log(`点击选择按钮: ${crop.CropName} (${cropId})`);
            this.selectSeed(cropId);
        }, this);
        
        itemNode.addChild(selectBtn);

        return itemNode;
    }

    // 选择种子
    selectSeed(cropId: number): void {
        const count = playerData.getInventoryCount(cropId);
        if (count <= 0) {
            console.log("种子数量不足！");
            return;
        }
        
        this._selectedSeedId = cropId;
        playerData.selectedSeedId = cropId;
        
        const cropData = this.getCropDataById(cropId);
        console.log(`选择了种子: ${cropData?.CropName} (${cropId})`);
        
        // 刷新显示
        this.createInventoryItems();
        this.updateSelectedInfo();
        common.audioController.playSoundClick();
    }

    // 点击仓库按钮
    onTouchStart(event: Event): void {
        console.log("点击了仓库按钮");
        common.audioController.playSoundClick();
        this.toggleStorehouse();
    }

    toggleStorehouse(): void {
        if (this._isOpen) {
            this.closeStorehouse();
        } else {
            this.openStorehouse();
        }
    }

    openStorehouse(): void {
        console.log("打开仓库...");
        
        if (!this.storehousePanel) {
            this.createStorehousePanel();
        }
        
        // 同步当前选中的种子
        this._selectedSeedId = playerData.selectedSeedId;
        
        // 刷新背包列表
        this.createInventoryItems();
        this.updateSelectedInfo();
        
        if (this.storehousePanel) {
            const maskNode = (this as any)._maskNode;
            if (maskNode) {
                maskNode.active = true;
            }
            
            this.storehousePanel.active = true;
            this._isOpen = true;
            console.log("仓库已打开");
        }
    }

    closeStorehouse(): void {
        console.log("关闭仓库...");
        
        if (this.storehousePanel) {
            this.storehousePanel.active = false;
            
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
