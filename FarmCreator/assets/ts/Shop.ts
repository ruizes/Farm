import { _decorator, Component, Node, Label, Sprite, SpriteAtlas, Button, UITransform, Vec3, Layers, Color, Event } from 'cc';
import { common } from './Common';
import { CropData } from './Crop';
import { playerData } from './PlayerData';
const { ccclass, property } = _decorator;

@ccclass('Shop')
export class Shop extends Component {
    @property({ type: Node })
    shopPanel: Node = null!;

    @property({ type: SpriteAtlas })
    cropAtlas: SpriteAtlas = null!;

    private _isOpen: boolean = false;
    private _canvas: Node = null!;
    private _shopItems: Node[] = [];

    onLoad() {
        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        
        if (this.shopPanel) {
            this.shopPanel.active = false;
        }
        
        // 查找Canvas
        this._canvas = this.findCanvas();
    }

    start() {
        // 确保cropAtlas已初始化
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
        
        // 添加UITransform
        const transform = node.addComponent(UITransform);
        transform.setContentSize(width, height);
        transform.anchorX = 0.5;
        transform.anchorY = 0.5;
        
        // 添加Sprite用于显示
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

    // 创建商店面板
    createShopPanel(): void {
        if (!this._canvas) {
            console.error("找不到Canvas节点！");
            return;
        }

        console.log("创建商店面板...");

        // 1. 创建遮罩层（半透明黑色背景，阻止点击穿透）
        const maskNode = this.createRectNode("ShopMask", 2048, 1536, new Color(0, 0, 0, 150));
        maskNode.setPosition(new Vec3(0, 0, 80));
        
        // 遮罩层拦截所有点击
        maskNode.on(Node.EventType.TOUCH_START, (event: Event) => {
            event.propagationStopped = true;
        }, this);
        
        this._canvas.addChild(maskNode);
        (this as any)._maskNode = maskNode;

        // 2. 创建商店主面板
        const panelWidth = 700;
        const panelHeight = 500;
        
        const panelNode = this.createRectNode("ShopPanel", panelWidth, panelHeight, new Color(60, 60, 80, 255));
        panelNode.setPosition(new Vec3(0, 0, 85));
        
        // 面板拦截点击
        panelNode.on(Node.EventType.TOUCH_START, (event: Event) => {
            event.propagationStopped = true;
        }, this);
        
        this._canvas.addChild(panelNode);
        this.shopPanel = panelNode;

        // 3. 添加标题
        const titleNode = this.createLabelNode("Title", "商店 - 购买种子", 32, new Color(255, 255, 255, 255));
        titleNode.setPosition(new Vec3(0, panelHeight/2 - 40, 1));
        panelNode.addChild(titleNode);

        // 4. 添加关闭按钮
        const closeBtn = this.createRectNode("CloseBtn", 60, 60, new Color(200, 50, 50, 255));
        closeBtn.setPosition(new Vec3(panelWidth/2 - 40, panelHeight/2 - 40, 1));
        
        const closeLabel = this.createLabelNode("CloseLabel", "X", 36, new Color(255, 255, 255, 255));
        closeBtn.addChild(closeLabel);
        
        // 关闭按钮点击事件
        closeBtn.on(Node.EventType.TOUCH_START, (event: Event) => {
            event.propagationStopped = true;
            console.log("点击关闭按钮");
            this.closeShop();
        }, this);
        
        panelNode.addChild(closeBtn);

        // 5. 创建商品列表
        this.createShopItems(panelNode);
        
        panelNode.active = false;
        console.log("商店面板创建完成");
    }

    // 创建商品项
    createShopItems(parent: Node): void {
        const crops = CropData.AllCrops;
        if (crops.length === 0) {
            console.log("作物数据还没加载，稍后再试");
            return;
        }

        console.log(`创建 ${crops.length} 个商品项...`);

        // 清理旧的商品项
        for (let i = 0; i < this._shopItems.length; i++) {
            if (this._shopItems[i] && this._shopItems[i].isValid) {
                this._shopItems[i].destroy();
            }
        }
        this._shopItems = [];

        const panelWidth = 700;
        const panelHeight = 500;
        const itemWidth = 150;
        const itemHeight = 130;
        const itemsPerRow = 4;
        const gapX = 20;
        const gapY = 20;
        
        // 计算起始位置（从左上角开始排列）
        const startX = -panelWidth/2 + itemWidth/2 + 40;
        const startY = panelHeight/2 - itemHeight/2 - 80;

        for (let i = 0; i < crops.length; i++) {
            const crop = crops[i];
            const row = Math.floor(i / itemsPerRow);
            const col = i % itemsPerRow;
            
            const x = startX + col * (itemWidth + gapX);
            const y = startY - row * (itemHeight + gapY);
            
            const itemNode = this.createShopItem(crop, itemWidth, itemHeight);
            itemNode.setPosition(new Vec3(x, y, 1));
            
            parent.addChild(itemNode);
            this._shopItems.push(itemNode);
        }
        
        console.log("商品项创建完成");
    }

    // 创建单个商品项
    createShopItem(crop: CropData, width: number, height: number): Node {
        // 商品背景
        const itemNode = this.createRectNode(`Item_${crop.CropId}`, width, height, new Color(80, 80, 100, 255));
        
        // 拦截商品项的点击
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
        
        // 尝试设置精灵帧
        const atlas = this.cropAtlas || common.cropAtlas;
        if (atlas) {
            const spriteFrame = atlas.getSpriteFrame(`crop_${crop.CropId}_04`);
            if (spriteFrame) {
                iconSprite.spriteFrame = spriteFrame;
                iconSprite.sizeMode = Sprite.SizeMode.TRIMMED;
            } else {
                // 使用默认颜色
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

        // 3. 价格
        const priceNode = this.createLabelNode("Price", `价格: ${crop.BuyPrice}`, 14, new Color(255, 215, 0, 255));
        priceNode.setPosition(new Vec3(0, -15, 1));
        itemNode.addChild(priceNode);

        // 4. 购买按钮
        const btnWidth = 100;
        const btnHeight = 35;
        const buyBtn = this.createRectNode("BuyBtn", btnWidth, btnHeight, new Color(0, 160, 50, 255));
        buyBtn.setPosition(new Vec3(0, -height/2 + btnHeight/2 + 10, 1));
        
        const buyLabel = this.createLabelNode("BuyLabel", "购买", 20, new Color(255, 255, 255, 255));
        buyBtn.addChild(buyLabel);
        
        // 绑定购买事件 - 使用闭包捕获crop数据
        const cropId = crop.CropId;
        const cropPrice = crop.BuyPrice;
        const cropName = crop.CropName;
        
        buyBtn.on(Node.EventType.TOUCH_START, (event: Event) => {
            event.propagationStopped = true;
            console.log(`点击购买按钮: ${cropName} (${cropId}) 价格: ${cropPrice}`);
            this.doBuySeed(cropId, cropPrice, cropName);
        }, this);
        
        itemNode.addChild(buyBtn);

        return itemNode;
    }

    // 执行购买
    doBuySeed(cropId: number, price: number, name: string): void {
        console.log(`执行购买: ${name}, 价格: ${price}, 当前金币: ${playerData.gold}`);
        
        if (playerData.gold >= price) {
            playerData.addGold(-price);
            playerData.addToInventory(cropId, 1);
            console.log(`购买成功！剩余金币: ${playerData.gold}`);
            common.audioController.playSoundClick();
        } else {
            console.log(`金币不足！需要 ${price}，当前 ${playerData.gold}`);
        }
    }

    // 点击商店按钮
    onTouchStart(event: Event): void {
        console.log("点击了商店按钮");
        common.audioController.playSoundClick();
        this.toggleShop();
    }

    toggleShop(): void {
        if (this._isOpen) {
            this.closeShop();
        } else {
            this.openShop();
        }
    }

    openShop(): void {
        console.log("打开商店...");
        
        // 如果还没有创建面板，先创建
        if (!this.shopPanel) {
            this.createShopPanel();
        }
        
        // 如果商品列表为空或没有数据，重新创建
        if (this.shopPanel && (this._shopItems.length === 0 || CropData.AllCrops.length > this._shopItems.length)) {
            // 清理旧的商品项
            for (let i = 0; i < this._shopItems.length; i++) {
                if (this._shopItems[i] && this._shopItems[i].isValid) {
                    this._shopItems[i].destroy();
                }
            }
            this._shopItems = [];
            
            this.createShopItems(this.shopPanel);
        }
        
        if (this.shopPanel) {
            // 显示遮罩
            const maskNode = (this as any)._maskNode;
            if (maskNode) {
                maskNode.active = true;
            }
            
            this.shopPanel.active = true;
            this._isOpen = true;
            console.log("商店已打开");
        }
    }

    closeShop(): void {
        console.log("关闭商店...");
        
        if (this.shopPanel) {
            this.shopPanel.active = false;
            
            // 隐藏遮罩
            const maskNode = (this as any)._maskNode;
            if (maskNode) {
                maskNode.active = false;
            }
            
            this._isOpen = false;
            console.log("商店已关闭");
        }
    }

    isOpen(): boolean {
        return this._isOpen;
    }
}
